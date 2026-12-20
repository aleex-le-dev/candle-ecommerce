import { NextRequest, NextResponse } from 'next/server';
import { baseUrl } from '@/lib/site';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { hashToken, isTokenFormat } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

// Confirme un changement d'email demandé depuis /compte (lien envoyé à la nouvelle adresse).
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  const fail = () => NextResponse.redirect(new URL('/compte?email=invalid', baseUrl()));
  if (!isTokenFormat(token)) return fail();

  try {
    await dbConnect();
    const user = await UserModel.findOne({ emailChangeToken: hashToken(token) });
    if (!user || !user.pendingEmail || !user.emailChangeExp || user.emailChangeExp < new Date()) return fail();

    // L'adresse a pu être prise entre-temps
    if (await UserModel.exists({ email: user.pendingEmail, _id: mongoose.trusted({ $ne: user._id }) })) return fail();

    user.email = user.pendingEmail;
    user.emailVerified = true;
    user.pendingEmail = '';
    user.emailChangeToken = '';
    user.emailChangeExp = null;
    // Changement d'identifiant : toutes les autres sessions sont révoquées
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    user.lastLoginAt = new Date();
    await user.save();

    // Nouvelle session avec la nouvelle adresse
    const session = createSession({ userId: user._id.toString(), name: user.name, email: user.email, sv: user.sessionVersion });
    const response = NextResponse.redirect(new URL('/compte?email=updated', baseUrl()));
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions());
    return response;
  } catch (err) {
    console.error('Confirm email error:', err instanceof Error ? err.message : err);
    return fail();
  }
}
