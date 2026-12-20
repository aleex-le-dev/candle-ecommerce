import { NextRequest, NextResponse } from 'next/server';
import { getAllProducts, createProduct } from '@/lib/products-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, productSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await getAllProducts());
  } catch (err) {
    console.error('GET /api/products error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

const createSchema = productSchema.partial().required({ name: true, price: true });

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, createSchema);
  if (error) return error;

  try {
    const product = await createProduct({
      name: data.name,
      category: data.category || 'Non catégorisé',
      price: data.price,
      description: data.description ?? '',
      details: data.details ?? '',
      variables: data.variables ?? [],
      image: data.image ?? '',
      gallery: data.gallery ?? [],
      stock: data.stock ?? 0,
      featured: data.featured ?? false,
    });
    return NextResponse.json(product, { status: 201 });
  } catch (err) {
    console.error('POST /api/products error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur lors de la création du produit' }, { status: 500 });
  }
}
