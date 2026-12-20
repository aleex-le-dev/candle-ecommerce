import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import dbConnect from '@/lib/mongodb';
import mongoose from 'mongoose';
import ProductModel from '@/lib/models/Product';
import { validatePromo } from '@/lib/promo-store';
import { computeShipping } from '@/lib/pricing';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';
import { isValidEmail } from '@/lib/site';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';
import { LEGAL } from '@/lib/legal';

export const dynamic = 'force-dynamic';

const CUSTOMER_FIELDS = ['prenom', 'nom', 'email', 'telephone', 'adresse', 'cp', 'ville', 'pays'] as const;
const MAX_QTY = 99;

type SessionParams = NonNullable<Parameters<Stripe['checkout']['sessions']['create']>[0]>;
type LineItem = NonNullable<SessionParams['line_items']>[number];
type Discount = NonNullable<SessionParams['discounts']>[number];

interface CheckoutBody {
  customer?: Record<string, unknown>;
  items?: { _id?: unknown; qty?: unknown }[];
  promoCode?: unknown;
  acceptCgv?: unknown;
}

interface ProductDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  price: number;
  image?: string;
  stock?: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

/**
 * Crée une session Stripe Checkout.
 * Le client n'envoie que { customer, items: [{ _id, qty }], promoCode } :
 * prix, réduction, livraison et total sont recalculés ici depuis la base.
 */
