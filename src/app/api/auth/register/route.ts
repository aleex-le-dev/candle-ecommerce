import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { sendVerificationEmail, MAIL_FAILED_MESSAGE } from '@/lib/mailer';
import { isValidEmail } from '@/lib/site';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';
import { newToken } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { name, email } = await req.json().catch(() => ({}));
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 100) : '';
    if (!cleanName || !isValidEmail(email)) return NextResponse.json({ error: 'Nom et email valides requis' }, { status: 400 });
    const normalized = email.toLowerCase().trim();

    const limited = await checkRateLimits([
      [`register:ip:${clientIp(req)}`, 5, 60 * 60],
      [`register:email:${normalized}`, 3, 60 * 60],
    ]);
    if (limited) return limited;

    await dbConnect();

    const existing = await UserModel.findOne({ email: normalized });
    if (existing) {
      return NextResponse.json({ error: 'Un compte existe déjà avec cet email' }, { status: 409 });
    }

    const { token: verifyToken, hash } = newToken();
    try {
      await UserModel.create({
        name: cleanName,
        email: normalized,
        emailVerified: false,
        verifyToken: hash,
        verifyTokenExp: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });
    } catch (err) {
      // Deux inscriptions simultanées : l'index unique sur l'email a tranché
      if ((err as { code?: number }).code === 11000) {
        return NextResponse.json({ error: 'Un compte existe déjà avec cet email' }, { status: 409 });
      }
      throw err;
    }

    try {
      await sendVerificationEmail(normalized, cleanName.split(' ')[0], verifyToken);
    } catch (e) {
      // Le compte existe (non vérifié) : l'utilisateur pourra redemander le lien plus tard
      console.error('Mail error:', e instanceof Error ? e.message : e);
      return NextResponse.json({ error: MAIL_FAILED_MESSAGE, field: 'email' }, { status: 503 });
    }

    return NextResponse.json({ ok: true, pending: true });
  } catch (err) {
    console.error('Register error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Une erreur est survenue' }, { status: 500 });
  }
}
