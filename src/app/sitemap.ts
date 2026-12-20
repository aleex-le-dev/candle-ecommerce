import type { MetadataRoute } from 'next';
import { baseUrl } from '@/lib/site';
import { getAllProducts } from '@/lib/products-store';
import { productUrl } from '@/lib/slug';

// Généré à chaque requête : le catalogue vient de la base (indisponible au moment du build).
export const dynamic = 'force-dynamic';

const STATIC_PAGES: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/boutique', priority: 0.9, changeFrequency: 'daily' },
  { path: '/notre-histoire', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/cgv', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/cgu', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/mentions-legales', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/politique-de-confidentialite', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/retractation', priority: 0.2, changeFrequency: 'yearly' },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseUrl();
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map(p => ({
    url: `${base}${p.path}`,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  try {
    const products = await getAllProducts();
    for (const p of products) {
      pages.push({
        url: `${base}${productUrl(p.category, p.name)}`,
        lastModified: p.createdAt ? new Date(p.createdAt) : undefined,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  } catch (err) {
    // Base indisponible : on sert au moins les pages fixes
    console.error('Sitemap error:', err instanceof Error ? err.message : err);
  }
  return pages;
}
