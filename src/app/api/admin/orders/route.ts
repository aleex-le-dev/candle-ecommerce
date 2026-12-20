import { NextResponse } from 'next/server';
import { getAllOrders } from '@/lib/order-store';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const orders = await getAllOrders();
    return NextResponse.json(orders);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
