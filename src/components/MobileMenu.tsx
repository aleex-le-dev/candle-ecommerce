'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown, LayoutDashboard, User, Heart, ShoppingBag, Mail } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

interface Props {
  categories: string[];
  isAdmin: boolean;
}

/**
 * Menu mobile (< md) : panneau plein écran glissant depuis la droite.
 * Rendu dans un portail, car le backdrop-filter de la navbar piégerait un élément `fixed`.
 */
export default function MobileMenu({ categories, isAdmin }: Props) {
  const [open, setOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  // Vrai uniquement côté navigateur (le portail a besoin de document.body)
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  // Ferme le menu à chaque navigation (y compris retour arrière)
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Bloque le défilement de la page et gère la touche Échap
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const close = () => setOpen(false);
  const mainLink = 'block py-4 font-serif text-[1.65rem] leading-none text-neutral-900 active:text-neutral-500';

  const panel = (
    <div
      className={`md:hidden fixed inset-0 z-[60] overflow-hidden ${open ? 'visible' : 'invisible pointer-events-none'}`}
      aria-hidden={!open}
    >
      {/* Voile */}
      <div
        onClick={close}
        className={`absolute inset-0 bg-neutral-900/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
      />
      {/* Panneau */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 right-0 w-full sm:max-w-sm bg-[#faf8f5] shadow-2xl flex flex-col transition-transform duration-300 ease-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-neutral-200/70">
          <span className="text-xl font-serif tracking-widest text-neutral-800">LUMIÈRE</span>
          <button onClick={close} className="-mr-2 p-2 text-neutral-600" aria-label="Fermer le menu">
            <X size={24} strokeWidth={1.5} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-6 py-4">
          <Link href="/" onClick={close} className={mainLink}>Accueil</Link>
          <div className="border-t border-neutral-200/70" />

          <div className="flex items-center">
            <Link href="/boutique" onClick={close} className={`${mainLink} flex-1`}>Boutique</Link>
            <button
              onClick={() => setShopOpen(o => !o)}
              className="p-3 -mr-3 text-neutral-500"
              aria-expanded={shopOpen}
              aria-label="Afficher les catégories"
            >
              <ChevronDown size={20} strokeWidth={1.5} className={`transition-transform duration-200 ${shopOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <div className={`grid transition-[grid-template-rows] duration-300 ${shopOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
            <div className="overflow-hidden">
              <div className="flex flex-wrap gap-2 pb-5">
                {categories.map(cat => (
                  <Link
                    key={cat}
                    href={`/boutique?cat=${encodeURIComponent(cat)}`}
                    onClick={close}
                    className="px-4 py-2 rounded-full border border-neutral-300 text-xs uppercase tracking-widest text-neutral-600 active:bg-neutral-900 active:text-white"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-neutral-200/70" />

          <Link href="/notre-histoire" onClick={close} className={mainLink}>Notre Histoire</Link>
          <div className="border-t border-neutral-200/70" />
          <Link href="/contact" onClick={close} className={mainLink}>Contact</Link>
          <div className="border-t border-neutral-200/70" />

          <div className="mt-8 space-y-1">
            <Link href={user ? '/compte' : '/compte/connexion'} onClick={close} className="flex items-center gap-3 py-2.5 text-sm text-neutral-600">
              <User size={18} strokeWidth={1.5} /> {user ? 'Mon compte' : 'Se connecter'}
            </Link>
            <Link href="/wishlist" onClick={close} className="flex items-center gap-3 py-2.5 text-sm text-neutral-600">
              <Heart size={18} strokeWidth={1.5} /> Ma liste de souhaits
            </Link>
            <Link href="/panier" onClick={close} className="flex items-center gap-3 py-2.5 text-sm text-neutral-600">
              <ShoppingBag size={18} strokeWidth={1.5} /> Mon panier
            </Link>
            <Link href="/contact" onClick={close} className="flex items-center gap-3 py-2.5 text-sm text-neutral-600">
              <Mail size={18} strokeWidth={1.5} /> Nous écrire
            </Link>
          </div>
        </nav>

        {isAdmin && (
          <div className="p-6 border-t border-neutral-200/70">
            <Link
              href="/admin"
              onClick={close}
              className="flex items-center justify-center gap-2 bg-neutral-900 text-white text-[11px] uppercase tracking-widest px-4 py-3.5 rounded-full"
            >
              <LayoutDashboard size={14} strokeWidth={1.5} />
              Basculer vers l&apos;admin
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="md:hidden -mr-1 p-1 text-neutral-600"
        aria-label="Ouvrir le menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
      >
        <Menu size={24} strokeWidth={1.5} />
      </button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
}
