// Règles tarifaires partagées entre l'affichage client (/paiement) et le calcul serveur (/api/stripe/checkout).
// Le serveur fait toujours foi : le client ne sert qu'à afficher une estimation.

export const SHIPPING_FEE = 4.9;
export const FREE_SHIPPING_THRESHOLD = 50;

export function computeShipping(subtotal: number, freeShipping = false): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD || freeShipping ? 0 : SHIPPING_FEE;
}

/** Prix au format français : 24.5 → « 24,50 € » (espace insécable avant le symbole). */
export function formatPrice(n: number): string {
  return n.toFixed(2).replace('.', ',') + ' €';
}
