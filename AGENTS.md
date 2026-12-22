<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Lumière — Documentation projet

Boutique e-commerce de bougies artisanales. Next.js 16 App Router + MongoDB Atlas + Mongoose.

## Stack

| Couche | Technologie |
|--------|-------------|
| Framework | Next.js 16.2.3 (App Router, Turbopack) |
| Base de données | MongoDB Atlas via Mongoose (`src/lib/mongodb.ts`) |
| Auth | Sessions HMAC-SHA256 custom (cookie HttpOnly `lumiere-session`) |
| Email | Nodemailer + Gmail SMTP |
| IA chatbot | Groq API (modèle choisi automatiquement, voir Chatbot) |
| Styles | Tailwind CSS v4 |
| Icônes | Lucide React |

## Variables d'environnement (.env.local)

```
MONGODB_URI=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
NEXT_PUBLIC_BASE_URL=http://localhost:3000
NEXT_PUBLIC_CONTACT_EMAIL=...  # adresse de contact publique (en production : CONTACT_EMAIL dans .env.deploy, injectée au build)
GROQ_API_KEY=gsk_...
CONTACT_INBOX=            # facultatif : boîte qui reçoit le formulaire de contact (défaut : SMTP_USER)
GROQ_MODEL=               # facultatif : force un modèle Groq précis
AUTH_SECRET=...            # ≥ 32 caractères, obligatoire en production (signe les sessions)
TRUSTED_PROXY_HOPS=1       # hors Vercel : nombre de proxys de confiance devant l'app (calcul de l'IP client)
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...   # webhook Stripe → /api/stripe/webhook
```

## Déploiement

Hébergement Plesk (PulseHeberg) avec Node.js : `npm run deploy` (`scripts/deploy.mjs`).
- Build `output: "standalone"` → envoi FTPS incrémental de `.next/standalone` dans `/app`, puis redémarrage via `tmp/restart.txt`.
- Identifiants FTP dans `.env.deploy` (non versionné). Les secrets de l'app sont définis dans Plesk > Node.js > variables d'environnement, jamais envoyés en fichier.
- Réglages Plesk : Application root `…/app`, Document root `…/app/public`, Startup file `server.js`, mode production, Node ≥ 20.9.

## Architecture des routes

### Site (`src/app/(site)/`)
- `/` — Page d'accueil
- `/boutique` — Catalogue avec filtre catégories (`?cat=Nom`)
- `/[category]/[slug]` — Fiche produit (URL générée via `src/lib/slug.ts`)
- `/notre-histoire` — Articles de marque
- `/panier` — Panier
- `/paiement` — Checkout
- `/wishlist` — Liste de souhaits
- `/compte` — Espace client (commandes, infos, cookies)
- `/compte/connexion` — Auth unifiée (email → magic link ou inscription)
- `/compte/verify` — Page d'attente vérification email
- `/contact`, `/cgv`, `/mentions-legales`, `/politique-de-confidentialite`

### Admin (`src/app/admin/`)
- `/admin` — Produits (CRUD complet)
- `/admin/categories` — Gestion des catégories
- `/admin/promos` — Codes promo
- `/admin/histoire` — Articles "Notre Histoire"
- `/admin/valeurs` — Valeurs de marque
- `/admin/configuration` — Diagnostic des services (Stripe, PayPal, webhook, SMTP, Groq, adresse de contact, champs légaux) et guide des variables Plesk

**Sidebar admin** : composant partagé `src/components/AdminSidebar.tsx`. Ne pas dupliquer — toutes les pages admin l'importent. Il fetch ses propres counts via `/api/admin/counts`.

