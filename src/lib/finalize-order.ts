import type Stripe from 'stripe';
import mongoose from 'mongoose';
import dbConnect from './mongodb';
import { createOrder, type Order } from './order-store';
import { sendInvoiceEmail } from './mailer';

export type FinalizeResult =
  | { status: 'created' | 'existing'; orderNumber: number; orderId: string }
  | { status: 'unpaid' | 'not_found' | 'processing' };

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Transforme une session Stripe payée en commande. Appelée par le webhook ET par la page de succès :
 * un verrou atomique (`claimedAt` sur la commande en attente) garantit qu'une seule création a lieu,
 * ce qui évite les doublons et les trous dans la numérotation des factures.
 */
export async function finalizeStripeSession(session: Stripe.Checkout.Session): Promise<FinalizeResult> {
  if (session.payment_status !== 'paid') return { status: 'unpaid' };

  await dbConnect();
  const db = mongoose.connection.db!;
  const orders = db.collection('orders');

  const findExisting = async () => {
    const existing = await orders.findOne({ stripeSessionId: session.id });
    return existing ? { status: 'existing' as const, orderNumber: existing.orderNumber as number, orderId: existing._id.toString() } : null;
  };

  const existing = await findExisting();
  if (existing) return existing;

  const pendingId = session.metadata?.pendingOrderId;
  if (!pendingId || !mongoose.isValidObjectId(pendingId)) return { status: 'not_found' };

  // Verrou : seul le premier appelant obtient la commande en attente
  const pending = await db.collection('pending_orders').findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(pendingId), claimedAt: { $exists: false } },
    { $set: { claimedAt: new Date() } },
    { returnDocument: 'after' },
  );

  if (!pending) {
    // Un autre appel (webhook ou page de succès) est en train de la créer : on attend son résultat
    for (let i = 0; i < 10; i++) {
      await sleep(500);
      const found = await findExisting();
      if (found) return found;
    }
    return { status: 'processing' };
  }

  let order: Order;
  try {
    order = await createOrder({
      customer: pending.customer,
      items: pending.items,
      subtotal: pending.subtotal,
      discount: pending.discount,
      shipping: pending.shipping,
      total: pending.total,
      promoCode: pending.promoCode,
      status: 'confirmed',
      userId: pending.userId ?? '',
      stripeSessionId: session.id,
      cgvAcceptedAt: pending.cgvAcceptedAt,
      cgvVersion: pending.cgvVersion ?? '',
    });
  } catch (err) {
    // Libère le verrou pour qu'un prochain appel (retry du webhook) puisse réessayer
    await db.collection('pending_orders').updateOne({ _id: pending._id }, { $unset: { claimedAt: '' } });
    throw err;
  }

  // Décrément du stock, sans descendre sous 0 (le paiement est déjà encaissé : on ne peut plus refuser)
  await Promise.all(
    (pending.items as { _id: string; qty: number }[])
      .filter(item => mongoose.isValidObjectId(item._id))
      .map(item =>
        db.collection('products').updateOne(
          { _id: new mongoose.Types.ObjectId(item._id) },
          [{ $set: { stock: { $max: [0, { $subtract: [{ $ifNull: ['$stock', 0] }, item.qty] }] } } }],
        ),
      ),
  );

  await db.collection('pending_orders').deleteOne({ _id: pending._id });

  try {
    await sendInvoiceEmail(order.customer.email, order);
  } catch (err) {
    console.error('Invoice email error:', err instanceof Error ? err.message : err);
  }

  return { status: 'created', orderNumber: order.orderNumber, orderId: order._id };
}
