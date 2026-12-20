import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });

export const metadata: Metadata = {
  title: 'Lumière - Bougies Artisanales',
  description: 'Boutique minimaliste de bougies artisanales et naturelles.',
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