### API (`src/app/api/`)
- `/api/products` — CRUD produits
- `/api/categories` — CRUD catégories (sync automatique depuis les produits existants au GET)
- `/api/promos` + `/api/promos/validate` — Codes promo
- `/api/histoire`, `/api/valeurs` — Contenu éditorial
- `/api/orders` — Liste des commandes (admin). Aucune création ici : les commandes naissent uniquement de `/api/stripe/webhook` ou `/api/stripe/confirm`
- `/api/stripe/checkout` — Crée la session Stripe ; **prix, promo et livraison recalculés côté serveur** (le client n'envoie que `_id` + `qty`). Moyens de paiement : carte + PayPal (à activer dans Stripe > Paramètres > Moyens de paiement) ; si Stripe refuse PayPal, repli automatique sur la carte seule
- `/api/stripe/webhook` — `checkout.session.completed` → commande (via `src/lib/finalize-order.ts`)
- `/api/stripe/confirm` — Même finalisation, appelée par `/paiement/succes` (le premier arrivé crée la commande)
- `/api/seed` — POST, admin, **désactivé en production**
- `/api/admin/config` — GET, admin : états de configuration (jamais de valeur secrète)
- `/api/admin/counts` — Compteurs sidebar admin (products, promos, histoire, valeurs, categories)
- `/api/auth/login` — Envoi magic link (pas de mot de passe)
- `/api/auth/magic` — Validation magic link → session
- `/api/auth/register` — Création compte + email de vérification
- `/api/auth/verify` — Validation token email
- `/api/auth/resend-verification` — Renvoyer l'email de vérification
- `/api/auth/me` — GET profil / PUT mise à jour profil (un changement d'email envoie un lien de confirmation à la nouvelle adresse)
- `/api/auth/confirm-email` — Applique le changement d'email après clic sur le lien
- `/api/auth/logout` — Supprime la session
- `/api/auth/google` — Initie OAuth Google
- `/api/auth/google/callback` — Callback OAuth Google
- `/api/contact` — Formulaire de contact (zod + rate limit + champ piège `website`), envoyé par email à `CONTACT_INBOX` (sinon `SMTP_USER`), avec `replyTo` = client
- `/api/chat` — Chatbot Groq (contexte boutique injecté dynamiquement depuis la DB)

## Authentification

**Passwordless** — pas de mot de passe sur le site.

Flux connexion :
1. L'utilisateur saisit son email sur `/compte/connexion`
2. Si email inconnu → saisie prénom/nom → création compte → email de vérification
3. Si email connu + vérifié → magic link envoyé (15 min)
4. Si email connu + non vérifié → email de vérification renvoyé

OAuth Google : même flux, vérification email obligatoire même pour Google.

Sessions : token HMAC stocké en cookie HttpOnly `lumiere-session`. `src/lib/auth.ts` gère `createSession` / `verifySession`.

## Modèles Mongoose (`src/lib/models/`)

- `User` — name, email, googleId, emailVerified, verifyToken, verifyTokenExp, loginToken, loginTokenExp, pendingEmail, emailChangeToken, emailChangeExp, telephone, adresse, cp, ville, pays, **role** (`user` | `admin`)
- `Product` — name, category, price, description, details, variables[], image, gallery[], stock, featured
- `Category` — name (unique)
- `Promo` — code, type (percent|fixed), value, minOrder, active, expiresAt
- `Article` — theme, title, body, image, imageAlt, order
- `Valeur` — icon, title, desc, order
- `Order` — orderNumber, userId, items[], total, status, createdAt
- `Counter` — pour l'auto-incrément des numéros de commande

## Composants clés (`src/components/`)

- `Navbar.tsx` — Server Component async, fetch les catégories pour le dropdown boutique
- `BoutiqueDropdown.tsx` — Dropdown hover catégories dans la navbar (client)
- `AdminSidebar.tsx` — Sidebar admin partagée, fetch ses propres counts
- `ChatWidget.tsx` — Chatbot flottant (Groq), rendu markdown maison (listes, gras, liens, images)
- `CookieBanner.tsx` — Bandeau RGPD (localStorage `lumiere-cookie-consent`)
- `AccountIcon.tsx` — Icône compte navbar (lien direct, pas de dropdown)
- `CartIcon.tsx`, `WishlistIcon.tsx` — Icônes panier/wishlist

## Contextes (`src/lib/`)

- `auth-context.tsx` — `useAuth()` → `{ user }` (userId, name, email)
- `cart-context.tsx` — `useCart()` → panier, persisté en cookie `lumiere-cart`
- `wishlist-context.tsx` — `useWishlist()` → liste de souhaits, persisté en cookie `lumiere-wishlist`
- `cookies-consent.ts` — `getConsent()`, `saveConsent()`, `acceptAll()`, `refuseAll()` (localStorage)

## Slugs et URLs produits

```ts
// src/lib/slug.ts
slugify(str)           // "Fleur de Lavande" → "fleur-de-lavande"
productUrl(cat, name)  // "/florale/fleur-de-lavande"
```

## Chatbot (`/api/chat`)

- Modèle : choisi automatiquement parmi ceux que la clé Groq peut utiliser (`pickModel()`, liste en cache 1 h, nouvel essai si le modèle a été retiré). `GROQ_MODEL` (variable d'environnement, facultative) force un modèle. Groq retire régulièrement des modèles : ne pas coder un nom en dur
- Le system prompt est généré dynamiquement depuis la DB (produits, catégories, promos actives)
- Rendu markdown côté client dans `ChatWidget.tsx` : listes ol/ul, **gras**, [liens](url), ![images](url)
- Ferme au clic en dehors (click outside handler sur `widgetRef`)

## Thème admin

CSS custom properties dans `src/app/globals.css`, activées via `data-admin-theme="dark|light"` sur le div racine (`AdminShell.tsx`). Ne pas utiliser de classes Tailwind classiques dans l'admin — toujours utiliser `var(--adm-*)`.

## Sécurité (à respecter)

- **Admin** : chaque Route Handler admin ou d'écriture commence par `const denied = await requireAdmin(); if (denied) return denied;` (`src/lib/admin-auth.ts`). Le rôle est relu en base à chaque requête ; le layout `/admin` n'est qu'une barrière d'affichage. Pour nommer un admin : `role: "admin"` sur l'utilisateur dans MongoDB.
- **Validation** : corps de requête admin validés par les schémas zod de `src/lib/validation.ts` via `parseBody()` (champs inconnus ignorés).
- **Rate limiting** : `src/lib/rate-limit.ts` (collection `rate_limits`, TTL) sur login, inscription, renvoi de vérification, chat, checkout, validation de promo.
- **Emails** : toute donnée utilisateur insérée dans un email passe par `escapeHtml()` (`src/lib/site.ts`).
- **Factures** : visibles par le propriétaire, l'admin, le compte au même email (commande invité) ou via le lien signé de l'email (`invoiceUrl()`).
- **Sessions** : expirent après 30 jours (`exp` dans le payload) ; cookie via `sessionCookieOptions()` (Secure en production).
- **Erreurs** : ne jamais renvoyer `err.message` au client ; logger côté serveur et répondre un message générique.
- **Sessions (DAL)** : pour lire l'utilisateur connecté, utiliser `getCurrentUser()` (`src/lib/session.ts`), qui vérifie la signature ET la version de session en base. `verifySession()` seul ne suffit pas (pas de révocation). La déconnexion incrémente `User.sessionVersion` (révoque toutes les sessions du compte).
- **Jetons** (lien magique, vérification, changement d'email) : générés par `newToken()`, seul le hash SHA-256 est stocké ; recherche via `hashToken()` après `isTokenFormat()` (`src/lib/tokens.ts`).
- **Injection NoSQL** : `sanitizeFilter` est activé globalement (`src/lib/mongodb.ts`). Un opérateur voulu dans un filtre Mongoose doit être enveloppé : `mongoose.trusted({ $in: [...] })`.
- **Proxy** (`src/proxy.ts`) : CSP stricte avec nonce sur les pages (rendu dynamique forcé par `connection()` dans le root layout ; ne pas ajouter de script inline sans nonce) et vérification de l'en-tête Origin sur les requêtes API mutantes.
- **IP client** : toujours via `clientIp()` (`src/lib/rate-limit.ts`), jamais en lisant X-Forwarded-For directement.

## Conformité légale (à respecter)

- **Source unique** : `src/lib/legal.ts` (identité du vendeur, hébergeur, médiateur, livraison, rétractation). Pages légales, factures, emails, chatbot et fiches produits la lisent : ne jamais recopier ces informations en dur. Les champs « À COMPLÉTER » déclenchent un bandeau d'avertissement sur les pages légales.
- Toute modification des frais/délais de livraison doit passer par `src/lib/pricing.ts` + `LEGAL.shipping` (CGV, chatbot et calcul restent alors alignés). Mettre à jour `LEGAL.lastUpdate` à chaque changement des CGV : la version acceptée est enregistrée sur chaque commande (`cgvVersion`, `cgvAcceptedAt`).
- L'encadré des garanties (`src/components/legal/GarantiesLegales.tsx`) est un texte réglementaire : ne pas le reformuler.
- Bouton de commande : libellé « Commander avec obligation de paiement » (art. L221-14), ne pas modifier.
- Ajout d'un outil de mesure d'audience ou publicitaire : le charger uniquement si `getConsent()` l'autorise (`src/lib/cookies-consent.ts`), et mettre à jour la politique de confidentialité et le bandeau.
- Nouveau sous-traitant recevant des données personnelles : l'ajouter à la politique de confidentialité.

## Pièges connus

- **`dbConnect()`** retourne la connexion Mongoose, pas `{ db }`. Pour le driver natif : `mongoose.connection.db!`
- **`useSearchParams()`** requiert un `<Suspense>` parent dans l'App Router
- **Modèle User** : utilise `delete (mongoose.models as any).User` pour éviter les conflits de cache en dev lors des changements de schéma
- **Catégories** : le GET `/api/categories` sync automatiquement les catégories issues des produits existants vers la collection `categories`
- **Sidebar admin** : ne jamais copier la sidebar dans une nouvelle page, toujours importer `AdminSidebar`
- **Mongoose 9.13** : `Model.create()` a un bug de typage sur certains schémas → utiliser `new Model(data).save()` ; `{ new: true }` est déprécié → `{ returnDocument: 'after' }`
- **Images** : photos en WebP dans `public/products` et `public/histoire` (≤ 1400 px). Les anciens PNG/JPG sont conservés pour les paniers et commandes qui y font encore référence
- **`next/image`** : vérifier la config `remotePatterns` dans `next.config.ts` avant d'ajouter des images externes
- **Redirections** : construire les URL absolues avec `baseUrl()` (`src/lib/site.ts`), jamais avec `req.url` : derrière Passenger (Plesk), `req.url` vaut `http://0.0.0.0:3000/...`
