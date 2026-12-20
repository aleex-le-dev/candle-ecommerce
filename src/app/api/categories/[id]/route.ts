import { NextRequest, NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import dbConnect from '@/lib/mongodb';
import CategoryModel from '@/lib/models/Category';
import { requireAdmin } from '@/lib/admin-auth';
import { parseBody, categorySchema } from '@/lib/validation';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

  const { data, error } = await parseBody(req, categorySchema);
  if (error) return error;

  try {
    await dbConnect();
    const cat = await CategoryModel.findByIdAndUpdate(id, { name: data.name }, { returnDocument: 'after' });
    if (!cat) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    return NextResponse.json(cat);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return NextResponse.json({ error: 'Cette catégorie existe déjà' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

  await dbConnect();
  await CategoryModel.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
