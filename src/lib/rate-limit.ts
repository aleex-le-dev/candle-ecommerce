import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from './mongodb';

// Rate limiting à fenêtre fixe, stocké dans MongoDB (collection `rate_limits`) pour être partagé
// entre toutes les instances (serverless). Les compteurs expirent automatiquement via un index TTL.

interface RateLimitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}

let indexReady: Promise<unknown> | null = null;

function collection() {
  const col = mongoose.connection.db!.collection<RateLimitDoc>('rate_limits');
  indexReady ??= col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(() => { indexReady = null; });
  return col;
}

/** Retourne true si la requête est autorisée, false si la limite est dépassée. */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  try {
    await dbConnect();
    const windowMs = windowSeconds * 1000;
    const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
    const doc = await collection().findOneAndUpdate(
      { _id: `${key}:${windowStart}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowStart + windowMs) } },
      { upsert: true, returnDocument: 'after' },
    );
    return (doc?.count ?? 0) <= limit;
  } catch (err) {
    // En cas de panne de la base, on n'empêche pas les clients d'acheter : on laisse passer.
    console.error('Rate limit error:', err instanceof Error ? err.message : err);
    return true;
  }
}

/**
 * IP du client, résistante à l'usurpation : le client peut écrire ce qu'il veut dans X-Forwarded-For,
 * on ne retient donc que ce qu'a écrit l'infrastructure.
 * - Sur Vercel : x-real-ip, réécrit par la plateforme (jamais celui du client).
 * - Ailleurs : la DERNIÈRE valeur de X-Forwarded-For, ajoutée par le proxy le plus proche.
 *   (TRUSTED_PROXY_HOPS = nombre de proxys de confiance si plusieurs sont chaînés.)
 * Les limites par email/compte complètent celles par IP.
 */
export function clientIp(req: NextRequest): string {
  if (process.env.VERCEL) {
    return req.headers.get('x-real-ip') || 'unknown';
  }
  const chain = (req.headers.get('x-forwarded-for') ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS) || 1);
  return chain[chain.length - hops] || req.headers.get('x-real-ip') || 'unknown';
}

export function tooManyRequests() {
  return NextResponse.json(
    { error: 'Trop de tentatives. Merci de réessayer dans quelques minutes.' },
    { status: 429 },
  );
}

/** Vérifie plusieurs limites d'un coup ; renvoie une réponse 429 si l'une d'elles est dépassée. */
export async function checkRateLimits(rules: [key: string, limit: number, windowSeconds: number][]) {
  const results = await Promise.all(rules.map(([k, l, w]) => rateLimit(k, l, w)));
  return results.every(Boolean) ? null : tooManyRequests();
}
