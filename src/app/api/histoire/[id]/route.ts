import { NextRequest, NextResponse } from 'next/server';
import { getArticleById, updateArticle, deleteArticle } from '@/lib/histoire-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, articleSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, ctx: RouteContext<'/api/histoire/[id]'>) {
  const { id } = await ctx.params;
  const article = await getArticleById(id);
  if (!article) return NextResponse.json({ error: 'Article introuvable' }, { status: 404 });
  return NextResponse.json(article);
}

export async function PUT(req: NextRequest, ctx: RouteContext<'/api/histoire/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, articleSchema.partial());
  if (error) return error;

  try {
    const { id } = await ctx.params;
    const updated = await updateArticle(id, data);
    if (!updated) return NextResponse.json({ error: 'Article introuvable' }, { status: 404 });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/histoire/[id]'>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await ctx.params;
  const success = await deleteArticle(id);
  if (!success) return NextResponse.json({ error: 'Article introuvable' }, { status: 404 });
  return NextResponse.json({ success: true });
}
