import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    await dbConnect();
    const db = mongoose.connection.db!;
    const [products, promos, histoire, valeurs, categories, orders] = await Promise.all([
      db.collection('products').countDocuments(),
      db.collection('promos').countDocuments(),
      db.collection('articles').countDocuments(),
      db.collection('valeurs').countDocuments(),
      db.collection('categories').countDocuments(),
      db.collection('orders').countDocuments(),
    ]);
    return NextResponse.json({ products, promos, histoire, valeurs, categories, orders });
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
