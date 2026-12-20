import { NextResponse } from 'next/server';
import { z } from 'zod';
import { EMAIL_REGEX } from './site';

// Schémas des corps de requête admin. Les champs inconnus sont ignorés (pas d'assignation de masse :
// impossible d'écrire _id, createdAt ou un champ arbitraire en base).
// Pas de .default() ici : les mêmes schémas servent en `.partial()` pour les PUT, où un défaut écraserait la valeur existante.

const text = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => z.string().trim().min(1, 'Champ requis').max(max);
const money = z.coerce.number().finite().min(0).max(100_000);

export const productSchema = z.object({
  name: requiredText(200),
  category: text(100),
  price: money,
  description: text(10_000),
  details: text(10_000),
  variables: z.array(z.object({ name: text(100), value: text(500) })).max(50),
  image: text(2_000),
  gallery: z.array(text(2_000)).max(30),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  featured: z.boolean(),
});

const promoBase = z.object({
  code: z.string().trim().toUpperCase().min(1).max(40).regex(/^[A-Z0-9_-]+$/, 'Code : lettres, chiffres, - et _ uniquement'),
  type: z.enum(['percent', 'fixed', 'shipping']),
  value: money,
  minOrder: money,
  active: z.boolean(),
  isPublic: z.boolean(),
  // '' ou null = pas d'expiration
  expiresAt: z.union([z.string(), z.null()]).transform(v => (v ? new Date(v) : null))
    .refine(d => d === null || !Number.isNaN(d.getTime()), 'Date invalide'),
});

const percentMax = (p: { type?: string; value?: number }) => p.type !== 'percent' || p.value === undefined || p.value <= 100;
export const promoSchema = promoBase.refine(percentMax, { message: 'Un pourcentage ne peut pas dépasser 100', path: ['value'] });
export const promoUpdateSchema = promoBase.partial().refine(percentMax, { message: 'Un pourcentage ne peut pas dépasser 100', path: ['value'] });

export const articleSchema = z.object({
  theme: requiredText(200),
  title: requiredText(300),
  body: requiredText(50_000),
  image: text(2_000),
  imageAlt: text(300),
  order: z.coerce.number().int().min(0).max(10_000),
});

export const valeurSchema = z.object({
  icon: text(50),
  title: requiredText(200),
  desc: requiredText(2_000),
  order: z.coerce.number().int().min(0).max(10_000),
});

export const categorySchema = z.object({ name: requiredText(100) });

export const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded']),
});

/** Lit et valide le JSON d'une requête. Renvoie soit les données, soit une réponse 400 prête à retourner. */
export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ data: z.output<S>; error?: undefined } | { data?: undefined; error: NextResponse }> {
  const json = await req.json().catch(() => undefined);
  const result = schema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path?.join('.');
    return {
      error: NextResponse.json(
        { error: `${field ? `${field} : ` : ''}${issue?.message ?? 'Données invalides'}` },
        { status: 400 },
      ),
    };
  }
  return { data: result.data };
}

/** Formulaire de contact public. `website` est un piège à robots : il doit rester vide. */
export const contactSchema = z.object({
  name: requiredText(100),
  email: z.string().trim().max(200).regex(EMAIL_REGEX, 'Adresse email invalide'),
  message: z.string().trim().min(10, 'Message trop court (10 caractères minimum)').max(5000),
  website: z.string().max(200).optional(),
});
