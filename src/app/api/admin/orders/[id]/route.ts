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

    const apiKey = process.env.STRIPE_SECRET_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Remboursement impossible : la clé Stripe (STRIPE_SECRET_KEY) n'est pas configurée sur le serveur." },
        { status: 503 },
      );
    }
    // Une commande payée en mode test ne se rembourse qu'avec la clé de test, et inversement
    const orderIsTest = order.stripeSessionId.startsWith('cs_test_');
    const keyIsTest = apiKey.startsWith('sk_test_') || apiKey.startsWith('rk_test_');
    if (orderIsTest !== keyIsTest) {
      return NextResponse.json(
        {
          error: orderIsTest
            ? 'Cette commande a été payée en mode test Stripe : elle ne peut pas être remboursée avec la clé réelle.'
            : 'Cette commande a été payée en mode réel : la clé Stripe configurée est une clé de test.',
        },
        { status: 400 },
      );
    }

    try {
      const stripe = new Stripe(apiKey);
      const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
      const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
      if (!paymentIntent) {
        return NextResponse.json({ error: 'Aucun paiement Stripe trouvé pour cette commande' }, { status: 400 });
      }
      // Clé d'idempotence : un double clic ne peut pas déclencher deux remboursements
      await stripe.refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `refund-${order._id}` });
    } catch (err) {
      const code = (err as { code?: string }).code;
      // Déjà remboursée depuis le tableau de bord Stripe : on aligne simplement le statut
      if (code !== 'charge_already_refunded') {
        console.error('Remboursement Stripe échoué :', code, err instanceof Error ? err.message : err);
        return NextResponse.json(
          { error: 'Le remboursement a échoué côté Stripe. Vérifiez la commande dans votre tableau de bord Stripe.' },
          { status: 502 },
        );
      }
    }
  }

  const updated = await updateOrderStatus(id, status);
  if (!updated) return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });

  return NextResponse.json(updated);
}
