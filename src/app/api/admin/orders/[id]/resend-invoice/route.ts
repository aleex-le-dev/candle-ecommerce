import { NextRequest, NextResponse } from 'next/server';
import { getOrderById } from '@/lib/order-store';
import { sendInvoiceEmail } from '@/lib/mailer';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });

  try {
    await sendInvoiceEmail(order.customer.email, order);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "L'email n'a pas pu être envoyé (vérifiez la configuration SMTP)." }, { status: 503 });
  }
}
