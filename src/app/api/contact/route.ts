import { NextRequest, NextResponse } from 'next/server';
import { parseBody, contactSchema } from '@/lib/validation';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';
import { sendContactMessage, MAIL_FAILED_MESSAGE } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

/** Formulaire de contact : validé, limité (anti-spam), puis envoyé par email à la boutique. */
export async function POST(req: NextRequest) {
  const limited = await checkRateLimits([
    [`contact:ip:${clientIp(req)}`, 5, 60 * 60],
    ['contact:global', 100, 24 * 60 * 60],
  ]);
  if (limited) return limited;

  const { data, error } = await parseBody(req, contactSchema);
  if (error) return error;

  // Champ piège rempli : un robot. On répond « envoyé » sans rien faire.
  if (data.website) return NextResponse.json({ ok: true });

  try {
    await sendContactMessage({ name: data.name, email: data.email, message: data.message });
  } catch (err) {
    console.error('Contact : envoi impossible', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: MAIL_FAILED_MESSAGE }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
