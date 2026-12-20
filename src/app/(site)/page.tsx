import Link from 'next/link';
import { getAllProducts } from '@/lib/products-store';
import { productUrl } from '@/lib/slug';
import WishlistButton from '@/components/WishlistButton';
import { formatPrice } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const allProducts = await getAllProducts();
  const featured = allProducts.filter(p => p.featured);
  const displayProducts = featured.length > 0 ? featured : allProducts.slice(0, 3);

  return (
    <div className="flex flex-col">
      {/* Premium Hero Section */}
      <section className="relative h-[85svh] min-h-[520px] md:h-[90vh] flex items-center justify-center overflow-hidden bg-neutral-900">
        <div className="absolute inset-0">
          <img 
            src="/hero.webp" 
            alt="Lumière" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/20" />
          {/* Mobile : le texte passe sur l'étiquette du pot, on assombrit davantage pour la lisibilité */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/45 to-black/60 md:hidden" />
        </div>
        
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto pt-10 md:pt-20">
          <span className="inline-block text-white/70 text-[10px] sm:text-xs uppercase tracking-[0.4em] mb-6 border border-white/20 px-4 py-1.5 rounded-full backdrop-blur-sm">
            Nouveautés
          </span>
          <h1 className="text-[2.75rem] leading-[1.05] sm:text-7xl md:text-8xl font-serif text-white mb-6 md:mb-8 tracking-tight font-light drop-shadow-lg">
            L'Élégance <br className="hidden sm:block"/> <span className="italic font-light">Infinie.</span>
          </h1>
          <p className="text-[15px] md:text-lg text-white/85 mb-10 md:mb-12 max-w-2xl mx-auto font-light leading-relaxed drop-shadow">
            Éclairez chaque instant avec notre collection de bougies parfumées, où la cire artisanale rencontre la haute parfumerie de Grasse.
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Link 
              href="/boutique" 
              className="inline-flex items-center justify-center px-10 py-4 bg-white text-black hover:bg-neutral-200 transition-all duration-500 text-xs uppercase tracking-[0.2em] font-medium shadow-2xl"
            >
              Découvrir
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 md:py-24 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 md:mb-16">
          <h2 className="text-3xl font-serif text-neutral-900 mb-4">Nos Bestsellers</h2>
          <div className="w-16 h-px bg-neutral-300 mx-auto" />
        </div>

        {displayProducts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-4">🕯️</p>
            <p className="text-neutral-500">Aucun produit disponible pour le moment.</p>
            <Link href="/admin" className="inline-block mt-4 text-sm text-neutral-400 underline underline-offset-4 hover:text-neutral-900 transition-colors">
              Ajouter des produits via l&apos;administration
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-12">
            {displayProducts.map((product) => (
              <Link key={product._id} href={productUrl(product.category, product.name)} className="group cursor-pointer block">
                <div className="aspect-[4/5] bg-neutral-100 mb-3 sm:mb-6 relative overflow-hidden rounded-sm">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">🕯️</div>
                  )}
                  <WishlistButton product={product} />
                  {product.featured && (
                    <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest bg-neutral-900 text-white px-2.5 py-1">
                      Bestseller
                    </div>
                  )}
                </div>
                <h3 className="text-sm sm:text-lg font-medium text-neutral-900 uppercase tracking-wide leading-tight">{product.name}</h3>
                <p className="text-neutral-400 text-[11px] sm:text-sm mt-0.5 uppercase tracking-wide">{product.category}</p>
                <p className="text-neutral-900 sm:text-neutral-700 text-sm sm:text-base sm:font-light mt-1 sm:mt-2">{formatPrice(product.price)}</p>
              </Link>
            ))}
          </div>
        )}

        <div className="text-center mt-12 md:mt-16">
          <Link href="/boutique" className="inline-block w-full sm:w-auto border border-neutral-300 text-neutral-700 px-10 py-4 uppercase tracking-widest text-xs sm:text-sm hover:border-neutral-900 hover:text-neutral-900 transition-colors duration-300">
            Voir toute la collection →
          </Link>
        </div>
      </section>
    </div>
  );
}
