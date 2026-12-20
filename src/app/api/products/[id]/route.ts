import { NextRequest, NextResponse } from 'next/server';
import { getProductById, updateProduct, deleteProduct } from '@/lib/products-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, productSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, ctx: RouteContext<'/api/products/[id]'>) {
  const { id } = await ctx.params;
  const product = await getProductById(id);
  if (!product) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 });
  return NextResponse.json(product);
}

export async function PUT(req: NextRequest, ctx: RouteContext<'/api/products/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, productSchema.partial());
  if (error) return error;

  try {
    const { id } = await ctx.params;
    const updated = await updateProduct(id, data);
    if (!updated) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PUT /api/products error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/products/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await ctx.params;
  const success = await deleteProduct(id);
  if (!success) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 });
  return NextResponse.json({ success: true });
}
