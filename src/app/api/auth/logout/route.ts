import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST() {
  // Révocation côté serveur : incrémenter la version invalide toutes les sessions de ce compte
  // (un cookie volé devient inutilisable dès la déconnexion).
  try {
    const current = await getCurrentUser();
    if (current) {
      await dbConnect();
      await UserModel.updateOne({ _id: current.user._id }, { $inc: { sessionVersion: 1 } });
    }
  } catch (err) {
    console.error('Logout error:', err instanceof Error ? err.message : err);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}
