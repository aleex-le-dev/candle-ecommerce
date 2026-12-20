import type { MetadataRoute } from 'next';
import { baseUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Espaces privés, tunnel de commande et API : rien à indexer
      disallow: ['/admin', '/api/', '/compte', '/panier', '/paiement', '/facture', '/wishlist'],
    },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
