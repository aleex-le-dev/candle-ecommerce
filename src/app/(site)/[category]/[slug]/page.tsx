import { notFound } from 'next/navigation';
import Link from 'next/link';
import { cache, type CSSProperties } from 'react';
import type { Metadata } from 'next';
import { ArrowLeft, Flame, Weight, Leaf, HandHeart, Sparkles, Truck, Recycle, Sprout } from 'lucide-react';
import { getProductBySlug, getAllProducts } from '@/lib/products-store';
import { productUrl } from '@/lib/slug';
import { FREE_SHIPPING_THRESHOLD, formatPrice } from '@/lib/pricing';
import ProductGallery from './ProductGallery';
import AddToCart from './AddToCart';
import ProductSafety from '@/components/legal/ProductSafety';
import { cormorant } from './fonts';

// Une seule lecture en base par requête (partagée entre generateMetadata et la page)
const loadProduct = cache(getProductBySlug);

type Params = { params: Promise<{ category: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category, slug } = await params;
  const product = await loadProduct(category, slug);
  if (!product) return { title: 'Produit introuvable - Lumière' };
  const title = `${product.name} — Bougie ${product.category.toLowerCase()} | Lumière`;
  const description = (product.description || `Bougie artisanale ${product.name}, ${formatPrice(product.price)}.`).slice(0, 160);
  const url = productUrl(product.category, product.name);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      locale: 'fr_FR',
      siteName: 'Lumière',
      url,
      title,
      description,
      ...(product.image && !product.image.startsWith('data:') ? { images: [{ url: product.image, alt: product.name }] } : {}),
    },
  };
}

// Délai d'apparition échelonnée (classe .pdp-rise)
const rise = (step: number): CSSProperties => ({ animationDelay: `${120 + step * 90}ms` });

function specIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes('poids') || l.includes('contenance')) return Weight;
  if (l.includes('combustion') || l.includes('durée')) return Flame;
  return Sparkles;
}

