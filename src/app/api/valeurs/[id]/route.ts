import { NextRequest, NextResponse } from 'next/server';
import { getValeurById, updateValeur, deleteValeur } from '@/lib/valeurs-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, valeurSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, ctx: RouteContext<'/api/valeurs/[id]'>) {
  const { id } = await ctx.params;
  const valeur = await getValeurById(id);
  if (!valeur) return NextResponse.json({ error: 'Valeur introuvable' }, { status: 404 });
  return NextResponse.json(valeur);
}

export async function PUT(req: NextRequest, ctx: RouteContext<'/api/valeurs/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, valeurSchema.partial());
  if (error) return error;

  try {
    const { id } = await ctx.params;
    const updated = await updateValeur(id, data);
    if (!updated) return NextResponse.json({ error: 'Valeur introuvable' }, { status: 404 });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/valeurs/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await ctx.params;
  const success = await deleteValeur(id);
  if (!success) return NextResponse.json({ error: 'Valeur introuvable' }, { status: 404 });
  return NextResponse.json({ success: true });
}
