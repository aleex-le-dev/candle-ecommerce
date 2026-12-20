import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { sendMagicLinkEmail, MAIL_FAILED_MESSAGE } from '@/lib/mailer';
import { isValidEmail } from '@/lib/site';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';
import { newToken } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json().catch(() => ({}));
    if (!isValidEmail(email)) return NextResponse.json({ error: 'Email invalide', field: 'email' }, { status: 400 });
    const normalized = email.toLowerCase().trim();

    const limited = await checkRateLimits([
      [`login:ip:${clientIp(req)}`, 20, 10 * 60],
      [`login:email:${normalized}`, 5, 15 * 60],
    ]);
    if (limited) return limited;

    await dbConnect();
    const user = await UserModel.findOne({ email: normalized });

    // Note : la réponse 404 permet au formulaire unifié de basculer vers l'inscription.
    // C'est un choix d'UX assumé (l'existence d'un compte est déductible) ; le rate limit limite l'énumération.
    if (!user) {
      return NextResponse.json({ error: 'Aucun compte associé à cet email. Créez un compte ou connectez-vous via Google.', field: 'email' }, { status: 404 });
    }

    if (!user.emailVerified) {
      return NextResponse.json({ error: 'Email non vérifié. Vérifiez votre boîte mail ou renvoyez le lien de confirmation.', field: 'email', unverified: true }, { status: 403 });
    }

    const { token: loginToken, hash } = newToken();
    user.loginToken = hash; // seul le hash est stocké
    user.loginTokenExp = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await user.save();

    try {
      await sendMagicLinkEmail(user.email, user.name.split(' ')[0], loginToken);
    } catch (e) {
      console.error('Mail error:', e instanceof Error ? e.message : e);
      return NextResponse.json({ error: MAIL_FAILED_MESSAGE, field: 'email' }, { status: 503 });
    }

    return NextResponse.json({ ok: true, pending: true });
  } catch (err) {
    console.error('Login error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Une erreur est survenue' }, { status: 500 });
  }
}
