import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserModel from '@/lib/models/User';
import OrderModel from '@/lib/models/Order';
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { getCurrentUser } from '@/lib/session';
import { sendEmailChangeEmail, MAIL_FAILED_MESSAGE } from '@/lib/mailer';
import { isValidEmail } from '@/lib/site';
import { newToken } from '@/lib/tokens';
import { rateLimit, tooManyRequests } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

interface OrderLean {
  _id: { toString(): string };
  createdAt: Date;
  status: string;
  total: number;
  items: unknown[];
}

export async function GET() {
  try {
    const current = await getCurrentUser();
    if (!current) return NextResponse.json({ user: null });
    const { session, user } = current;

    const orders = await OrderModel.find({ userId: session.userId }).sort({ createdAt: -1 }).lean<OrderLean[]>();

    return NextResponse.json({
      user: {
        userId: session.userId,
        name: user.name,
        email: user.email,
        pendingEmail: user.pendingEmail ?? '',
        telephone: user.telephone ?? '',
        adresse: user.adresse ?? '',
        cp: user.cp ?? '',
        ville: user.ville ?? '',
        pays: user.pays ?? 'France',
      },
      orders: orders.map(o => ({
        _id: o._id.toString(),
        createdAt: o.createdAt,
        status: o.status,
        total: o.total,
        items: o.items,
      })),
    });
  } catch (err) {
    console.error('GET /api/auth/me error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);

export async function PUT(req: NextRequest) {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: 'Non connecté' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });

  try {
    await dbConnect();
    const user = await UserModel.findById(current.user._id);
    if (!user) return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 });

    // Champs de profil modifiables directement
    for (const key of ['telephone', 'adresse', 'cp', 'ville', 'pays'] as const) {
      const value = str(body[key]);
      if (value !== undefined) user.set(key, key === 'pays' ? value || 'France' : value);
    }
    const prenom = str(body.prenom, 100);
    const nom = str(body.nom, 100);
    if (prenom !== undefined || nom !== undefined) {
      const name = [prenom, nom].filter(Boolean).join(' ');
      if (name) user.name = name;
    }

    // Changement d'email : jamais appliqué directement, confirmation envoyée à la nouvelle adresse
    let emailPending = false;
    const newEmail = str(body.email, 254)?.toLowerCase();
    if (newEmail && newEmail !== user.email) {
      if (!isValidEmail(newEmail)) {
        return NextResponse.json({ error: 'Adresse email invalide' }, { status: 400 });
      }
      if (!(await rateLimit(`email-change:${user._id}`, 3, 60 * 60))) return tooManyRequests();

      if (await UserModel.exists({ email: newEmail })) {
        return NextResponse.json({ error: 'Cette adresse email est déjà utilisée par un autre compte' }, { status: 409 });
      }
      const { token, hash } = newToken();
      user.pendingEmail = newEmail;
      user.emailChangeToken = hash;
      user.emailChangeExp = new Date(Date.now() + 24 * 60 * 60 * 1000);
      try {
        await sendEmailChangeEmail(newEmail, user.name.split(' ')[0], token);
      } catch (e) {
        console.error('Mail error:', e);
        return NextResponse.json({ error: MAIL_FAILED_MESSAGE }, { status: 503 });
      }
      emailPending = true;
    }

    await user.save();
    return NextResponse.json({ ok: true, emailPending });
  } catch (err) {
    console.error('PUT /api/auth/me error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur lors de la sauvegarde' }, { status: 500 });
  }
}

/**
 * Droit à l'effacement (RGPD art. 17) : supprime le compte.
 * Les commandes sont conservées (obligation comptable de 10 ans, art. L123-22 du Code de commerce)
 * mais détachées du compte supprimé.
 */
export async function DELETE(req: NextRequest) {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: 'Non connecté' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (body?.confirm !== 'SUPPRIMER') {
    return NextResponse.json({ error: 'Confirmation requise' }, { status: 400 });
  }
  if (current.user.role === 'admin') {
    return NextResponse.json({ error: 'Un compte administrateur ne peut pas être supprimé depuis le site' }, { status: 403 });
  }

  try {
    await dbConnect();
    const userId = current.user._id.toString();
    await OrderModel.updateMany({ userId }, { $set: { userId: '' } });
    await UserModel.deleteOne({ _id: current.user._id });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
    return res;
  } catch (err) {
    console.error('DELETE /api/auth/me error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Erreur lors de la suppression' }, { status: 500 });
  }
}
