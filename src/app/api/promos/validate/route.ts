import { NextRequest, NextResponse } from 'next/server';
import { validatePromo } from '@/lib/promo-store';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  // Limite la découverte de codes privés par essais successifs
  const limited = await checkRateLimits([[`promo:ip:${clientIp(req)}`, 20, 10 * 60]]);
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const code = (searchParams.get('code') ?? '').trim().slice(0, 40);
  const total = Number(searchParams.get('total') ?? 0);

  if (!code) {
    return NextResponse.json({ valid: false, error: 'Code manquant', discount: 0 }, { status: 400 });
  }
  if (!Number.isFinite(total) || total < 0) {
    return NextResponse.json({ valid: false, error: 'Montant invalide', discount: 0 }, { status: 400 });
  }

  try {
    const r = await validatePromo(code, total);
    // Ne renvoie que ce dont le panier a besoin (pas l'identifiant ni les réglages internes du code)
    return NextResponse.json({
      valid: r.valid,
      discount: r.discount,
      ...(r.error ? { error: r.error } : {}),
      ...(r.freeShipping ? { freeShipping: true } : {}),
      ...(r.promo ? { promo: { code: r.promo.code, type: r.promo.type, value: r.promo.value } } : {}),
    });
  } catch {
    return NextResponse.json({ valid: false, error: 'Erreur serveur', discount: 0 }, { status: 500 });
  }
}
