import { NextResponse } from 'next/server';
import { type SessionUser } from './auth';
import { getCurrentUser } from './session';

/**
 * Retourne la session si l'utilisateur connecté est admin, sinon null.
 * Le rôle et la version de session sont relus en base à chaque appel :
 * retirer `role: 'admin'` ou se déconnecter révoque l'accès immédiatement.
 */
export async function getAdminSession(): Promise<SessionUser | null> {
  const current = await getCurrentUser();
  if (!current || current.user.role !== 'admin' || !current.user.emailVerified) return null;
  return current.session;
}

/**
 * À appeler en tête de chaque Route Handler réservé à l'admin :
 *   const denied = await requireAdmin(); if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  return null;
}
