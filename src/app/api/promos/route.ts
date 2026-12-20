import { NextRequest, NextResponse } from 'next/server';
import { getAllPromos, createPromo } from '@/lib/promo-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, promoUpdateSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

// Liste complète (y compris codes privés) : réservée à l'admin
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    return NextResponse.json(await getAllPromos());
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, promoUpdateSchema);
  if (error) return error;
  if (!data.code || !data.type || data.value === undefined) {
    return NextResponse.json({ error: 'code, type et value sont requis' }, { status: 400 });
  }

  try {
    const promo = await createPromo({
      code: data.code,
      type: data.type,
      value: data.value,
      minOrder: data.minOrder ?? 0,
      active: data.active ?? true,
      isPublic: data.isPublic ?? false,
      expiresAt: data.expiresAt ?? null,
    });
    return NextResponse.json(promo, { status: 201 });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return NextResponse.json({ error: 'Ce code existe déjà' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
