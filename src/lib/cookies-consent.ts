export interface CookieConsent {
  essential: true;       // toujours actif
  analytics: boolean;
  marketing: boolean;
}

interface StoredConsent extends CookieConsent {
  date: string; // ISO — preuve et date du choix
}

const KEY = 'lumiere-cookie-consent';
// Recommandation CNIL : conserver le choix (acceptation comme refus) 6 mois, puis redemander.
const MAX_AGE_MS = 6 * 30 * 24 * 60 * 60 * 1000;

export function getConsent(): CookieConsent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<StoredConsent>;
    if (!stored.date || Date.now() - new Date(stored.date).getTime() > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return { essential: true, analytics: !!stored.analytics, marketing: !!stored.marketing };
  } catch {
    return null;
  }
}

export function saveConsent(consent: CookieConsent) {
  const stored: StoredConsent = { ...consent, essential: true, date: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(stored));
  window.dispatchEvent(new Event('lumiere-consent-change'));
}

export function acceptAll(): void {
  saveConsent({ essential: true, analytics: true, marketing: true });
}

export function refuseAll(): void {
  saveConsent({ essential: true, analytics: false, marketing: false });
}

/** Rouvre le bandeau (lien « Gérer les cookies » du pied de page). */
export function reopenConsentBanner(): void {
  window.dispatchEvent(new Event('lumiere-consent-open'));
}
