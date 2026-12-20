import { redirect, notFound } from 'next/navigation';
import { verifySignedValue } from '@/lib/auth';
import { getCurrentUser } from '@/lib/session';
import { getOrderById } from '@/lib/order-store';
import PrintButton from './PrintButton';
import { LEGAL } from '@/lib/legal';

function eur(n: number) {
  return n.toFixed(2).replace('.', ',') + ' €';
}

function pad(n: number) {
  return String(n).padStart(7, '0');
}

export default async function FacturePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;

  // Lien signé envoyé dans l'email de facture : consultable sans connexion (commandes invité)
  const hasSignedLink = verifySignedValue('invoice', id, t);

  const current = hasSignedLink ? null : await getCurrentUser();
  if (!current && !hasSignedLink) redirect('/compte/connexion');

  const order = await getOrderById(id);
  if (!order) notFound();

  if (!hasSignedLink) {
    const { session, user } = current!;
    const isOwner = !!order.userId && order.userId === session.userId;
    // Commande passée en invité : visible par le compte vérifié qui possède le même email
    const isGuestOrderOfUser = !order.userId && !!user.emailVerified && order.customer.email.toLowerCase() === user.email.toLowerCase();
    const isAdmin = user.role === 'admin' && !!user.emailVerified;
    if (!isOwner && !isGuestOrderOfUser && !isAdmin) notFound();
  }

  const dateStr = new Date(order.createdAt).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
  const cpVille = [order.customer.cp, order.customer.ville].filter(Boolean).join(' ');

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; }
          .invoice { box-shadow: none !important; margin: 0 !important; max-width: 100% !important; }
        }
      `}</style>

      {/* Barre d'actions (cachée à l'impression) */}
      <div className="no-print bg-neutral-50 border-b border-neutral-200 py-4 px-6 flex items-center gap-4">
        <a href="/compte?tab=commandes" className="text-sm text-neutral-500 hover:text-neutral-900 transition-colors flex items-center gap-1.5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
          </svg>
          Mes commandes
        </a>
        <span className="text-neutral-200">|</span>
        <PrintButton />
      </div>

      {/* Facture */}
      <div className="invoice bg-white max-w-2xl mx-auto my-6 sm:my-10 px-5 sm:px-14 py-8 sm:py-12 shadow-sm font-sans text-neutral-900">

        {/* En-tête */}
        <div className="flex justify-between items-start mb-8">
          <div>
            {/* Identité du vendeur — mentions obligatoires (art. L441-9 C. com., art. 242 nonies A ann. II CGI) */}
            <p className="text-2xl font-bold text-neutral-900 mb-1">{LEGAL.tradeName}</p>
            <p className="text-xs text-neutral-500">{LEGAL.ownerName} — EI</p>
            <p className="text-xs text-neutral-400">{LEGAL.address}</p>
            <p className="text-xs text-neutral-400">SIRET : {LEGAL.siret}</p>
            <p className="text-xs text-neutral-400">{LEGAL.email}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-neutral-900 mb-1">FACTURE</p>
            <p className="text-xs text-neutral-500">N° {pad(order.orderNumber)}</p>
            <p className="text-xs text-neutral-500">Date de facture et de vente : {dateStr}</p>
          </div>
        </div>

        <hr className="border-neutral-200 mb-8" />

        {/* Adresse client */}
        <div className="mb-8">
          <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-2">Facturé à</p>
          <p className="font-semibold text-base mb-1">{order.customer.prenom} {order.customer.nom}</p>
          {order.customer.adresse && <p className="text-sm text-neutral-500">{order.customer.adresse}</p>}
          {cpVille && <p className="text-sm text-neutral-500">{cpVille}</p>}
          {order.customer.pays && <p className="text-sm text-neutral-500">{order.customer.pays}</p>}
          <p className="text-sm text-neutral-500">{order.customer.email}</p>
        </div>

        {/* Tableau articles */}
        <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-50 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
              <th className="text-left py-3 px-3">Désignation</th>
              <th className="text-right py-3 px-3 w-16">Qté</th>
              <th className="text-right py-3 px-3 w-24">P.U.</th>
              <th className="text-right py-3 px-3 w-24">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {order.items.map((item, i) => (
              <tr key={i}>
                <td className="py-3 px-3 text-neutral-800">{item.name}</td>
                <td className="py-3 px-3 text-right text-neutral-500">{item.qty}</td>
                <td className="py-3 px-3 text-right text-neutral-500">{eur(item.price)}</td>
                <td className="py-3 px-3 text-right font-medium text-neutral-800">{eur(item.price * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        {/* Totaux */}
        <div className="flex justify-end mb-6">
          <div className="w-56 space-y-2 text-sm">
            <div className="flex justify-between text-neutral-500">
              <span>Sous-total</span>
              <span>{eur(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-neutral-500">
                <span>Réduction</span>
                <span>−{eur(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-500">
              <span>Livraison</span>
              <span>{order.shipping === 0 ? 'Offerte' : eur(order.shipping)}</span>
            </div>
            <div className="border-t border-neutral-200 pt-2 flex justify-between font-bold text-base text-neutral-900">
              <span>Total TTC</span>
              <span>{eur(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Code promo */}
        {order.promoCode && (
          <p className="text-xs text-neutral-400 mb-6">Code promo appliqué : {order.promoCode}</p>
        )}

        {/* Pied de page */}
        <hr className="border-neutral-100 mt-10 mb-4" />
        <p className="text-center text-[10px] text-neutral-400">
          {LEGAL.tradeName} — {LEGAL.vatMention} — Paiement reçu par carte bancaire le {dateStr} — Merci pour votre commande !
        </p>
      </div>
    </>
  );
}
