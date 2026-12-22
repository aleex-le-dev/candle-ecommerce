import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { resolveMx } from 'node:dns/promises';
import { requireAdmin } from '@/lib/admin-auth';
import { LEGAL, TODO } from '@/lib/legal';
import { baseUrl, CONTACT_EMAIL } from '@/lib/site';
import { verifySmtp, mailConfigured } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

// Diagnostic de configuration pour l'admin. Ne renvoie JAMAIS de valeur secrète :
// seulement des états (ok / à faire / erreur) et des indications.
type State = 'ok' | 'todo' | 'warn' | 'error';
interface Check { id: string; label: string; state: State; detail: string }

const REQUIRED_EVENTS = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'charge.refunded',
];

const withTimeout = <T,>(p: Promise<T>, ms = 8000) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), ms))]);

async function stripeChecks(): Promise<Check[]> {
  const key = process.env.STRIPE_SECRET_KEY;
  const whsec = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key) {
    return [
      { id: 'stripe', label: 'Stripe (paiement)', state: 'todo', detail: 'STRIPE_SECRET_KEY absente : le paiement est désactivé sur le site.' },
      { id: 'paypal', label: 'PayPal', state: 'todo', detail: 'Nécessite d\'abord la clé Stripe.' },
      { id: 'webhook', label: 'Webhook Stripe', state: whsec ? 'warn' : 'todo', detail: whsec ? 'STRIPE_WEBHOOK_SECRET présente, mais la clé Stripe manque.' : 'STRIPE_WEBHOOK_SECRET absente.' },
    ];
  }

  const mode = key.startsWith('sk_live_') || key.startsWith('rk_live_') ? 'réel' : 'test';
  const stripe = new Stripe(key);
  const out: Check[] = [];

  try {
    const account = await withTimeout(stripe.accounts.retrieveCurrent());
    const ready = account.charges_enabled;
    out.push({
      id: 'stripe', label: 'Stripe (paiement)',
      state: mode === 'test' ? 'warn' : ready ? 'ok' : 'warn',
      detail: mode === 'test'
        ? 'Clé de TEST : seuls les paiements fictifs fonctionnent (carte 4242 4242 4242 4242).'
        : ready ? 'Clé réelle, compte activé : les paiements sont encaissés.'
        : 'Clé réelle, mais le compte Stripe n\'est pas encore activé (informations d\'entreprise ou IBAN manquants).',
    });
  } catch (err) {
    console.error('Config Stripe :', err instanceof Error ? err.message : err);
    return [
      { id: 'stripe', label: 'Stripe (paiement)', state: 'error', detail: 'Clé refusée par Stripe : vérifiez STRIPE_SECRET_KEY.' },
      { id: 'paypal', label: 'PayPal', state: 'todo', detail: 'Nécessite une clé Stripe valide.' },
      { id: 'webhook', label: 'Webhook Stripe', state: 'todo', detail: 'Nécessite une clé Stripe valide.' },
    ];
  }

  try {
    const configs = await withTimeout(stripe.paymentMethodConfigurations.list({ limit: 20 }));
    const conf = configs.data.find(c => c.is_default && c.active) ?? configs.data.find(c => c.active);
    const available = conf?.paypal?.available === true;
    out.push({
      id: 'paypal', label: 'PayPal', state: available ? 'ok' : 'todo',
      detail: available
        ? 'Activé : proposé à côté de la carte sur la page de paiement.'
        : 'Non activé : Stripe > Paramètres > Moyens de paiement > PayPal. En attendant, seule la carte est proposée.',
    });
  } catch (err) {
    console.error('Config PayPal :', err instanceof Error ? err.message : err);
    out.push({ id: 'paypal', label: 'PayPal', state: 'warn', detail: 'Impossible de lire les moyens de paiement Stripe.' });
  }

  try {
    const url = `${baseUrl()}/api/stripe/webhook`;
    const endpoints = await withTimeout(stripe.webhookEndpoints.list({ limit: 100 }));
    const ep = endpoints.data.find(e => e.url === url);
    const missing = ep
      ? REQUIRED_EVENTS.filter(ev => !ep.enabled_events.includes('*') && !ep.enabled_events.includes(ev as never))
      : REQUIRED_EVENTS;
    const state: State = !ep || !whsec ? 'todo' : ep.status !== 'enabled' || missing.length ? 'warn' : 'ok';
    out.push({
      id: 'webhook', label: 'Webhook Stripe', state,
      detail: !ep ? `Aucun webhook vers ${url} (événements : ${REQUIRED_EVENTS.join(', ')}).`
        : ep.status !== 'enabled' ? 'Webhook désactivé dans Stripe.'
        : missing.length ? `Événements manquants : ${missing.join(', ')}.`
        : !whsec ? 'Webhook créé, mais STRIPE_WEBHOOK_SECRET (whsec_…) est absente dans Plesk.'
        : 'Webhook actif avec les 3 événements.',
    });
  } catch (err) {
    console.error('Config webhook :', err instanceof Error ? err.message : err);
    out.push({ id: 'webhook', label: 'Webhook Stripe', state: 'warn', detail: 'Impossible de lire les webhooks Stripe.' });
  }
  return out;
}

