import PaiementClient from './PaiementClient';

// Lu à chaque requête (rendu dynamique) : le bouton de commande est désactivé
// tant que Stripe n'est pas configuré, au lieu d'échouer en fin de tunnel.
export default function PaiementPage() {
  return <PaiementClient paymentEnabled={Boolean(process.env.STRIPE_SECRET_KEY)} />;
}
