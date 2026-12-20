import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import ChatWidget from '@/components/ChatWidget';
import { CartProvider } from '@/lib/cart-context';
import { WishlistProvider } from '@/lib/wishlist-context';
import { AuthProvider } from '@/lib/auth-context';
import { getCurrentUser } from '@/lib/session';
import { cookies } from 'next/headers';

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const cartCookie = cookieStore.get('lumiere-cart')?.value;
  const wishlistCookie = cookieStore.get('lumiere-wishlist')?.value;

  let initialCart = [];
  let initialWishlist = [];
  try { if (cartCookie) initialCart = JSON.parse(decodeURIComponent(cartCookie)); } catch {}
  try { if (wishlistCookie) initialWishlist = JSON.parse(decodeURIComponent(wishlistCookie)); } catch {}

  // Session vérifiée en base (une session révoquée n'apparaît pas connectée)
  const current = await getCurrentUser().catch(() => null);
  const user = current
    ? { userId: current.session.userId, name: current.user.name, email: current.user.email }
    : null;

  return (
    <AuthProvider user={user}>
      <CartProvider initialState={initialCart}>
        <WishlistProvider initialState={initialWishlist}>
          <div className="min-h-screen flex flex-col bg-neutral-50">
            <Navbar />
            <main className="flex-grow">
              {children}
            </main>
            <Footer />
            <CookieBanner />
            {/* Chatbot affiché seulement si la clé Groq est configurée */}
            {process.env.GROQ_API_KEY ? <ChatWidget /> : null}
          </div>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
