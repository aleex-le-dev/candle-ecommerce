import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Politique de Confidentialité - Lumière',
};

// Information des personnes — articles 13 et 14 du RGPD, article 82 de la loi Informatique et Libertés (cookies).
// Doit rester alignée avec le code : durées de conservation (index TTL), cookies posés, sous-traitants.
export default function PolitiqueConfidentialite() {
  return (
    <LegalPage title="Politique de confidentialité et cookies">
      <section>
        <h2>1. Responsable du traitement</h2>
        <p>
          {LEGAL.tradeName} — {LEGAL.ownerName}, {LEGAL.legalForm}, {LEGAL.address}.<br />
          Contact pour toute question relative à vos données : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </section>

      <section>
        <h2>2. Données traitées, finalités et bases légales</h2>
        <table>
          <thead>
            <tr><th>Finalité</th><th>Données</th><th>Base légale</th><th>Durée de conservation</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Gestion de votre compte client</td>
              <td>Nom, prénom, email, téléphone, adresse ; identifiant Google si vous utilisez la connexion Google</td>
              <td>Exécution du contrat (art. 6.1.b RGPD)</td>
              <td>Jusqu&apos;à la suppression du compte, et au plus 3 ans après votre dernière connexion. Comptes non confirmés : supprimés après 7 jours.</td>
            </tr>
            <tr>
              <td>Traitement des commandes, livraison, facturation, service après-vente</td>
              <td>Identité, coordonnées, adresse de livraison, contenu et montant de la commande</td>
              <td>Exécution du contrat ; obligations légales comptables et fiscales (art. 6.1.c)</td>
              <td>10 ans à compter de la clôture de l&apos;exercice (art. L. 123-22 du Code de commerce)</td>
            </tr>
            <tr>
              <td>Paiement</td>
              <td>Données de carte bancaire ou de compte PayPal, traitées exclusivement par Stripe et, pour PayPal, par PayPal — jamais transmises ni conservées par nous</td>
              <td>Exécution du contrat</td>
              <td>Selon la politique de Stripe ; nous conservons seulement l&apos;identifiant de la transaction</td>
            </tr>
            <tr>
              <td>Connexion sécurisée (liens de connexion par email, sessions)</td>
              <td>Email, jeton de connexion (stocké sous forme chiffrée irréversible), cookie de session</td>
              <td>Exécution du contrat ; intérêt légitime à sécuriser les comptes (art. 6.1.f)</td>
              <td>Lien de connexion : 15 min ; lien de confirmation : 24 h ; session : 30 jours</td>
            </tr>
            <tr>
              <td>Prévention des abus et de la fraude (limitation du nombre de tentatives)</td>
              <td>Adresse IP, email saisi</td>
              <td>Intérêt légitime à protéger le site</td>
              <td>1 heure au maximum</td>
            </tr>
            <tr>
              <td>Formulaire de contact</td>
              <td>Nom, email, contenu du message</td>
              <td>Intérêt légitime à répondre à vos demandes (art. 6.1.f)</td>
              <td>Le temps de traiter votre demande, puis 3 ans au maximum après le dernier échange</td>
            </tr>
            <tr>
              <td>Assistant de discussion (chatbot)</td>
              <td>Les messages que vous saisissez dans la conversation</td>
              <td>Intérêt légitime à répondre à vos questions ; l&apos;utilisation de l&apos;assistant est facultative</td>
              <td>Non conservés par nous ; transmis à notre prestataire d&apos;IA uniquement pour générer la réponse</td>
            </tr>
          </tbody>
        </table>
        <p>Nous n&apos;effectuons ni prospection commerciale, ni profilage, ni prise de décision automatisée. Vos données ne sont jamais vendues.</p>
      </section>

      <section>
        <h2>3. Destinataires et sous-traitants</h2>
        <p>Vos données sont accessibles uniquement à l&apos;exploitant du site et, dans la limite de leurs missions, aux prestataires suivants :</p>
        <ul>
          <li><strong>{LEGAL.host.name}</strong> ({LEGAL.host.country}) — hébergement du site</li>
          <li><strong>MongoDB Inc.</strong> (MongoDB Atlas) — hébergement de la base de données, région : {LEGAL.databaseRegion}</li>
          <li><strong>Stripe Payments Europe Ltd.</strong> (Irlande) — paiement en ligne</li>
          <li><strong>PayPal (Europe) S.à r.l. et Cie, S.C.A.</strong> (Luxembourg) — paiement, si vous choisissez PayPal</li>
          <li><strong>Google</strong> — envoi des emails transactionnels (Gmail) et, si vous la choisissez, connexion avec un compte Google</li>
          <li><strong>Groq Inc.</strong> (États-Unis) — génération des réponses de l&apos;assistant de discussion</li>
          <li>Le transporteur chargé de la livraison (nom, adresse, téléphone)</li>
        </ul>
        <p>Certains de ces prestataires sont situés aux États-Unis. Ces transferts sont encadrés par le cadre de protection des données UE–États-Unis (Data Privacy Framework) pour les entreprises certifiées, ou à défaut par les clauses contractuelles types adoptées par la Commission européenne (art. 46 RGPD).</p>
      </section>

      <section>
        <h2>4. Assistant de discussion (intelligence artificielle)</h2>
        <p>L&apos;assistant de discussion est un système d&apos;intelligence artificielle : ses réponses sont générées automatiquement et peuvent comporter des erreurs. Les informations qui font foi sont celles des fiches produits et des présentes conditions. <strong>Ne communiquez pas de données personnelles ou sensibles dans la conversation.</strong> L&apos;historique de la conversation n&apos;est conservé que dans votre navigateur, le temps de la page.</p>
      </section>

      <section>
        <h2>5. Cookies et stockage local</h2>
        <p>
          Ce site <strong>n&apos;utilise aucun cookie publicitaire ni de mesure d&apos;audience</strong>. Il n&apos;utilise que des cookies et
          éléments de stockage strictement nécessaires à son fonctionnement, exemptés de consentement (article 82 de la loi Informatique et Libertés) :
        </p>
        <table>
          <thead><tr><th>Nom</th><th>Finalité</th><th>Durée</th></tr></thead>
          <tbody>
            <tr><td>lumiere-session</td><td>Maintien de votre connexion (cookie sécurisé, inaccessible aux scripts)</td><td>30 jours</td></tr>
            <tr><td>lumiere-cart</td><td>Contenu de votre panier</td><td>12 mois</td></tr>
            <tr><td>lumiere-wishlist</td><td>Votre liste de souhaits</td><td>12 mois</td></tr>
            <tr><td>lumiere-oauth-state</td><td>Sécurité de la connexion avec Google</td><td>10 minutes</td></tr>
            <tr><td>lumiere-cookie-consent (stockage local)</td><td>Mémorisation de vos choix en matière de cookies</td><td>6 mois</td></tr>
          </tbody>
        </table>
        <p>Lors du paiement, vous êtes redirigé vers la page sécurisée de Stripe, qui dépose ses propres cookies nécessaires à la prévention de la fraude (voir la politique de Stripe). Si nous ajoutions un jour des cookies non essentiels, ils ne seraient déposés qu&apos;avec votre accord préalable, que vous pourriez retirer à tout moment depuis votre <Link href="/compte">espace client</Link>.</p>
      </section>

      <section>
        <h2>6. Sécurité</h2>
        <p>Connexions chiffrées (HTTPS), absence de mot de passe (liens de connexion à usage unique), jetons stockés sous forme chiffrée irréversible, sessions révocables, limitation des tentatives, cloisonnement des accès d&apos;administration.</p>
      </section>

      <section>
        <h2>7. Vos droits</h2>
        <p>Vous disposez des droits d&apos;accès, de rectification, d&apos;effacement, de limitation, d&apos;opposition et de portabilité de vos données (articles 15 à 21 du RGPD), ainsi que du droit de définir des directives relatives au sort de vos données après votre décès.</p>
        <ul>
          <li>Depuis votre <Link href="/compte">espace client</Link> : modifier vos informations, <strong>télécharger vos données</strong> et <strong>supprimer votre compte</strong>.</li>
          <li>Par email à <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : nous répondons dans un délai d&apos;un mois.</li>
        </ul>
        <p>La suppression du compte n&apos;entraîne pas celle des factures, que nous sommes légalement tenus de conserver 10 ans.</p>
        <p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la CNIL (<a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">www.cnil.fr/fr/plaintes</a>).</p>
      </section>
    </LegalPage>
  );
}
