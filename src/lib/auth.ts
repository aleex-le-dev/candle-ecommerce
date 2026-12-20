import crypto from 'crypto';

export const SESSION_COOKIE = 'lumiere-session';
export const GOOGLE_STATE_COOKIE = 'lumiere-oauth-state';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 jours (en secondes)

const DEV_SECRET = 'lumiere-dev-only-secret';

// Lu à l'appel (et non au chargement du module) pour ne pas casser le build.
// En production, un secret absent ou trop court rendrait les sessions (et donc l'admin) falsifiables.
function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET manquant ou trop court (32 caractères minimum)');
  }
  return secret || DEV_SECRET;
}

// ── Signature HMAC générique ──────────────────────────────────────────────

function hmac(data: string): string {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

/** Signe une valeur courte (ex. lien de facture, état OAuth). `purpose` évite de réutiliser une signature ailleurs. */
export function signValue(purpose: string, value: string): string {
  return hmac(`${purpose}:${value}`);
}

export function verifySignedValue(purpose: string, value: string, signature: string | null | undefined): boolean {
  if (!signature) return false;
  try {
    return safeEqual(signature, signValue(purpose, value));
  } catch {
    return false;
  }
}

// ── Sessions ──────────────────────────────────────────────────────────────

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  /** Version de session : doit égaler User.sessionVersion en base (incrémentée à la déconnexion → révocation). */
  sv: number;
}

interface SessionPayload extends SessionUser {
  exp: number; // timestamp (secondes) d'expiration
}

export function createSession(user: { userId: string; name: string; email: string; sv?: number }): string {
  const payload: SessionPayload = {
    userId: user.userId,
    name: user.name,
    email: user.email,
    sv: user.sv ?? 0,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${data}.${hmac(data)}`;
}

export function verifySession(token: string): SessionUser | null {
  try {
    const dot = token.lastIndexOf('.');
    if (dot === -1) return null;
    const data = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (!safeEqual(sig, hmac(data))) return null;

    const payload = JSON.parse(Buffer.from(data, 'base64url').toString()) as Partial<SessionPayload>;
    // Les sessions sans date d'expiration (ancien format) ou expirées sont refusées
    if (typeof payload.exp !== 'number' || payload.exp < Date.now() / 1000) return null;
    if (!payload.userId || typeof payload.sv !== 'number') return null;

    return { userId: payload.userId, name: payload.name ?? '', email: payload.email ?? '', sv: payload.sv };
  } catch {
    return null;
  }
}

/** Options du cookie de session : HttpOnly, Secure en production, SameSite=Lax. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MAX_AGE,
  };
}
