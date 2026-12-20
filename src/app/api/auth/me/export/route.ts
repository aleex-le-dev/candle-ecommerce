import { NextResponse } from 'next/server';
import OrderModel from '@/lib/models/Order';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Droit d'accès et à la portabilité (RGPD art. 15 et 20) : export JSON des données du compte. */
export async function GET() {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: 'Non connecté' }, { status: 401 });
  const { user } = current;

  const orders = await OrderModel.find({ userId: user._id.toString() })
    .select('-__v -stripeSessionId')
    .sort({ createdAt: -1 })
    .lean();

  const data = {
    exportedAt: new Date().toISOString(),
    profil: {
      nom: user.name,
      email: user.email,
      telephone: user.telephone ?? '',
      adresse: user.adresse ?? '',
      cp: user.cp ?? '',
      ville: user.ville ?? '',
      pays: user.pays ?? '',
    },
    commandes: orders,
  };

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="mes-donnees-lumiere.json"',
      'Cache-Control': 'no-store',
    },
  });
}
