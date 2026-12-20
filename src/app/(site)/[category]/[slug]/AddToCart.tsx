'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Heart, ShoppingBag, Check, ArrowRight } from 'lucide-react';
import { useCart } from '@/lib/cart-context';
import { useWishlist } from '@/lib/wishlist-context';
import { formatPrice } from '@/lib/pricing';

interface Props {
  product: {
    _id: string;
    name: string;
    price: number;
    image: string;
    stock: number;
    category?: string;
  };
}

export default function AddToCart({ product }: Props) {
  const { addItem } = useCart();
  const { addItem: addWishlist, removeItem: removeWishlist, isInWishlist } = useWishlist();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  // Barre d'achat collante (mobile) : visible quand le bouton principal est hors de l'écran
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [ctaHidden, setCtaHidden] = useState(false);

  // Signale la barre collante au reste de la page (la bulle du chatbot remonte au-dessus)
  useEffect(() => {
    document.body.toggleAttribute('data-sticky-cta', ctaHidden);
    return () => document.body.removeAttribute('data-sticky-cta');
  }, [ctaHidden]);

  // Écouteur de défilement (et non IntersectionObserver) : un défilement rapide peut faire passer le bouton
  // de « sous l'écran » à « au-dessus » sans jamais le croiser, ce qu'un observateur ne signale pas.
  useEffect(() => {
    const HEADER = 64; // hauteur de l'en-tête collant (mobile)
    let frame = 0;
    const update = () => {
      frame = 0;
      const btn = ctaRef.current?.getBoundingClientRect();
      const footerTop = document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity;
      setCtaHidden(Boolean(btn && btn.bottom < HEADER && footerTop > window.innerHeight));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const soldOut = Number(product.stock ?? 0) <= 0;
  const maxQty = Math.max(1, Number(product.stock) || 99);
  const inWishlist = isInWishlist(product._id);

  const handleAdd = () => {
    addItem({ _id: product._id, name: product.name, price: product.price, image: product.image }, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  const toggleWishlist = () =>
    inWishlist
      ? removeWishlist(product._id)
      : addWishlist({
          _id: product._id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category || 'Bougie',
        });

  return (
    <>
    {/* Mobile : grille 2 lignes (quantité + bouton / lien panier + cœur) ; écran large : une ligne */}
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-3 sm:flex sm:flex-wrap">
        {/* Quantité */}
        <div className="flex h-14 items-center rounded-full bg-white/80 p-1 shadow-[0_1px_0_rgba(42,29,21,0.06)]">
          <button
            type="button"
            onClick={() => setQty(q => Math.max(1, q - 1))}
            disabled={qty <= 1 || soldOut}
            aria-label="Diminuer la quantité"
            className="grid h-11 w-10 sm:w-11 place-items-center rounded-full text-[var(--pdp-ink-soft)] transition-colors hover:bg-[var(--pdp-sand)] hover:text-[var(--pdp-ink)] disabled:opacity-30"
          >
            <Minus size={16} strokeWidth={1.75} />
          </button>
          <span className="pdp-display w-8 sm:w-9 text-center text-2xl tabular-nums" aria-live="polite">{qty}</span>
          <button
            type="button"
            onClick={() => setQty(q => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty || soldOut}
            aria-label="Augmenter la quantité"
            className="grid h-11 w-10 sm:w-11 place-items-center rounded-full text-[var(--pdp-ink-soft)] transition-colors hover:bg-[var(--pdp-sand)] hover:text-[var(--pdp-ink)] disabled:opacity-30"
          >
            <Plus size={16} strokeWidth={1.75} />
          </button>
        </div>

        {/* Ajouter au panier */}
        <button
          ref={ctaRef}
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          className={`group relative flex h-14 min-w-0 sm:min-w-[12rem] flex-1 items-center justify-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-5 sm:px-8 text-sm font-medium tracking-wide transition-all duration-300 ${
            added
              ? 'bg-emerald-700 text-white'
              : soldOut
              ? 'cursor-not-allowed bg-[var(--pdp-sand)] text-[var(--pdp-ink-soft)]'
              : 'bg-[var(--pdp-ink)] text-[var(--pdp-cream)] shadow-[0_18px_40px_-18px_rgba(42,29,21,0.9)] hover:shadow-[0_18px_50px_-14px_rgba(201,128,46,0.75)]'
          }`}
        >
          {/* Lueur qui traverse le bouton au survol */}
          {!soldOut && !added && (
            <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[rgba(243,216,176,0.35)] to-transparent opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100" />
          )}
          {added ? <Check size={18} strokeWidth={2} /> : <ShoppingBag size={18} strokeWidth={1.6} />}
          {added ? 'Ajoutée au panier' : soldOut ? 'Indisponible' : 'Ajouter au panier'}
        </button>

        {/* Liste de souhaits */}
        <button
          type="button"
          onClick={toggleWishlist}
          aria-pressed={inWishlist}
          aria-label={inWishlist ? 'Retirer de la liste de souhaits' : 'Ajouter à la liste de souhaits'}
          title={inWishlist ? 'Retirer de la liste de souhaits' : 'Ajouter à la liste de souhaits'}
          className={`row-start-2 col-start-2 justify-self-end grid h-12 w-12 sm:h-14 sm:w-14 shrink-0 place-items-center rounded-full transition-all duration-300 ${
            inWishlist
              ? 'bg-rose-50 text-rose-500 scale-105'
              : 'bg-white/80 text-[var(--pdp-ink-soft)] hover:text-rose-500 hover:scale-105'
          }`}
        >
          <Heart size={20} strokeWidth={1.6} fill={inWishlist ? 'currentColor' : 'none'} />
        </button>

      <Link
        href="/panier"
        className="row-start-2 col-start-1 sm:basis-full sm:order-last group inline-flex items-center gap-2 pl-2 text-sm text-[var(--pdp-ink-soft)] underline-offset-4 transition-colors hover:text-[var(--pdp-ink)] hover:underline"
      >
        Voir mon panier
        <ArrowRight size={14} strokeWidth={1.75} className="transition-transform group-hover:translate-x-1" />
      </Link>
    </div>

    {/* Barre d'achat collante, mobile uniquement */}
    <div
      aria-hidden={!ctaHidden}
      className={`sm:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--pdp-sand)] bg-[var(--pdp-cream)]/95 backdrop-blur-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-18px_rgba(42,29,21,0.45)] transition-transform duration-300 ${ctaHidden ? 'translate-y-0' : 'translate-y-full pointer-events-none'}`}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="pdp-display truncate text-lg leading-tight text-[var(--pdp-ink)]">{product.name}</p>
          <p className="text-sm text-[var(--pdp-ink-soft)]">{formatPrice(product.price)}{qty > 1 ? ` × ${qty}` : ''}</p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          tabIndex={ctaHidden ? 0 : -1}
          className={`flex h-12 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors ${
            added
              ? 'bg-emerald-700 text-white'
              : soldOut
              ? 'bg-[var(--pdp-sand)] text-[var(--pdp-ink-soft)]'
              : 'bg-[var(--pdp-ink)] text-[var(--pdp-cream)]'
          }`}
        >
          {added ? <Check size={16} strokeWidth={2} /> : <ShoppingBag size={16} strokeWidth={1.6} />}
          {added ? 'Ajoutée' : soldOut ? 'Indisponible' : 'Ajouter'}
        </button>
      </div>
    </div>
    </>
  );
}
