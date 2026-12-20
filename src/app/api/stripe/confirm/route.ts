import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { finalizeStripeSession } from '@/lib/finalize-order';

export const dynamic = 'force-dynamic';

// Appelée par /paiement/succes. Le webhook fait le même travail : le premier arrivé crée la commande.
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session_id');
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return NextResponse.json({ error: 'session_id invalide' }, { status: 400 });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const stripeSession = await stripe.checkout.sessions.retrieve(sessionId);
    const result = await finalizeStripeSession(stripeSession);

    switch (result.status) {
      case 'created':
      case 'existing':
        return NextResponse.json({ orderNumber: result.orderNumber });
      case 'processing':
        return NextResponse.json({ processing: true }, { status: 202 });
      case 'unpaid':
        return NextResponse.json({ error: 'Paiement non confirmé' }, { status: 402 });
      default:
        return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    }
  } catch (err) {
    console.error('Stripe confirm error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur lors de la confirmation' }, { status: 500 });
  }
}
