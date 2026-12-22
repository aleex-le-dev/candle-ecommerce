// Constantes et utilitaires partagés (serveur et client).

// Adresse de contact publique (pages légales, factures, emails, chatbot).
// Définie hors du dépôt : CONTACT_EMAIL dans .env.deploy (injectée au build en NEXT_PUBLIC_CONTACT_EMAIL).
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'contact@lumiere-bougies.fr';

export function baseUrl(): string {
  return process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email);
}

/** Échappe une valeur avant de l'insérer dans du HTML (emails). */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