function StockBadge({ stock }: { stock: number }) {
  const state =
    stock <= 0 ? { tone: 'text-red-600 bg-red-50', label: 'Rupture de stock' }
    : stock <= 5 ? { tone: 'text-amber-700 bg-amber-50', label: `Plus que ${stock} en stock` }
    : { tone: 'text-emerald-700 bg-emerald-50', label: 'En stock' };
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs ${state.tone}`}>
      <span className="pdp-dot inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {state.label}
    </span>
  );
}

export default async function ProduitPage({ params }: Params) {
  const { category, slug } = await params;
  const product = await loadProduct(category, slug);

  if (!product) notFound();

  const allProducts = await getAllProducts();
  // Suggestions : même famille olfactive d'abord, puis le reste
  const related = [
    ...allProducts.filter(p => p._id !== product._id && p.category === product.category),
    ...allProducts.filter(p => p._id !== product._id && p.category !== product.category),
  ].slice(0, 3);

  const [euros, cents] = product.price.toFixed(2).split('.');
  const specs = [
    ...(product.variables || []).map(v => ({ Icon: specIcon(v.name), label: v.name, value: v.value })),
    { Icon: Leaf, label: 'Matières', value: 'Naturelles' },
    { Icon: HandHeart, label: 'Fabrication', value: 'Artisanale' },
  ];

  return (
    <div className={`pdp ${cormorant.variable} overflow-hidden`}>
      {/* Retour */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 sm:pt-16 lg:pt-24">
        <nav aria-label="Fil d'Ariane" className="pdp-rise flex flex-wrap items-center gap-2 text-xs" style={rise(0)}>
          <Link
            href="/boutique"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-4 py-2 text-[var(--pdp-ink-soft)] shadow-[0_1px_0_rgba(42,29,21,0.06)] backdrop-blur hover:bg-white hover:text-[var(--pdp-ink)] transition-colors"
          >
            <ArrowLeft size={14} strokeWidth={1.75} /> Boutique
          </Link>
          <Link
            href={`/boutique?cat=${encodeURIComponent(product.category)}`}
            className="rounded-full px-3 py-2 text-[var(--pdp-ink-soft)] hover:text-[var(--pdp-ink)] transition-colors"
          >
            {product.category}
          </Link>
        </nav>
      </div>

      {/* Section principale */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 sm:gap-14 xl:gap-24 items-start">

          <div className="pdp-rise lg:sticky lg:top-28" style={rise(1)}>
            <ProductGallery
              mainImage={product.image}
              gallery={product.gallery}
              name={product.name}
              category={product.category}
              featured={product.featured}
            />
          </div>

          {/* Détails */}
          <div className="flex flex-col lg:pt-10">
            <p className="pdp-rise text-[11px] uppercase tracking-[0.35em] text-[var(--pdp-amber)]" style={rise(2)}>
              Bougie parfumée · {product.category}
            </p>

            <h1
              className="pdp-rise pdp-display mt-4 text-5xl sm:text-6xl xl:text-7xl font-medium leading-[0.95] tracking-tight"
              style={rise(3)}
            >
              {product.name}
            </h1>

            <div className="pdp-rise mt-7 flex flex-wrap items-center gap-x-6 gap-y-3" style={rise(4)}>
              <p className="pdp-display leading-none" aria-label={`Prix : ${product.price.toFixed(2)} euros TTC`}>
                <span className="text-5xl font-medium">{euros}</span>
                <span className="text-2xl align-top">,{cents} €</span>
                <span className="ml-2 text-sm italic text-[var(--pdp-ink-soft)]">TTC</span>
              </p>
              <StockBadge stock={Number(product.stock ?? 0)} />
            </div>

            <p
              className="pdp-rise pdp-display mt-8 text-2xl sm:text-[1.65rem] italic leading-snug text-[var(--pdp-ink-soft)] max-w-xl"
              style={rise(5)}
            >
              {product.description}
            </p>

            {/* Caractéristiques en galets */}
            <ul className="pdp-rise mt-8 sm:mt-10 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5" style={rise(6)}>
              {specs.map(({ Icon, label, value }, i) => (
                <li
                  key={`${label}-${i}`}
                  className="flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-[1.25rem] sm:rounded-full bg-white/75 py-2 pl-2 pr-3 sm:pr-5 shadow-[0_1px_0_rgba(42,29,21,0.05),0_8px_24px_-16px_rgba(42,29,21,0.35)]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--pdp-amber-soft)] text-[var(--pdp-ink)]">
                    <Icon size={16} strokeWidth={1.6} />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[9px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.2em] text-[var(--pdp-ink-soft)]">{label}</span>
                    <span className="block text-sm font-medium">{value}</span>
                  </span>
                </li>
              ))}
            </ul>

            {/* Ajout au panier */}
            <div className="pdp-rise mt-8 sm:mt-10" style={rise(7)}>
              <AddToCart product={product} />
            </div>

            {/* Réassurance */}
            <ul className="pdp-rise mt-8 grid grid-cols-3 gap-2" style={rise(8)}>
              {[
                { Icon: Truck, text: `Livraison offerte dès ${FREE_SHIPPING_THRESHOLD}\u00a0€` },
                { Icon: Recycle, text: 'Pot réutilisable' },
                { Icon: Sprout, text: 'Matières naturelles' },
              ].map(({ Icon, text }) => (
                <li key={text} className="flex flex-col items-center gap-2 rounded-3xl px-2 py-4 text-center">
                  <Icon size={20} strokeWidth={1.4} className="text-[var(--pdp-amber)]" />
                  <span className="text-[11px] leading-snug text-[var(--pdp-ink-soft)]">{text}</span>
                </li>
              ))}
            </ul>

            {/* Composition et sécurité */}
            <div className="pdp-rise mt-6 space-y-3" style={rise(9)}>
              {product.details && (
                <details className="group rounded-3xl bg-white/60 px-6 open:bg-white/85 transition-colors">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-sm font-medium">
                    Composition &amp; caractéristiques
                    <span className="pdp-chevron grid h-7 w-7 place-items-center rounded-full bg-[var(--pdp-sand)] transition-transform duration-300">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </span>
                  </summary>
                  <p className="pb-6 text-sm leading-relaxed text-[var(--pdp-ink-soft)]">{product.details}</p>
                </details>
              )}

              {/* Sécurité (règlement UE 2023/988 « GPSR ») */}
              <ProductSafety productName={product.name} productId={product._id} />
            </div>
          </div>
        </div>
      </section>

      {/* Produits similaires */}
      {related.length > 0 && (
        <section className="relative bg-[var(--pdp-sand)] py-14 sm:py-20 rounded-t-[2.5rem] sm:rounded-t-[5rem]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="mb-10 sm:mb-14 text-center">
              <p className="text-[11px] uppercase tracking-[0.35em] text-[var(--pdp-amber)]">À allumer ensuite</p>
              <h2 className="pdp-display mt-3 text-4xl sm:text-5xl font-medium italic">Vous aimerez aussi</h2>
            </div>
            {/* Mobile : carrousel horizontal ; écran large : 3 colonnes */}
            <div className="-mx-5 px-5 flex gap-5 overflow-x-auto snap-x snap-mandatory pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-3 sm:gap-10 sm:overflow-visible">
              {related.map(p => (
                <Link key={p._id} href={productUrl(p.category, p.name)} className="group w-[64%] shrink-0 snap-center text-center sm:w-auto">
                  <div className="pdp-arch pdp-arch-34 mx-auto aspect-[3/4] w-full max-w-xs overflow-hidden bg-[var(--pdp-cream)] shadow-[0_30px_60px_-35px_rgba(42,29,21,0.55)] transition-transform duration-500 group-hover:-translate-y-2">
                    {p.image && (
                      <img
                        src={p.image}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <h3 className="pdp-display mt-5 sm:mt-6 text-xl sm:text-2xl font-medium">{p.name}</h3>
                  <p className="mt-1 text-xs uppercase tracking-[0.25em] text-[var(--pdp-ink-soft)]">
                    {p.category} · {formatPrice(p.price)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
