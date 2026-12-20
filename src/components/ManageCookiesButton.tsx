'use client';

import { reopenConsentBanner } from '@/lib/cookies-consent';

export default function ManageCookiesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={reopenConsentBanner} className={className}>
      Gérer les cookies
    </button>
  );
}
