import nodemailer from 'nodemailer';
import { baseUrl, CONTACT_EMAIL, escapeHtml as e } from './site';
import { signValue } from './auth';
import { LEGAL } from './legal';

const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: SMTP_PORT,
  secure: SMTP_PORT === 465, // 465 = TLS implicite ; 587 = STARTTLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
});

/** Vrai si les identifiants SMTP sont définis (sinon aucun email ne peut partir). */
export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Message affiché au client quand un email n'a pas pu partir. */
export const MAIL_FAILED_MESSAGE =
  "L'email n'a pas pu être envoyé. Réessayez dans quelques minutes ou contactez-nous.";

type MailOptions = Parameters<typeof transporter.sendMail>[0];

// Point d'envoi unique : échoue tout de suite si le SMTP n'est pas configuré
// (l'appelant doit alors prévenir l'utilisateur au lieu d'annoncer un envoi).
async function sendMail(options: MailOptions) {
  if (!mailConfigured()) throw new Error('SMTP non configuré (SMTP_USER / SMTP_PASS)');
  return transporter.sendMail(options);
}

/** Teste la connexion et l'authentification SMTP sans envoyer d'email (page Admin > Configuration). */
export async function verifySmtp(): Promise<boolean> {
  if (!mailConfigured()) return false;
  return transporter.verify();
}

const FROM = () => `"Lumière" <${process.env.SMTP_USER}>`;

const baseStyle = `font-family: Georgia, serif; max-width: 520px; margin: 0 auto; padding: 40px 24px; color: #171717;`;
const btnStyle = `display: inline-block; background: #171717; color: #fff; text-decoration: none; padding: 14px 32px; font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase;`;
const footerStyle = `font-size: 12px; color: #999; margin-top: 32px; line-height: 1.6;`;

// Toutes les données saisies par les utilisateurs (nom, adresse, nom de produit…) sont échappées avec e().
// `intro` est du texte fixe : seules ses parties dynamiques doivent être échappées par l'appelant.
function header(name: string, intro: string) {
  return `
    <div style="${baseStyle}">
      <h1 style="font-size: 28px; font-weight: normal; margin-bottom: 8px;">Lumière</h1>
      <div style="width: 40px; height: 1px; background: #ccc; margin-bottom: 32px;"></div>
      <p style="font-size: 15px; line-height: 1.6; margin-bottom: 8px;">Bonjour ${e(name)},</p>
      <p style="font-size: 15px; line-height: 1.6; margin-bottom: 32px; color: #555;">${intro}</p>
  `;
}

/** Lien vers la facture en ligne, signé pour être consultable sans connexion (commandes invité). */
export function invoiceUrl(orderId: string): string {
  return `${baseUrl()}/facture/${orderId}?t=${signValue('invoice', orderId)}`;
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const link = `${baseUrl()}/api/auth/verify?token=${encodeURIComponent(token)}`;
  await sendMail({
    from: FROM(),
    to,
    subject: 'Confirmez votre adresse email — Lumière',
    html: `
      ${header(name, 'Merci de vous être inscrit. Cliquez sur le bouton ci-dessous pour confirmer votre adresse email et activer votre compte.')}
      <a href="${link}" style="${btnStyle}">Confirmer mon email</a>
      <p style="${footerStyle}">Ce lien est valable 24 heures. Si vous n'avez pas créé de compte, ignorez cet email.</p>
    </div>`,
  });
}

export async function sendEmailChangeEmail(to: string, name: string, token: string) {
  const link = `${baseUrl()}/api/auth/confirm-email?token=${encodeURIComponent(token)}`;
  await sendMail({
    from: FROM(),
    to,
    subject: 'Confirmez votre nouvelle adresse email — Lumière',
    html: `
      ${header(name, 'Vous avez demandé à utiliser cette adresse pour votre compte Lumière. Cliquez sur le bouton ci-dessous pour confirmer le changement.')}
      <a href="${link}" style="${btnStyle}">Confirmer cette adresse</a>
      <p style="${footerStyle}">Ce lien expire dans 24 heures. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email : votre adresse actuelle reste inchangée.</p>
    </div>`,
  });
}

