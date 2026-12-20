import { Cormorant_Garamond } from 'next/font/google';

// Police d'affichage de la fiche produit : un garamond élancé, dont l'italique
// évoque l'étiquette calligraphiée d'une bougie artisanale.
export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});