async function smtpCheck(): Promise<Check> {
  if (!mailConfigured()) {
    return { id: 'smtp', label: 'Emails (SMTP)', state: 'todo', detail: 'SMTP_USER / SMTP_PASS absents : aucun email ne part (connexion, factures, contact).' };
  }
  try {
    await withTimeout(verifySmtp(), 12000);
    return { id: 'smtp', label: 'Emails (SMTP)', state: 'ok', detail: `Connexion au serveur d'envoi réussie. Formulaire de contact reçu sur ${process.env.CONTACT_INBOX ? 'CONTACT_INBOX' : 'SMTP_USER'}.` };
  } catch (err) {
    console.error('Config SMTP :', err instanceof Error ? err.message : err);
    return { id: 'smtp', label: 'Emails (SMTP)', state: 'error', detail: 'Connexion refusée : vérifiez SMTP_HOST, SMTP_PORT, SMTP_USER et SMTP_PASS (mot de passe d\'application Gmail).' };
  }
}

async function groqCheck(): Promise<Check> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { id: 'groq', label: 'Chatbot (Groq)', state: 'todo', detail: 'GROQ_API_KEY absente : la bulle de discussion est masquée.' };
  try {
    const res = await withTimeout(fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: `Bearer ${key}` } }));
    return res.ok
      ? { id: 'groq', label: 'Chatbot (Groq)', state: 'ok', detail: 'Clé valide.' }
      : { id: 'groq', label: 'Chatbot (Groq)', state: 'error', detail: `Clé refusée par Groq (HTTP ${res.status}).` };
  } catch {
    return { id: 'groq', label: 'Chatbot (Groq)', state: 'warn', detail: 'Groq injoignable pour le moment.' };
  }
}

async function contactEmailCheck(): Promise<Check> {
  const domain = CONTACT_EMAIL.split('@')[1];
  try {
    const mx = await withTimeout(resolveMx(domain), 5000);
    if (mx.length) return { id: 'contact', label: 'Adresse de contact', state: 'ok', detail: `${CONTACT_EMAIL} peut recevoir des emails.` };
  } catch { /* domaine inexistant ou sans MX */ }
  return { id: 'contact', label: 'Adresse de contact', state: 'error', detail: `${CONTACT_EMAIL} ne peut pas recevoir d'email (domaine ${domain} sans serveur de messagerie). À changer dans src/lib/site.ts.` };
}

function legalCheck(): Check {
  const missing: string[] = [];
  const walk = (obj: unknown, path: string) => {
    if (obj === TODO) missing.push(path);
    else if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      for (const [k, v] of Object.entries(obj)) walk(v, path ? `${path}.${k}` : k);
    }
  };
  walk(LEGAL, '');
  return missing.length
    ? { id: 'legal', label: 'Informations légales', state: 'todo', detail: `${missing.length} champ(s) « À COMPLÉTER » dans src/lib/legal.ts : ${missing.join(', ')}.` }
    : { id: 'legal', label: 'Informations légales', state: 'ok', detail: 'Toutes les informations obligatoires sont renseignées.' };
}

function basicsCheck(): Check[] {
  const secret = process.env.AUTH_SECRET ?? '';
  const google = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI);
  return [
    { id: 'auth', label: 'Sessions (AUTH_SECRET)', state: secret.length >= 32 ? 'ok' : 'error', detail: secret.length >= 32 ? 'Secret de session défini.' : 'AUTH_SECRET absente ou trop courte (≥ 32 caractères).' },
    { id: 'google', label: 'Connexion Google', state: google ? 'ok' : 'todo', detail: google ? 'Identifiants OAuth définis.' : 'GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI incomplets.' },
  ];
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const [stripe, smtp, groq, contact] = await Promise.all([stripeChecks(), smtpCheck(), groqCheck(), contactEmailCheck()]);
  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    groups: [
      { title: 'Paiement', checks: stripe },
      { title: 'Emails et contact', checks: [smtp, contact] },
      { title: 'Site', checks: [groq, ...basicsCheck(), legalCheck()] },
    ],
  });
}
