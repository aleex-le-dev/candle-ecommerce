import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import { sendVerificationEmail, MAIL_FAILED_MESSAGE } from '@/lib/mailer';
import { isValidEmail } from '@/lib/site';
import { checkRateLimits, clientIp } from '@/lib/rate-limit';
import { newToken } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json().catch(() => ({}));
    if (!isValidEmail(email)) return NextResponse.json({ error: 'Email requis' }, { status: 400 });
    const normalized = email.toLowerCase().trim();

    const limited = await checkRateLimits([
      [`resend:ip:${clientIp(req)}`, 10, 60 * 60],
      [`resend:email:${normalized}`, 3, 60 * 60],
    ]);
    if (limited) return limited;

    await dbConnect();
    const user = await UserModel.findOne({ email: normalized });

    // Toujours répondre OK pour ne pas révéler si l'email existe
    if (!user || user.emailVerified) {
      return NextResponse.json({ ok: true });
    }

    const { token: verifyToken, hash } = newToken();
    user.verifyToken = hash;
    user.verifyTokenExp = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    try {
      await sendVerificationEmail(user.email, user.name.split(' ')[0], verifyToken);
    } catch (e) {
      console.error('Mail error:', e instanceof Error ? e.message : e);
      return NextResponse.json({ error: MAIL_FAILED_MESSAGE }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Resend error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur lors de l\'envoi' }, { status: 500 });
  }
}
