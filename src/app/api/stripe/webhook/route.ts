import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { finalizeStripeSession } from '@/lib/finalize-order';
import { markOrderRefundedBySession } from '@/lib/order-store';

export const dynamic = 'force-dynamic';

/**
 * Webhook Stripe : crée la commande même si le client ferme l'onglet avant la page de succès.
 * À configurer dans le dashboard Stripe → Développeurs → Webhooks, URL : <BASE_URL>/api/stripe/webhook
 * Événements : checkout.session.completed, checkout.session.async_payment_succeeded, charge.refunded
 */
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!secret || !apiKey) {
    console.error('Webhook Stripe : STRIPE_WEBHOOK_SECRET ou STRIPE_SECRET_KEY manquant');
    return NextResponse.json({ error: 'Webhook non configuré' }, { status: 500 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'Signature manquante' }, { status: 400 });

  const stripe = new Stripe(apiKey);
  let event: Stripe.Event;
  try {
    // Le corps brut est indispensable à la vérification de signature
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    console.error('Webhook Stripe : signature invalide', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Signature invalide' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    try {
      const result = await finalizeStripeSession(event.data.object);
      // 'processing' : un autre appel est en cours ; on demande à Stripe de réessayer plus tard
      if (result.status === 'processing') return NextResponse.json({ retry: true }, { status: 503 });
    } catch (err) {
      console.error('Webhook Stripe : erreur de finalisation', err instanceof Error ? err.message : err);
      return NextResponse.json({ error: 'Erreur de traitement' }, { status: 500 }); // Stripe réessaiera
    }
  }

  // Remboursement total fait depuis le tableau de bord Stripe : la commande passe en « remboursée »
  if (event.type === 'charge.refunded') {
    const charge = event.data.object;
    const paymentIntent = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
    if (charge.refunded && paymentIntent) {
      try {
        const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntent, limit: 1 });
        const sessionId = sessions.data[0]?.id;
        if (sessionId) await markOrderRefundedBySession(sessionId);
      } catch (err) {
        console.error('Webhook Stripe : synchronisation du remboursement', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Erreur de traitement' }, { status: 500 }); // Stripe réessaiera
      }
    }
  }

  return NextResponse.json({ received: true });
}
