import { cookies } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import AdminShell from './AdminShell';
import { getAdminSession } from '@/lib/admin-auth';
import { SESSION_COOKIE } from '@/lib/auth';

// Barrière d'affichage uniquement : la sécurité réelle est assurée par requireAdmin()
// dans chaque Route Handler (les layouts ne sont pas ré-exécutés à chaque navigation).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) {
    const hasSession = !!(await cookies()).get(SESSION_COOKIE)?.value;
    if (!hasSession) redirect('/compte/connexion');
    notFound();
  }
  return <AdminShell>{children}</AdminShell>;
}
