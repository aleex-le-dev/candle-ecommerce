import { cache } from 'react';
import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import dbConnect from './mongodb';
import UserModel from './models/User';
import { verifySession, SESSION_COOKIE, type SessionUser } from './auth';

export interface CurrentUser {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  pendingEmail?: string;
  emailVerified?: boolean;
  role?: string;
  sessionVersion?: number;
  telephone?: string;
  adresse?: string;
  cp?: string;
  ville?: string;
  pays?: string;
}

/**
 * Couche d'accès aux sessions (DAL) : vérifie la signature ET l'état en base.
 * Une session est refusée si le compte n'existe plus ou si sa version a changé (déconnexion = révocation).
 * À utiliser partout où l'on accède à des données personnelles.
 */
// cache() : un seul aller-retour en base par requête, même si layout, navbar et page l'appellent.
export const getCurrentUser = cache(async (): Promise<{ session: SessionUser; user: CurrentUser } | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = verifySession(token);
  if (!session || !mongoose.isValidObjectId(session.userId)) return null;

  await dbConnect();
  const user = await UserModel.findById(session.userId)
    .select('name email pendingEmail emailVerified role sessionVersion telephone adresse cp ville pays')
    .lean<CurrentUser>();
  if (!user || (user.sessionVersion ?? 0) !== session.sv) return null;

  return { session, user };
});
