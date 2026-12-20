'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { productUrl } from '@/lib/slug';
import WishlistButton from '@/components/WishlistButton';
import { formatPrice } from '@/lib/pricing';
import type { Product } from '@/lib/products-store';

interface Props {
  products: Product[];
  categories: string[];
}

export default function BoutiqueClient({ products, categories }: Props) {
  const searchParams = useSearchParams();
  const [activeCategory, setActiveCategory] = useState('Tous');

  useEffect(() => {
    const cat = searchParams.get('cat');
    setActiveCategory(cat && categories.includes(cat) ? cat : 'Tous');
  }, [searchParams, categories]);

  const filtered =
    activeCategory === 'Tous'
      ? products
      : products.filter(p => p.category === activeCategory);

  return (
    <>
      {/* Category pills */}
      {/* Mobile : une ligne qui défile ; écran large : pastilles centrées */}
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex sm:flex-wrap gap-2 sm:justify-center mb-8 sm:mb-12 overflow-x-auto sm:overflow-visible snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`shrink-0 snap-start px-4 py-2.5 sm:py-2 text-xs uppercase tracking-widest border rounded-full transition-colors ${
              activeCategory === cat
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-200 text-neutral-500 hover:border-neutral-900 hover:text-neutral-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-4xl mb-4">🕯️</p>
          <p className="text-neutral-500">Aucun produit dans cette catégorie.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-14">
          {filtered.map((product) => (
            <Link href={productUrl(product.category, product.name)} key={product._id} className="group block">
              <div className="aspect-[4/5] bg-neutral-100 mb-3 sm:mb-4 overflow-hidden relative rounded-sm">
                {product.image ? (
                  <>
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`object-cover w-full h-full transition-opacity duration-500 ease-out absolute inset-0 ${product.gallery?.[0] ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`}
                    />
                    {product.gallery?.[0] && (
                      <img
                        src={product.gallery[0]}
                        alt={product.name}
                        className="object-cover w-full h-full absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
                      />
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">🕯️</div>
                )}
                <WishlistButton product={product} />
                {product.featured && (
                  <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest bg-neutral-900 text-white px-2.5 py-1">
                    Bestseller
                  </div>
                )}
                {product.stock === 0 && (
                  <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                    <span className="text-xs uppercase tracking-widest text-neutral-600">Épuisé</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-medium text-neutral-900 uppercase tracking-wide leading-tight">{product.name}</h2>
                  <p className="text-[11px] text-neutral-400 mt-0.5 uppercase tracking-wide">{product.category}</p>
                  {(() => {
                    const stock = Number(product.stock ?? 0);
                    return stock <= 0
                      ? <p className="text-[11px] text-red-500 mt-1 uppercase tracking-widest font-medium">Rupture de stock</p>
                      : <p className="text-[11px] text-emerald-600 mt-1 tracking-wide">{stock} en stock</p>;
                  })()}
                </div>
                <span className="text-sm text-neutral-900 sm:text-neutral-700 sm:font-light flex-shrink-0 whitespace-nowrap">{formatPrice(product.price)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
