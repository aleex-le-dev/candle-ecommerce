import { NextRequest, NextResponse } from 'next/server';
import { getAllValeurs, createValeur } from '@/lib/valeurs-store';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, valeurSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await getAllValeurs());
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la récupération des valeurs' }, { status: 500 });
  }
}

const createSchema = valeurSchema.partial().required({ title: true, desc: true });

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await parseBody(req, createSchema);
  if (error) return error;

  try {
    const valeur = await createValeur({ icon: data.icon ?? '', title: data.title, desc: data.desc, order: data.order ?? 0 });
    return NextResponse.json(valeur, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}
