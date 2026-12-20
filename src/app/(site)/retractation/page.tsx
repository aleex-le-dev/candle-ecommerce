import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Formulaire de rétractation - Lumière',
};

// Modèle de formulaire de rétractation — annexe à l'article R. 221-1 du Code de la consommation.
export default function Retractation() {
  return (
    <LegalPage title="Formulaire de rétractation">
      <p>
        Vous disposez de {LEGAL.withdrawalDays} jours à compter de la réception de votre commande pour vous rétracter
        (voir l&apos;<Link href="/cgv">article 8 des CGV</Link>). Vous pouvez utiliser le formulaire ci-dessous, ou nous
        adresser par email à <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> toute déclaration dénuée d&apos;ambiguïté
        exprimant votre volonté de vous rétracter. L&apos;utilisation de ce formulaire n&apos;est pas obligatoire.
      </p>

      <div className="border border-neutral-300 bg-white p-6 space-y-4 text-neutral-800">
        <p className="font-medium text-center">Formulaire de rétractation</p>
        <p className="italic text-neutral-500">
          (Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)
        </p>
        <p>
          À l&apos;attention de {LEGAL.tradeName} — {LEGAL.ownerName}, {LEGAL.address}, {LEGAL.email} :
        </p>
        <p>
          Je/nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente
          du bien (*)/pour la prestation de services (*) ci-dessous :
        </p>
        <p>…………………………………………………………………………………………</p>
        <p>Commandé le (*)/reçu le (*) : ……………………………… N° de commande : ………………</p>
        <p>Nom du (des) consommateur(s) : ………………………………………………………</p>
        <p>Adresse du (des) consommateur(s) : ……………………………………………………</p>
        <p>Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :</p>
        <p>Date : ………………………</p>
        <p className="text-xs text-neutral-500">(*) Rayez la mention inutile.</p>
      </div>
    </LegalPage>
  );
}
