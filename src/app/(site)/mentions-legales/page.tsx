import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Mentions Légales - Lumière',
};

// Article 6 III de la loi n° 2004-575 du 21 juin 2004 (LCEN) et article L. 111-1 du Code de la consommation.
export default function MentionsLegales() {
  return (
    <LegalPage title="Mentions légales">
      <section>
        <h2>Éditeur du site</h2>
        <p>
          {LEGAL.tradeName}<br />
          Exploitant : {LEGAL.ownerName} — {LEGAL.legalForm}<br />
          Adresse : {LEGAL.address}<br />
          SIRET : {LEGAL.siret}<br />
          {LEGAL.registration}<br />
          {LEGAL.vatMention}<br />
          Email : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a><br />
          Téléphone : {LEGAL.phone}
        </p>
        <p>Directeur de la publication : {LEGAL.publicationDirector}</p>
      </section>

      <section>
        <h2>Hébergement</h2>
        <p>
          {LEGAL.host.name}<br />
          {LEGAL.host.address}<br />
          Téléphone : {LEGAL.host.phone}<br />
          <a href={LEGAL.host.website} target="_blank" rel="noopener noreferrer">{LEGAL.host.website}</a>
        </p>
      </section>

      <section>
        <h2>Propriété intellectuelle</h2>
        <p>L&apos;ensemble des contenus du site (textes, photographies, logos, charte graphique) est protégé par le droit d&apos;auteur et le droit des marques. Toute reproduction ou représentation, totale ou partielle, sans autorisation écrite préalable est interdite (articles L. 335-2 et suivants du Code de la propriété intellectuelle).</p>
      </section>

      <section>
        <h2>Données personnelles et cookies</h2>
        <p>Voir notre <Link href="/politique-de-confidentialite">politique de confidentialité et de gestion des cookies</Link>.</p>
      </section>

      <section>
        <h2>Médiation de la consommation</h2>
        <p>{LEGAL.mediator.name} — {LEGAL.mediator.address} — {LEGAL.mediator.website}. Voir l&apos;<Link href="/cgv">article 13 des CGV</Link>.</p>
      </section>
    </LegalPage>
  );
}
