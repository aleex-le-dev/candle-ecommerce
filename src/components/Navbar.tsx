import Link from 'next/link';
import { Menu, LayoutDashboard } from 'lucide-react';
import CartIcon from './CartIcon';
import WishlistIcon from './WishlistIcon';
import AccountIcon from './AccountIcon';
import BoutiqueDropdown from './BoutiqueDropdown';
import { getAllProducts } from '@/lib/products-store';
import { getCurrentUser } from '@/lib/session';

export default async function Navbar() {
  const products = await getAllProducts();
  const categories = [...new Set(products.map(p => p.category))];
  // Raccourci vers l'admin, visible uniquement par un admin (le rôle est relu en base)
  const current = await getCurrentUser().catch(() => null);
  const isAdmin = current?.user.role === 'admin' && current.user.emailVerified === true;

  return (
    <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <div className="relative group flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl font-serif tracking-widest text-neutral-800">LUMIÈRE</span>
            </Link>
            {isAdmin && (
              // Le pt-2 sert de pont : le survol ne se perd pas entre le logo et le bouton
              <div className="absolute left-0 top-full pt-2 opacity-0 invisible -translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 transition-all duration-200">
                <Link
                  href="/admin"
                  className="flex items-center gap-2 whitespace-nowrap bg-neutral-900 text-white text-[11px] uppercase tracking-widest px-4 py-2.5 rounded-sm shadow-lg hover:bg-neutral-700 transition-colors"
                >
                  <LayoutDashboard size={14} strokeWidth={1.5} />
                  Basculer vers l&apos;admin
                </Link>
              </div>
            )}
          </div>
          <div className="hidden md:flex space-x-8 items-center">
            <Link href="/" className="text-neutral-600 hover:text-neutral-900 transition-colors uppercase text-sm tracking-widest">Accueil</Link>
            <BoutiqueDropdown categories={categories} />
            <Link href="/notre-histoire" className="text-neutral-600 hover:text-neutral-900 transition-colors uppercase text-sm tracking-widest">Notre Histoire</Link>
          </div>
          <div className="flex items-center space-x-4">
            <AccountIcon />
            <WishlistIcon />
            <CartIcon />
            <button className="md:hidden text-neutral-600">
              <Menu size={24} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
