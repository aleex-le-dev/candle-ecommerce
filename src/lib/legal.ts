// ─────────────────────────────────────────────────────────────────────────────
// Informations légales de l'entreprise — SOURCE UNIQUE utilisée par :
// mentions légales, CGV, politique de confidentialité, factures, emails, fiches produits.
//
// ⚠️ Remplacer chaque valeur « À COMPLÉTER » avant la mise en production.
// Tant qu'il en reste, un bandeau d'avertissement s'affiche sur les pages légales.
// ─────────────────────────────────────────────────────────────────────────────

import { CONTACT_EMAIL } from './site';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from './pricing';

export const TODO = 'À COMPLÉTER';

export const LEGAL = {
  // Éditeur / vendeur (art. 6 III LCEN, art. L221-5 et R111-1 Code de la consommation)
  tradeName: 'Lumière Bougies',
  // Micro-entreprise : la mention « EI » ou « Entrepreneur individuel » est obligatoire (loi n° 2022-172)
  ownerName: TODO,                       // ex. « Prénom NOM »
  legalForm: 'Entrepreneur individuel (EI) — micro-entreprise',
  address: TODO,                         // adresse complète du siège
  siret: TODO,                           // 14 chiffres
  registration: TODO,                    // ex. « Immatriculée au Registre national des entreprises (RNE) »
  vatMention: 'TVA non applicable, art. 293 B du CGI',
  phone: TODO,
  email: CONTACT_EMAIL,
  publicationDirector: TODO,             // en général l'exploitant lui-même

  // Hébergeur (art. 6 III LCEN : nom, adresse, téléphone)
  // Source : mentions légales de PulseHeberg (pulseheberg.com/company/legal-notice)
  host: {
    name: 'SAS PulseHeberg',
    address: '9, boulevard de Strasbourg, 83000 Toulon, France',
    phone: '+33 4 22 14 13 60',
    website: 'https://pulseheberg.com',
    country: 'France',
  },

  // Région d'hébergement de la base MongoDB Atlas (visible dans la console Atlas, ex. « Union européenne (Francfort) »)
  databaseRegion: 'Union européenne (AWS, Paris — eu-west-3)',

  // Médiateur de la consommation (art. L612-1 et R616-1 Code de la consommation) — obligatoire
  mediator: {
    name: TODO,                          // organisme auquel vous avez adhéré (ex. CM2C, Medicys…)
    address: TODO,
    website: TODO,
  },

  // Fabricant / personne responsable (règlement UE 2023/988 « GPSR », art. 19) — affiché sur les fiches produits
  manufacturer: {
    name: 'Lumière Bougies',             // si vous fabriquez vous-même ; sinon, le fabricant réel
    address: TODO,
    contact: CONTACT_EMAIL,
  },

  // Livraison — doit correspondre au calcul réel (src/lib/pricing.ts)
  shipping: {
    fee: SHIPPING_FEE,
    freeThreshold: FREE_SHIPPING_THRESHOLD,
    zones: [
      { country: 'France métropolitaine', delay: '3 à 5 jours ouvrés' },
      { country: 'Belgique, Luxembourg', delay: '4 à 6 jours ouvrés' },
      { country: 'Suisse, Canada', delay: '7 à 10 jours ouvrés' },
    ],
    // Délai maximal de livraison garanti (art. L216-1) : à défaut d'indication, 30 jours
    maxDelayDays: 30,
  },

  // Rétractation
  withdrawalDays: 14,
  refundDelay: '14 jours',

  lastUpdate: '20 décembre 2026',
} as const;

/** Liste des champs encore à compléter (affichée en avertissement tant qu'elle n'est pas vide). */
export function missingLegalFields(): string[] {
  const missing: string[] = [];
  const walk = (obj: Record<string, unknown>, prefix: string) => {
    for (const [k, v] of Object.entries(obj)) {
      if (v === TODO) missing.push(prefix + k);
      else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v as Record<string, unknown>, `${prefix}${k}.`);
    }
  };
  walk(LEGAL as unknown as Record<string, unknown>, '');
  return missing;
}

export function sellerIdentityLines(): string[] {
  return [
    `${LEGAL.tradeName} — ${LEGAL.ownerName}, ${LEGAL.legalForm}`,
    LEGAL.address,
    `SIRET : ${LEGAL.siret}`,
    LEGAL.vatMention,
    `Contact : ${LEGAL.email}`,
  ];
}

export const eur = (n: number) => n.toFixed(2).replace('.', ',') + ' €';
