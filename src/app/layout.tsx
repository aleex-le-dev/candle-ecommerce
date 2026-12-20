import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import { Inter, Playfair_Display } from 'next/font/google';
import { baseUrl } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });

// viewport-fit=cover : la barre d'achat mobile utilise env(safe-area-inset-bottom)
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

const SITE_DESCRIPTION = 'Bougies artisanales coulées à la main, en cire végétale et parfums délicats.';

export const metadata: Metadata = {
  // Base des URL absolues (aperçus de partage, liens canoniques)
  metadataBase: new URL(baseUrl()),
  title: 'Lumière - Bougies Artisanales',
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: 'Lumière',
    title: 'Lumière - Bougies Artisanales',
    description: SITE_DESCRIPTION,
    images: [{ url: '/hero.webp', width: 1024, height: 1024, alt: 'Bougie Lumière allumée' }],
  },
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Rendu dynamique obligatoire : le nonce CSP (src/proxy.ts) est différent à chaque requête
  await connection();
  return (
    <html lang="fr" className="scroll-smooth">
      <body className={`${inter.variable} ${playfair.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
