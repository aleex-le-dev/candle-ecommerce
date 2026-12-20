import { NextRequest, NextResponse } from 'next/server';
import { getAllArticles, createArticle } from '@/lib/histoire-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, articleSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await getAllArticles());
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la récupération des articles' }, { status: 500 });
  }
}

const createSchema = articleSchema.partial().required({ theme: true, title: true, body: true });

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, createSchema);
  if (error) return error;

  try {
    const article = await createArticle({
      theme: data.theme,
      title: data.title,
      body: data.body,
      image: data.image ?? '',
      imageAlt: data.imageAlt ?? '',
      order: data.order ?? 0,
    });
    return NextResponse.json(article, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}
