import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: "Conditions Générales d'Utilisation - Lumière",
};

export default function CGU() {
  return (
    <LegalPage title="Conditions générales d'utilisation">
      <section>
        <h2>Article 1 — Objet</h2>
        <p>Les présentes conditions générales d&apos;utilisation (CGU) définissent les modalités d&apos;accès et d&apos;utilisation du site Lumière, édité par {LEGAL.tradeName} (voir les <Link href="/mentions-legales">mentions légales</Link>). Les achats sont régis par les <Link href="/cgv">conditions générales de vente</Link>.</p>
      </section>

      <section>
        <h2>Article 2 — Accès au site</h2>
        <p>Le site est accessible gratuitement à tout utilisateur disposant d&apos;un accès à Internet, dont les frais restent à sa charge. Le site peut être temporairement inaccessible pour maintenance ou en cas de difficulté technique.</p>
      </section>

      <section>
        <h2>Article 3 — Compte client</h2>
        <p>La création d&apos;un compte est facultative pour commander. Le site fonctionne sans mot de passe : la connexion s&apos;effectue par un lien à usage unique envoyé par email (valable 15 minutes) ou via un compte Google, et l&apos;adresse email doit être confirmée. L&apos;utilisateur est responsable de la sécurité de l&apos;accès à sa messagerie. Il peut à tout moment télécharger ses données ou supprimer son compte depuis son <Link href="/compte">espace client</Link>.</p>
      </section>

      <section>
        <h2>Article 4 — Assistant de discussion (IA)</h2>
        <p>Le site propose un assistant de discussion reposant sur un système d&apos;intelligence artificielle. Ses réponses sont générées automatiquement, à titre informatif, et peuvent être inexactes : seules les informations des fiches produits, des CGV et du service client font foi. L&apos;utilisateur s&apos;engage à ne pas y communiquer de données personnelles ou sensibles et à ne pas en faire un usage abusif (envoi massif de messages, tentative de détournement).</p>
      </section>

      <section>
        <h2>Article 5 — Comportement de l&apos;utilisateur</h2>
        <p>L&apos;utilisateur s&apos;interdit toute action de nature à perturber le fonctionnement du site, à accéder sans autorisation à des données ou à des espaces réservés, ou à contourner ses mesures de sécurité. Le nombre de requêtes peut être limité automatiquement pour protéger le service.</p>
      </section>

      <section>
        <h2>Article 6 — Propriété intellectuelle</h2>
        <p>L&apos;ensemble des éléments du site (textes, photographies, logos, charte graphique) est protégé par le droit de la propriété intellectuelle. Toute reproduction, même partielle, est interdite sans autorisation écrite préalable.</p>
      </section>

      <section>
        <h2>Article 7 — Données personnelles et cookies</h2>
        <p>Les données personnelles sont traitées conformément à notre <Link href="/politique-de-confidentialite">politique de confidentialité</Link>. Le site n&apos;utilise que des cookies strictement nécessaires à son fonctionnement (connexion, panier) ; aucun cookie publicitaire ni de mesure d&apos;audience n&apos;est déposé.</p>
      </section>

      <section>
        <h2>Article 8 — Responsabilité</h2>
        <p>L&apos;éditeur met en œuvre les moyens raisonnables pour assurer l&apos;exactitude des informations et la sécurité du site, sans pouvoir garantir l&apos;absence totale d&apos;interruption ou d&apos;erreur. Il n&apos;est pas responsable du contenu des sites tiers vers lesquels des liens peuvent renvoyer. Rien dans les présentes ne limite les droits que le consommateur tient de la loi.</p>
      </section>

      <section>
        <h2>Article 9 — Modification des CGU</h2>
        <p>Les CGU peuvent être modifiées ; la version applicable est celle en ligne lors de l&apos;utilisation du site. Les commandes restent régies par les CGV acceptées au moment de la commande.</p>
      </section>

      <section>
        <h2>Article 10 — Droit applicable</h2>
        <p>Les présentes CGU sont soumises au droit français. En cas de litige, le consommateur peut recourir à la médiation (voir l&apos;<Link href="/cgv">article 13 des CGV</Link>) et saisir la juridiction de son domicile ou toute autre juridiction compétente en application de la loi.</p>
      </section>
    </LegalPage>
  );
}
