import { NextRequest, NextResponse } from 'next/server';
import { updatePromo, deletePromo } from '@/lib/promo-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, promoUpdateSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest, ctx: RouteContext<'/api/promos/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, promoUpdateSchema);
  if (error) return error;

  try {
    const { id } = await ctx.params;
    const updated = await updatePromo(id, data);
    if (!updated) return NextResponse.json({ error: 'Code introuvable' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return NextResponse.json({ error: 'Ce code existe déjà' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/promos/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await ctx.params;
  const ok = await deletePromo(id);
  if (!ok) return NextResponse.json({ error: 'Code introuvable' }, { status: 404 });
  return NextResponse.json({ success: true });
}
