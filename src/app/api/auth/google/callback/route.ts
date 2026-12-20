import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { createSession, SESSION_COOKIE, sessionCookieOptions, GOOGLE_STATE_COOKIE, safeEqual } from '@/lib/auth';
import { sendVerificationEmail } from '@/lib/mailer';
import { newToken } from '@/lib/tokens';
import { baseUrl, isValidEmail } from '@/lib/site';

export const dynamic = 'force-dynamic';

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const state = searchParams.get('state');
  // Cookie posé par /api/auth/google : "<state>.<verifier PKCE>"
  const [expectedState, verifier] = (req.cookies.get(GOOGLE_STATE_COOKIE)?.value ?? '').split('.');
  // Toute issue consomme le cookie : un state ne sert qu'une fois
  const redirect = (path: string) => {
    const res = NextResponse.redirect(new URL(path, baseUrl()));
    res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: '/api/auth/google' });
    return res;
  };
  const fail = () => redirect('/compte/connexion?error=google');

  // Vérification CSRF : le state doit correspondre au cookie posé par /api/auth/google
  if (error || !code || !state || !expectedState || !verifier || !safeEqual(state, expectedState)) return fail();

  const clientId     = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri  = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) return fail();

  try {
    // 1. Échange du code contre un jeton d'accès
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code', code_verifier: verifier }),
      signal: AbortSignal.timeout(10_000),
    });
    const tokens = await tokenRes.json();
    if (!tokens.access_token) throw new Error(`No access token (${typeof tokens.error === 'string' ? tokens.error : tokenRes.status})`);

    // 2. Profil Google
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      signal: AbortSignal.timeout(10_000),
    });
    const profile = await profileRes.json();
    const googleId = typeof profile.id === 'string' ? profile.id : '';
    const email = typeof profile.email === 'string' ? profile.email.toLowerCase().trim() : '';
    const name = typeof profile.name === 'string' ? profile.name.trim().slice(0, 100) : '';
    if (!isValidEmail(email) || !googleId) throw new Error('Invalid Google profile');
    // Google doit affirmer explicitement que l'email est vérifié (champ absent = refus)
    if (profile.verified_email !== true) throw new Error('Google email not verified');

    await dbConnect();
    const user = await UserModel.findOne({ email });

    // Compte déjà lié à un autre compte Google (ex. adresse réattribuée) : refus
    if (user?.googleId && user.googleId !== googleId) throw new Error('Google account mismatch');

    // Nouveau compte, ou compte existant non vérifié : vérification d'email obligatoire
    if (!user || !user.emailVerified) {
      const { token, hash } = newToken();
      const displayName = user?.name || name || email.split('@')[0];
      if (!user) {
        await UserModel.create({ name: displayName, email, googleId, emailVerified: false, verifyToken: hash, verifyTokenExp: new Date(Date.now() + VERIFY_TTL_MS) });
      } else {
        user.googleId = googleId;
        user.verifyToken = hash;
        user.verifyTokenExp = new Date(Date.now() + VERIFY_TTL_MS);
        await user.save();
      }
      try {
        await sendVerificationEmail(email, displayName.split(' ')[0], token);
      } catch (e) {
        console.error('Mail error:', e instanceof Error ? e.message : e);
        return redirect('/compte/verify?status=mailerror');
      }
      return redirect('/compte/verify?status=pending');
    }

    // Compte vérifié : liaison Google si nécessaire, puis session
    if (!user.googleId) user.googleId = googleId;
    user.lastLoginAt = new Date();
    await user.save();

    const session = createSession({ userId: user._id.toString(), name: user.name, email: user.email, sv: user.sessionVersion ?? 0 });
    const response = redirect('/compte');
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions());
    return response;
  } catch (err) {
    console.error('Google OAuth error:', err instanceof Error ? err.message : err);
    return fail();
  }
}
