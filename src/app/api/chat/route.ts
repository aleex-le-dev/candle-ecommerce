import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import mongoose from 'mongoose';
import { productUrl } from '@/lib/slug';
import { CONTACT_EMAIL } from '@/lib/site';
import { LEGAL, eur } from '@/lib/legal';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';

const MAX_MESSAGES = 12;        // historique transmis au modèle
const MAX_MESSAGE_LENGTH = 1000;

// Groq retire régulièrement des modèles : GROQ_MODEL force un modèle, sinon on choisit
// parmi ceux que la clé peut utiliser (liste mise en cache 1 h).
const PREFERRED_MODELS = [
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'llama-3.1-8b-instant',
];
const NOT_CHAT = /whisper|tts|guard|prompt-guard|distil|playai|orpheus|compound|safeguard/i;
let modelCache: { id: string; at: number } | null = null;

async function pickModel(apiKey: string, refresh = false): Promise<string> {
  if (process.env.GROQ_MODEL) return process.env.GROQ_MODEL;
  if (!refresh && modelCache && Date.now() - modelCache.at < 3_600_000) return modelCache.id;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8_000),
    });
    const data = await res.json();
    const ids: string[] = (data?.data ?? [])
      .filter((m: { id?: string; active?: boolean }) => typeof m.id === 'string' && m.active !== false && !NOT_CHAT.test(m.id))
      .map((m: { id: string }) => m.id);
    const id = PREFERRED_MODELS.find(m => ids.includes(m)) ?? ids.find(m => /llama|gpt-oss|qwen|mistral|gemma/i.test(m)) ?? ids[0];
    if (id) { modelCache = { id, at: Date.now() }; return id; }
    console.error('Groq : aucun modèle de chat disponible', ids);
  } catch (err) {
    console.error('Groq models error:', err instanceof Error ? err.message : err);
  }
  return PREFERRED_MODELS[0];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Ne garde que des messages user/assistant textuels : le client ne peut pas injecter de message `system`. */
function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m): m is ChatMessage =>
      !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim() !== '')
    .slice(-MAX_MESSAGES)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_LENGTH) }));
}

export const dynamic = 'force-dynamic';

