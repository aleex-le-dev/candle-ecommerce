import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';
import GarantiesLegales from '@/components/legal/GarantiesLegales';
import { LEGAL, eur } from '@/lib/legal';

export const metadata = {
  title: 'Conditions Générales de Vente - Lumière',
};

export default function CGV() {
  const s = LEGAL.shipping;
  return (
    <LegalPage title="Conditions Générales de Vente">
      <section>
        <h2>Article 1 — Vendeur</h2>
        <p>
          Les présentes conditions générales de vente (CGV) régissent les ventes conclues sur le site Lumière entre :<br />
          <strong>{LEGAL.tradeName}</strong>, exploité par {LEGAL.ownerName}, {LEGAL.legalForm}<br />
          Adresse : {LEGAL.address}<br />
          SIRET : {LEGAL.siret} — {LEGAL.registration}<br />
          Email : {LEGAL.email} — Téléphone : {LEGAL.phone}<br />
          ci-après « le Vendeur », et toute personne physique agissant à des fins non professionnelles, ci-après « le Client ».
        </p>
      </section>

      <section>
        <h2>Article 2 — Champ d&apos;application</h2>
        <p>Les présentes CGV s&apos;appliquent à toute commande passée sur le site. Elles sont accessibles à tout moment depuis chaque page du site et doivent être acceptées par le Client avant la validation de sa commande. Les CGV applicables sont celles en vigueur à la date de la commande. Le Client peut les enregistrer et les imprimer.</p>
      </section>

      <section>
        <h2>Article 3 — Produits</h2>
        <p>Les produits proposés sont des bougies artisanales. Leurs caractéristiques essentielles (composition, contenance, parfum, durée de combustion le cas échéant) sont présentées sur chaque fiche produit, conformément à l&apos;article L. 111-1 du Code de la consommation. Les photographies sont aussi fidèles que possible ; s&apos;agissant de pièces artisanales, de légères variations de teinte ou d&apos;aspect peuvent exister sans constituer un défaut de conformité.</p>
        <p>Les consignes de sécurité d&apos;utilisation figurent sur chaque fiche produit et sur l&apos;étiquette du produit. Le Client s&apos;engage à les respecter.</p>
        <p>Les offres sont valables dans la limite des stocks disponibles. Le stock est vérifié au moment de la validation de la commande.</p>
      </section>

      <section>
        <h2>Article 4 — Prix</h2>
        <p>Les prix sont indiqués en euros, toutes taxes comprises. {LEGAL.vatMention}.</p>
        <p>
          Les frais de livraison s&apos;ajoutent au prix des produits : <strong>{eur(s.fee)}</strong> par commande, offerts à partir de{' '}
          <strong>{eur(s.freeThreshold)}</strong> d&apos;achat. Leur montant est indiqué avant la validation de la commande, dans le récapitulatif.
        </p>
        <p>Les codes promotionnels sont soumis aux conditions indiquées lors de leur diffusion (montant minimum de commande, date de validité). Ils ne sont ni cumulables ni échangeables contre de l&apos;argent.</p>
      </section>

      <section>
        <h2>Article 5 — Commande</h2>
        <p>Le Client passe commande en suivant les étapes suivantes :</p>
        <ul>
          <li>sélection des produits et ajout au panier ;</li>
          <li>saisie des coordonnées de facturation et de livraison ;</li>
          <li>vérification du récapitulatif (produits, quantités, prix, frais de livraison, total) et correction éventuelle ;</li>
          <li>acceptation des présentes CGV ;</li>
          <li>validation par le bouton « Commander avec obligation de paiement », puis paiement sur la page sécurisée de notre prestataire de paiement.</li>
        </ul>
        <p>Le contrat est conclu à la confirmation du paiement. Une confirmation de commande et la facture sont alors envoyées par email au Client ; elles reprennent les informations relatives au droit de rétractation et un lien vers les présentes CGV.</p>
        <p>Le Vendeur peut refuser une commande pour un motif légitime, notamment en cas de litige existant avec le Client, de suspicion de fraude ou d&apos;indisponibilité du produit ; le Client en est alors informé et intégralement remboursé.</p>
      </section>

      <section>
        <h2>Article 6 — Paiement</h2>
        <p>Le paiement s&apos;effectue au moment de la commande, par carte bancaire ou par PayPal, via la plateforme sécurisée de notre prestataire Stripe (certifiée PCI-DSS). Les données bancaires sont saisies sur les serveurs de Stripe (ou, pour PayPal, sur ceux de PayPal) et ne sont jamais transmises ni conservées par le Vendeur.</p>
      </section>

      <section>
        <h2>Article 7 — Livraison</h2>
        <p>Les produits sont livrés à l&apos;adresse indiquée par le Client, dans les zones suivantes, avec les délais indicatifs ci-dessous à compter de la confirmation de la commande :</p>
        <table>
          <thead><tr><th>Destination</th><th>Délai indicatif</th></tr></thead>
          <tbody>
            {s.zones.map(z => (
              <tr key={z.country}><td>{z.country}</td><td>{z.delay}</td></tr>
            ))}
          </tbody>
        </table>
        <p>En tout état de cause, le Vendeur s&apos;engage à livrer dans un délai maximal de {s.maxDelayDays} jours suivant la conclusion du contrat (article L. 216-1 du Code de la consommation). À défaut, le Client peut, après avoir enjoint le Vendeur d&apos;effectuer la livraison dans un délai supplémentaire raisonnable, résoudre le contrat par écrit et obtenir le remboursement intégral des sommes versées dans les quatorze jours (articles L. 216-6 et L. 216-7).</p>
        <p>Le risque de perte ou d&apos;endommagement des produits est transféré au Client au moment où il en prend physiquement possession (article L. 216-4). En cas de colis endommagé, le Client est invité à émettre des réserves auprès du transporteur et à en informer le Vendeur.</p>
        <p>Pour les livraisons hors Union européenne (Suisse, Canada), d&apos;éventuels droits de douane et taxes d&apos;importation peuvent être perçus par les autorités du pays de destination ; ils sont à la charge du Client.</p>
      </section>

      <section>
        <h2>Article 8 — Droit de rétractation</h2>
        <p>Conformément aux articles L. 221-18 et suivants du Code de la consommation, le Client dispose d&apos;un délai de <strong>{LEGAL.withdrawalDays} jours</strong> à compter de la réception des produits pour exercer son droit de rétractation, sans avoir à motiver sa décision ni à supporter d&apos;autres coûts que ceux prévus ci-dessous. En cas de commande de plusieurs produits livrés séparément, le délai court à compter de la réception du dernier produit.</p>
        <h3>Exercice du droit</h3>
        <p>Le Client informe le Vendeur de sa décision avant l&apos;expiration du délai, soit au moyen du <Link href="/retractation">formulaire type de rétractation</Link>, soit par toute autre déclaration dénuée d&apos;ambiguïté adressée par email à {LEGAL.email} ou par courrier à l&apos;adresse du Vendeur. Un accusé de réception lui est adressé par email.</p>
        <h3>Retour des produits</h3>
        <p>Le Client renvoie les produits au plus tard {LEGAL.withdrawalDays} jours après avoir communiqué sa décision, à l&apos;adresse du Vendeur. <strong>Les frais directs de renvoi sont à la charge du Client.</strong> La responsabilité du Client peut être engagée en cas de dépréciation des produits résultant de manipulations autres que celles nécessaires pour établir leur nature, leurs caractéristiques et leur bon fonctionnement (par exemple une bougie allumée).</p>
        <h3>Remboursement</h3>
        <p>Le Vendeur rembourse la totalité des sommes versées, y compris les frais de livraison initiaux (sur la base du mode de livraison standard), au plus tard dans les {LEGAL.refundDelay} suivant la date à laquelle il est informé de la décision du Client. Il peut différer le remboursement jusqu&apos;à récupération des produits ou jusqu&apos;à ce que le Client ait fourni une preuve de leur expédition. Le remboursement est effectué avec le même moyen de paiement que celui utilisé pour la commande.</p>
      </section>

      <section>
        <h2>Article 9 — Garanties légales</h2>
        <p>Le Vendeur est tenu de la garantie légale de conformité (articles L. 217-1 et suivants du Code de la consommation) et de la garantie des vices cachés (articles 1641 et suivants du Code civil). Pour les mettre en œuvre, le Client contacte le Vendeur à {LEGAL.email} en précisant son numéro de commande et la nature du défaut.</p>
        <GarantiesLegales />
      </section>

      <section>
        <h2>Article 10 — Responsabilité</h2>
        <p>Le Vendeur ne saurait être tenu responsable des dommages résultant d&apos;une utilisation des produits non conforme aux consignes de sécurité. Cette clause ne limite en rien les droits du Client au titre des garanties légales ni la responsabilité du fait des produits défectueux (articles 1245 et suivants du Code civil).</p>
      </section>

      <section>
        <h2>Article 11 — Données personnelles</h2>
        <p>Les données collectées lors de la commande sont traitées conformément à notre <Link href="/politique-de-confidentialite">politique de confidentialité</Link>.</p>
      </section>

      <section>
        <h2>Article 12 — Service client et réclamations</h2>
        <p>Pour toute question ou réclamation : {LEGAL.email} — {LEGAL.phone} — {LEGAL.address}.</p>
      </section>

      <section>
        <h2>Article 13 — Médiation de la consommation</h2>
        <p>Conformément aux articles L. 611-1 et suivants du Code de la consommation, en cas de litige non résolu après réclamation écrite auprès du Vendeur, le Client peut recourir gratuitement au médiateur de la consommation suivant, dans un délai d&apos;un an à compter de sa réclamation :</p>
        <p><strong>{LEGAL.mediator.name}</strong><br />{LEGAL.mediator.address}<br />{LEGAL.mediator.website}</p>
      </section>

      <section>
        <h2>Article 14 — Droit applicable et litiges</h2>
        <p>Les présentes CGV sont soumises au droit français. À défaut de résolution amiable ou par la médiation, le litige peut être porté devant la juridiction compétente ; le Client consommateur peut saisir, à son choix, la juridiction du lieu où il demeurait au moment de la conclusion du contrat ou de la survenance du fait dommageable (article R. 631-3 du Code de la consommation). Ces dispositions ne privent pas le Client résidant dans un autre État de la protection que lui assurent les dispositions impératives de la loi de son pays de résidence.</p>
      </section>
    </LegalPage>
  );
}
