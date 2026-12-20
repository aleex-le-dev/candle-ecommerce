import { NextResponse } from 'next/server';
import { getAllOrders } from '@/lib/order-store';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// Les commandes ne sont créées que par /api/stripe/confirm, après paiement vérifié auprès de Stripe.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    return NextResponse.json(await getAllOrders());
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
