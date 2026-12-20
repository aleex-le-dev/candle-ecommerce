'use client';

import Link from 'next/link';
import { Minus, Plus, X } from 'lucide-react';
import { useCart } from '@/lib/cart-context';
import { computeShipping, formatPrice } from '@/lib/pricing';

export default function Panier() {
  const { items, removeItem, setQty, count, total } = useCart();
  const shipping = computeShipping(total);

  if (items.length === 0) {
    return (
      <div className="pt-14 md:pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[60vh]">
        <h1 className="text-3xl md:text-4xl font-serif text-center mb-10 md:mb-16 text-neutral-900">Votre Panier</h1>
        <div className="text-center py-20 bg-white border border-neutral-100 shadow-sm">
          <p className="text-neutral-500 mb-8 text-lg">Votre panier est actuellement vide.</p>
          <Link href="/boutique" className="inline-block border border-neutral-900 text-neutral-900 px-8 py-3 uppercase tracking-widest text-sm hover:bg-neutral-900 hover:text-white transition-colors duration-300">
            Continuer vos achats
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-14 md:pt-24 pb-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[60vh]">
      <h1 className="text-3xl md:text-4xl font-serif text-center mb-8 md:mb-12 text-neutral-900">Votre Panier</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-10">
        {/* Liste articles */}
        <div className="lg:col-span-2 space-y-3 sm:space-y-4">
          {items.map(item => (
            <div key={item._id} className="flex gap-3 sm:gap-4 bg-white border border-neutral-100 p-3 sm:p-4">
              {item.image && (
                <div className="w-20 h-24 sm:h-20 flex-shrink-0 overflow-hidden rounded-sm bg-neutral-50">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-neutral-900 uppercase tracking-wide">{item.name}</h3>
                <p className="text-neutral-500 text-xs sm:text-sm mt-1">{formatPrice(item.price)} l&apos;unité</p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center border border-neutral-200 rounded-full">
                    <button
                      onClick={() => setQty(item._id, item.qty - 1)}
                      disabled={item.qty <= 1}
                      className="w-9 h-9 flex items-center justify-center text-neutral-500 disabled:opacity-30"
                      aria-label={`Diminuer la quantité de ${item.name}`}
                    >
                      <Minus size={14} strokeWidth={1.5} />
                    </button>
                    <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{item.qty}</span>
                    <button
                      onClick={() => setQty(item._id, item.qty + 1)}
                      disabled={item.qty >= 99}
                      className="w-9 h-9 flex items-center justify-center text-neutral-500 disabled:opacity-30"
                      aria-label={`Augmenter la quantité de ${item.name}`}
                    >
                      <Plus size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                  <p className="text-neutral-900 text-sm font-medium whitespace-nowrap">{formatPrice(item.price * item.qty)}</p>
                </div>
              </div>
              <button
                onClick={() => removeItem(item._id)}
                className="self-start -mt-1 -mr-1 p-1.5 text-neutral-300 hover:text-red-400 transition-colors flex-shrink-0"
                aria-label={`Retirer ${item.name} du panier`}
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>

        {/* Récapitulatif */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-neutral-100 p-5 sm:p-6 lg:sticky lg:top-28">
            <h2 className="text-sm font-medium uppercase tracking-widest text-neutral-700 mb-6">Récapitulatif</h2>
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>{count} article{count > 1 ? 's' : ''}</span>
                <span>{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Livraison</span>
                <span>{shipping === 0 ? 'Offerte' : formatPrice(shipping)}</span>
              </div>
              <div className="border-t border-neutral-100 pt-3 flex justify-between font-medium text-neutral-900">
                <span>Total</span>
                <span>{formatPrice(total + shipping)}</span>
              </div>
            </div>
            <Link href="/paiement" className="block text-center w-full bg-neutral-900 text-white py-4 text-sm uppercase tracking-widest hover:bg-neutral-800 transition-colors">
              Commander
            </Link>
            <Link href="/boutique" className="block text-center mt-4 text-xs text-neutral-400 hover:text-neutral-700 uppercase tracking-widest transition-colors">
              Continuer mes achats
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