// Les commandes en attente non payées sont purgées automatiquement après 48 h
// (une session Stripe Checkout expire au bout de 24 h).
let pendingTtlIndex: Promise<unknown> | null = null;
function ensurePendingTtl() {
  pendingTtlIndex ??= mongoose.connection.db!
    .collection('pending_orders')
    .createIndex({ createdAt: 1 }, { expireAfterSeconds: 48 * 60 * 60 })
    .catch(() => { pendingTtlIndex = null; });
  return pendingTtlIndex;
}

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Le paiement en ligne est momentanément indisponible.' }, { status: 503 });
  }

  const limited = await checkRateLimits([[`checkout:ip:${clientIp(req)}`, 20, 10 * 60]]);
  if (limited) return limited;

  let body: CheckoutBody;
  try {
    body = await req.json();
  } catch {
    return bad('Requête invalide');
  }

  // Acceptation des CGV obligatoire, conservée comme preuve (date + version)
  if (body?.acceptCgv !== true) return bad('Vous devez accepter les conditions générales de vente.');

  // ── Client ──
  const customer: Record<string, string> = {};
  for (const key of CUSTOMER_FIELDS) {
    const value = body?.customer?.[key];
    customer[key] = typeof value === 'string' ? value.trim().slice(0, 200) : '';
  }
  if (!isValidEmail(customer.email)) return bad('Email invalide');
  if (!customer.prenom || !customer.nom || !customer.adresse || !customer.cp || !customer.ville) {
    return bad('Adresse de livraison incomplète');
  }

  // ── Articles : on ne garde que l'id et la quantité ──
  if (!Array.isArray(body?.items) || body.items.length === 0) return bad('Panier vide');

  const qtyById = new Map<string, number>();
  for (const item of body.items) {
    const id = String(item?._id ?? '');
    const qty = Number(item?.qty);
    if (!mongoose.isValidObjectId(id) || !Number.isInteger(qty) || qty < 1) return bad('Panier invalide');
    qtyById.set(id, (qtyById.get(id) ?? 0) + qty);
  }

  await dbConnect();
  const products = await ProductModel.find({ _id: mongoose.trusted({ $in: [...qtyById.keys()] }) }).lean<ProductDoc[]>();
  if (products.length !== qtyById.size) return bad('Un article de votre panier n\'est plus disponible.');

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;
  const items = products.map(p => {
    const qty = qtyById.get(p._id.toString())!;
    return { _id: p._id.toString(), name: p.name, price: Number(p.price), qty, image: p.image ?? '', stock: Number(p.stock) || 0 };
  });

  for (const item of items) {
    if (item.qty > MAX_QTY) return bad(`Quantité maximale : ${MAX_QTY} par article.`);
    if (item.qty > item.stock) {
      return bad(item.stock > 0
        ? `Stock insuffisant pour « ${item.name} » (${item.stock} disponible${item.stock > 1 ? 's' : ''}).`
        : `« ${item.name} » est en rupture de stock.`);
    }
  }

  // ── Montants calculés côté serveur ──
  const subtotal = round2(items.reduce((sum, i) => sum + i.price * i.qty, 0));

  let discount = 0;
  let freeShipping = false;
  let promoCode = '';
  if (typeof body?.promoCode === 'string' && body.promoCode.trim()) {
    const promo = await validatePromo(body.promoCode, subtotal);
    if (!promo.valid) return bad(`Code promo : ${promo.error ?? 'invalide'}`);
    discount = round2(Math.min(promo.discount, subtotal));
    freeShipping = !!promo.freeShipping;
    promoCode = promo.promo!.code;
  }

  const shipping = computeShipping(subtotal, freeShipping);
  const total = round2(Math.max(0, subtotal - discount + shipping));

  if (total < 0.5) return bad('Le montant minimum pour le paiement en ligne est de 0,50 €.');

  // Le compte est rattaché dès maintenant : le webhook Stripe n'a pas accès au cookie de session
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const userId = (token && verifySession(token)?.userId) || '';

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    await ensurePendingTtl();

    // Commande en attente : transformée en commande par le webhook ou /api/stripe/confirm après paiement
    const db = mongoose.connection.db!;
    const pending = await db.collection('pending_orders').insertOne({
      userId,
      cgvAcceptedAt: new Date(),
      cgvVersion: LEGAL.lastUpdate,
      customer,
      items: items.map(({ _id, name, price, qty, image }) => ({ _id, name, price, qty, image })),
      subtotal, discount, shipping, total, promoCode,
      createdAt: new Date(),
    });

    const lineItems: LineItem[] = items.map(item => {
      const image = item.image && (item.image.startsWith('http') ? item.image : `${baseUrl}${item.image}`);
      return {
        price_data: {
          currency: 'eur',
          product_data: { name: item.name, ...(image ? { images: [image] } : {}) },
          unit_amount: Math.round(item.price * 100),
        },
        quantity: item.qty,
      };
    });

    if (shipping > 0) {
      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: { name: 'Frais de livraison' },
          unit_amount: Math.round(shipping * 100),
        },
        quantity: 1,
      });
    }

    const discounts: Discount[] = [];
    if (discount > 0) {
      const coupon = await stripe.coupons.create({
        amount_off: Math.round(discount * 100),
        currency: 'eur',
        duration: 'once',
        max_redemptions: 1,
        name: promoCode ? `Code ${promoCode}` : 'Réduction',
      });
      discounts.push({ coupon: coupon.id });
    }

    type SessionParams = NonNullable<Parameters<typeof stripe.checkout.sessions.create>[0]>;
    const params = (methods: NonNullable<SessionParams['payment_method_types']>): SessionParams => ({
      payment_method_types: methods,
      line_items: lineItems,
      ...(discounts.length ? { discounts } : {}),
      mode: 'payment',
      customer_email: customer.email,
      billing_address_collection: 'auto',
      locale: 'fr',
      metadata: { pendingOrderId: pending.insertedId.toString() },
      success_url: `${baseUrl}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/paiement`,
    });

    // Carte + PayPal. Si PayPal n'est pas (encore) activé dans le tableau de bord Stripe,
    // Stripe refuse la session : on repasse alors en carte seule pour ne jamais bloquer le paiement.
    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create(params(['card', 'paypal']));
    } catch (err) {
      if (!(err instanceof Stripe.errors.StripeInvalidRequestError)) throw err;
      console.warn('Stripe : PayPal indisponible, paiement par carte seule —', err.message);
      session = await stripe.checkout.sessions.create(params(['card']));
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err instanceof Error ? err.message : err);
    return bad('Impossible de créer le paiement. Veuillez réessayer.', 500);
  }
}
