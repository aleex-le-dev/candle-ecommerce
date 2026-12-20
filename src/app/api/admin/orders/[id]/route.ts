import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getOrderById, updateOrderStatus } from '@/lib/order-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, orderStatusSchema } from '@/lib/validation';


export const dynamic = 'force-dynamic';

// PATCH /api/admin/orders/[id] — change status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const { data, error } = await parseBody(req, orderStatusSchema);
  if (error) return error;
  const { status } = data;

  // Si remboursement demandé → appel Stripe en premier
  if (status === 'refunded') {
    const order = await getOrderById(id);
    if (!order) return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    if (order.status === 'refunded') {
      return NextResponse.json({ error: 'Cette commande est déjà remboursée' }, { status: 400 });
    }

    if (!order.stripeSessionId) {
      return NextResponse.json({ error: 'Pas de session Stripe associée à cette commande' }, { status: 400 });
    }

    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
      const paymentIntent = session.payment_intent as string;

      if (!paymentIntent) {
        return NextResponse.json({ error: 'Payment Intent introuvable' }, { status: 400 });
      }

      // Clé d'idempotence : un double clic ne peut pas déclencher deux remboursements
      await stripe.refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `refund-${order._id}` });
    } catch (err) {
      return NextResponse.json({ error: `Erreur Stripe : ${err instanceof Error ? err.message : 'inconnue'}` }, { status: 500 });
    }
  }

  const updated = await updateOrderStatus(id, status);
  if (!updated) return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });

  return NextResponse.json(updated);
}
