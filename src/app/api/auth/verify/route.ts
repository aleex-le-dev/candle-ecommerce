import { NextRequest, NextResponse } from 'next/server';
import { baseUrl } from '@/lib/site';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { hashToken, isTokenFormat } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  const redirect = (status: string) => NextResponse.redirect(new URL(`/compte/verify?status=${status}`, baseUrl()));
  if (!isTokenFormat(token)) return redirect('invalid');

  try {
    await dbConnect();
    const user = await UserModel.findOne({ verifyToken: hashToken(token) });

    // Jeton inconnu ou expiré (24 h) : l'utilisateur peut en redemander un depuis la page de connexion
    if (!user || !user.verifyTokenExp || user.verifyTokenExp < new Date()) return redirect('invalid');
    if (user.emailVerified) return redirect('already');

    user.emailVerified = true;
    user.verifyToken = '';
    user.verifyTokenExp = null;
    user.lastLoginAt = new Date();
    await user.save();

    const session = createSession({ userId: user._id.toString(), name: user.name, email: user.email, sv: user.sessionVersion ?? 0 });
    const response = redirect('success');
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions());
    return response;
  } catch (err) {
    console.error('Verify error:', err instanceof Error ? err.message : err);
    return redirect('error');
  }
}