export async function sendInvoiceEmail(to: string, order: {
  orderNumber: number;
  createdAt: string;
  customer: { prenom: string; nom: string; adresse: string; cp: string; ville: string; pays: string };
  items: { name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode: string;
  _id: string;
}) {
  const num = String(order.orderNumber).padStart(7, '0');
  const date = new Date(order.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const eur = (n: number) => n.toFixed(2).replace('.', ',') + ' €';
  const name = `${order.customer.prenom} ${order.customer.nom}`;
  const c = order.customer;

  const rows = order.items.map(i => `
    <tr>
      <td style="padding: 10px 8px; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: #333;">${e(i.name)}</td>
      <td style="padding: 10px 8px; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: #777; text-align: center;">${Number(i.qty)}</td>
      <td style="padding: 10px 8px; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: #777; text-align: right;">${eur(i.price)}</td>
      <td style="padding: 10px 8px; border-bottom: 1px solid #f0f0f0; font-size: 13px; font-weight: 600; text-align: right;">${eur(i.price * i.qty)}</td>
    </tr>`).join('');

  const totals = `
    <tr><td colspan="3" style="text-align:right;padding:6px 8px;font-size:12px;color:#777;">Sous-total</td><td style="text-align:right;padding:6px 8px;font-size:12px;color:#777;">${eur(order.subtotal)}</td></tr>
    ${order.discount > 0 ? `<tr><td colspan="3" style="text-align:right;padding:6px 8px;font-size:12px;color:#777;">Réduction${order.promoCode ? ` (${e(order.promoCode)})` : ''}</td><td style="text-align:right;padding:6px 8px;font-size:12px;color:#777;">−${eur(order.discount)}</td></tr>` : ''}
    <tr><td colspan="3" style="text-align:right;padding:6px 8px;font-size:12px;color:#777;">Livraison</td><td style="text-align:right;padding:6px 8px;font-size:12px;color:#777;">${order.shipping === 0 ? 'Offerte' : eur(order.shipping)}</td></tr>
    <tr><td colspan="3" style="text-align:right;padding:10px 8px 4px;font-size:14px;font-weight:700;border-top:1px solid #e0e0e0;">Total TTC</td><td style="text-align:right;padding:10px 8px 4px;font-size:14px;font-weight:700;border-top:1px solid #e0e0e0;">${eur(order.total)}</td></tr>`;

  await sendMail({
    from: FROM(),
    to,
    subject: `Votre facture Lumière — Commande #${num}`,
    html: `
      ${header(name, `Merci pour votre commande du ${e(date)}. Vous trouverez ci-dessous le récapitulatif de votre commande.`)}

      <div style="background:#f9f9f9;padding:16px;margin-bottom:24px;font-size:12px;color:#777;line-height:1.8;">
        <strong style="color:#333;">Facture N° ${num}</strong> &nbsp;·&nbsp; ${e(date)}<br/>
        ${e(c.adresse)}, ${e(c.cp)} ${e(c.ville)}, ${e(c.pays)}
      </div>

      <table style="width:100%;border-collapse:collapse;margin-bottom:8px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="text-align:left;padding:10px 8px;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:.05em;">Article</th>
            <th style="text-align:center;padding:10px 8px;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:.05em;">Qté</th>
            <th style="text-align:right;padding:10px 8px;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:.05em;">P.U.</th>
            <th style="text-align:right;padding:10px 8px;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:.05em;">Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>${totals}</tfoot>
      </table>

      <div style="margin-top:32px;">
        <a href="${invoiceUrl(order._id)}" style="${btnStyle}" target="_blank">Voir la facture en ligne</a>
      </div>

      <div style="margin-top:32px;padding:16px;border:1px solid #e5e5e5;font-size:12px;color:#555;line-height:1.7;">
        <strong style="color:#333;">Droit de rétractation</strong><br/>
        Vous disposez de ${LEGAL.withdrawalDays} jours à compter de la réception de votre commande pour vous rétracter, sans avoir à vous justifier.
        Il vous suffit de nous l'indiquer par email à ${CONTACT_EMAIL} ou via le
        <a href="${baseUrl()}/retractation" style="color:#333;">formulaire de rétractation</a>.
        Les frais de retour sont à votre charge ; nous vous remboursons sous ${LEGAL.refundDelay}.<br/><br/>
        <strong style="color:#333;">Garanties</strong><br/>
        Vous bénéficiez de la garantie légale de conformité (2 ans) et de la garantie des vices cachés.
        Retrouvez nos <a href="${baseUrl()}/cgv" style="color:#333;">conditions générales de vente</a>, applicables à cette commande.
      </div>

      <p style="${footerStyle}">
        ${e(LEGAL.tradeName)} — ${e(LEGAL.ownerName)}, EI — ${e(LEGAL.address)} — SIRET ${e(LEGAL.siret)}<br/>
        ${e(LEGAL.vatMention)}<br/>Pour toute question : ${CONTACT_EMAIL}
      </p>
    </div>`,
  });
}

export async function sendMagicLinkEmail(to: string, name: string, token: string) {
  const link = `${baseUrl()}/api/auth/magic?token=${encodeURIComponent(token)}`;
  await sendMail({
    from: FROM(),
    to,
    subject: 'Votre lien de connexion — Lumière',
    html: `
      ${header(name, 'Cliquez sur le bouton ci-dessous pour vous connecter à votre compte. Ce lien est à usage unique.')}
      <a href="${link}" style="${btnStyle}">Me connecter</a>
      <p style="${footerStyle}">Ce lien expire dans 15 minutes. Si vous n'avez pas demandé cette connexion, ignorez cet email.</p>
    </div>`,
  });
}

/**
 * Message du formulaire de contact, envoyé à la boîte de la boutique (CONTACT_INBOX, sinon SMTP_USER).
 * « Répondre » dans la messagerie répond directement au client (replyTo).
 */
export async function sendContactMessage(msg: { name: string; email: string; message: string }) {
  const inbox = process.env.CONTACT_INBOX || process.env.SMTP_USER;
  if (!inbox) throw new Error('Aucune boîte de réception (CONTACT_INBOX / SMTP_USER)');
  await sendMail({
    from: FROM(),
    to: inbox,
    replyTo: { name: msg.name, address: msg.email },
    subject: `Message de ${msg.name.replace(/[\r\n]+/g, ' ').slice(0, 80)} — formulaire de contact`,
    text: `De : ${msg.name} <${msg.email}>\n\n${msg.message}`,
    html: `
      <div style="${baseStyle}">
        <h1 style="font-size: 22px; font-weight: normal; margin-bottom: 24px;">Nouveau message — formulaire de contact</h1>
        <p style="font-size: 14px; color: #555; margin-bottom: 4px;"><strong>Nom :</strong> ${e(msg.name)}</p>
        <p style="font-size: 14px; color: #555; margin-bottom: 24px;"><strong>Email :</strong> ${e(msg.email)}</p>
        <div style="font-size: 15px; line-height: 1.7; white-space: pre-wrap; border-left: 2px solid #ddd; padding-left: 16px;">${e(msg.message)}</div>
        <p style="${footerStyle}">Répondez directement à cet email pour écrire au client.</p>
      </div>`,
  });
}
