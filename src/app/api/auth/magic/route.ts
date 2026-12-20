import { NextRequest, NextResponse } from 'next/server';
import { baseUrl } from '@/lib/site';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { hashToken, isTokenFormat } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  const fail = () => NextResponse.redirect(new URL('/compte/connexion?error=magic', baseUrl()));
  if (!isTokenFormat(token)) return fail();

  try {
    await dbConnect();
    // Consommation atomique : le lien ne peut servir qu'une fois, même en cas de double clic
    const user = await UserModel.findOneAndUpdate(
      { loginToken: hashToken(token), loginTokenExp: mongoose.trusted({ $gt: new Date() }) },
      { $set: { loginToken: '', loginTokenExp: null, lastLoginAt: new Date() } },
      { returnDocument: 'after' },
    );
    if (!user) return fail();

    const session = createSession({ userId: user._id.toString(), name: user.name, email: user.email, sv: user.sessionVersion ?? 0 });
    const response = NextResponse.redirect(new URL('/compte', baseUrl()));
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions());
    return response;
  } catch (err) {
    console.error('Magic link error:', err instanceof Error ? err.message : err);
    return fail();
  }
}