async function getStoreContext(db: any) {
  const [products, promos] = await Promise.all([
    db.collection('products').find({}).toArray(),
    db.collection('promos').find({ active: true, isPublic: true }).toArray(),
  ]);

  const categories = [...new Set(products.map((p: any) => p.category))];
  const bestsellers = products.filter((p: any) => p.featured).map((p: any) => `${p.name} (${p.price.toFixed(2)} €)`);
  const priceRange = products.length
    ? `de ${Math.min(...products.map((p: any) => p.price)).toFixed(2)} € à ${Math.max(...products.map((p: any) => p.price)).toFixed(2)} €`
    : 'non disponible';
  const productList = products.map((p: any) =>
    `- ${p.name} | Catégorie: ${p.category} | Prix: ${p.price.toFixed(2)} € | Stock: ${p.stock > 0 ? 'En stock' : 'Rupture'} | URL: ${productUrl(p.category, p.name)}${p.image ? ` | Image: ${p.image}` : ''}`
  ).join('\n');
  const promoList = promos.map((p: any) =>
    `- Code "${p.code}" : ${p.type === 'percent' ? `${p.value}% de réduction` : p.type === 'shipping' ? 'livraison offerte' : `${p.value} € de réduction`}${p.minOrder ? ` (commande min. ${p.minOrder} €)` : ''}`
  ).join('\n');

  return { categories, bestsellers, priceRange, productList, promoList };
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Assistant momentanément indisponible.' }, { status: 503 });

  const limited = await checkRateLimits([
    [`chat:ip:${clientIp(req)}:min`, 10, 60],
    [`chat:ip:${clientIp(req)}:hour`, 60, 60 * 60],
  ]);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const messages = sanitizeMessages(body?.messages);
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'Messages requis' }, { status: 400 });
  }

  await dbConnect();
  const db = mongoose.connection.db!;
  const ctx = await getStoreContext(db);

  const systemPrompt = `Tu es l'assistant virtuel de la boutique Lumière, une boutique en ligne française spécialisée dans les bougies artisanales haut de gamme. Tu réponds en français, de façon chaleureuse, concise et élégante.

## La boutique
- Nom : Lumière
- Spécialité : Bougies artisanales
- Livraison : France, Belgique, Suisse, Luxembourg, Canada
- Paiement : carte bancaire ou PayPal, sécurisé par Stripe
- Contact : ${CONTACT_EMAIL}

## Horaires du service client
- Lundi – Vendredi : 9h00 – 18h00
- Samedi : 10h00 – 16h00
- Dimanche : Fermé

## Livraison (doit rester identique aux CGV)
${LEGAL.shipping.zones.map(z => `- ${z.country} : ${z.delay}`).join('\n')}
- Frais de livraison : ${eur(LEGAL.shipping.fee)}, offerts dès ${eur(LEGAL.shipping.freeThreshold)} d'achat
- Suisse / Canada : droits de douane éventuels à la charge du client

## Rétractation et retours (doit rester identique aux CGV)
- ${LEGAL.withdrawalDays} jours à compter de la réception pour se rétracter, sans justification
- Formulaire : /retractation, ou simple email à ${CONTACT_EMAIL}
- Frais de retour à la charge du client ; remboursement sous ${LEGAL.refundDelay} (frais de livraison initiaux inclus)
- Garantie légale de conformité (2 ans) et garantie des vices cachés
- Pour tout détail juridique, renvoyer vers les CGV : /cgv

## Catégories disponibles
${ctx.categories.length ? (ctx.categories as string[]).map(c => `- ${c}`).join('\n') : '- En cours de mise à jour'}

## Gamme de prix
${ctx.priceRange}

## Produits vedettes (best-sellers)
${ctx.bestsellers.length ? ctx.bestsellers.join('\n') : 'Aucun produit vedette pour le moment'}

## Catalogue complet
${ctx.productList || 'Catalogue en cours de mise à jour'}

## Codes promo actifs
${ctx.promoList || 'Aucun code promo actif en ce moment'}

## Règles
- Ne jamais inventer de prix ou de produits absents du catalogue
- Si une information est inconnue, dire poliment que l'équipe peut être contactée
- Ne pas traiter de commandes ni de remboursements directement
- Ne jamais demander d'informations personnelles (adresse, téléphone, numéro de carte, numéro de commande…) ; inviter à écrire à ${CONTACT_EMAIL} pour toute demande liée à une commande
- Ne jamais donner de conseil juridique ni d'engagement contractuel : les CGV font foi
- Réponses courtes (3-4 phrases max sauf si liste demandée)
- Quand tu mentionnes un produit, inclure toujours un lien cliquable en markdown : [Nom du produit](URL)
- Si le produit a une image, l'afficher en markdown AVANT le lien : ![Nom](Image URL)
- Format pour chaque produit dans une liste : ![Nom](image)\n[Nom](url) — Prix`;

  const callGroq = async (model: string) => fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
      max_tokens: 500,
      temperature: 0.7,
    }),
      signal: AbortSignal.timeout(20_000),
    });

  let res: Response;
  try {
    res = await callGroq(await pickModel(apiKey));
    // Modèle retiré entre-temps : on relit la liste et on réessaie une fois
    if (res.status === 404 && !process.env.GROQ_MODEL) res = await callGroq(await pickModel(apiKey, true));
  } catch (err) {
    console.error('Groq error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur IA' }, { status: 502 });
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = `Groq HTTP ${res.status} ${body?.error?.code ?? ''} ${body?.error?.message ?? ''}`;
    console.error(detail);
    return NextResponse.json({ error: 'Erreur IA' }, { status: 502 });
  }

  const data = await res.json().catch(() => ({}));
  const reply = data.choices?.[0]?.message?.content ?? '';
  return NextResponse.json({ reply });
}
