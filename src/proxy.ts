import { NextRequest, NextResponse } from 'next/server';

// Proxy (ex-middleware) :
// 1. Pages : Content-Security-Policy stricte avec nonce par requête (bloque tout script injecté).
// 2. API : vérification de l'origine des requêtes qui modifient des données (défense CSRF en profondeur,
//    en plus des cookies SameSite=Lax). L'autorisation reste vérifiée dans chaque Route Handler.

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === 'development';
  return [
    `default-src 'self'`,
    // 'strict-dynamic' : seuls les scripts portant le nonce (et ceux qu'ils chargent) s'exécutent
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? ` 'unsafe-eval'` : ''}`,
    // Les attributs style="" de React imposent 'unsafe-inline' pour les styles (risque faible, pas d'exécution de code)
    `style-src 'self' 'unsafe-inline'`,
    // Images produits / chatbot hébergées en externe (https uniquement)
    `img-src 'self' data: blob: https:`,
    `font-src 'self'`,
    `connect-src 'self'${isDev ? ' ws:' : ''}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-src 'none'`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  // Pas d'en-tête Origin : appel serveur à serveur (ex. webhook Stripe, signé par ailleurs).
  // Les navigateurs envoient toujours Origin sur un POST/PUT/DELETE cross-site.
  if (!origin) return true;
  try {
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/')) {
    if (!SAFE_METHODS.has(req.method) && !isSameOrigin(req)) {
      return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 });
    }
    return NextResponse.next();
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set('Content-Security-Policy', csp);
  return res;
}

export const config = {
  matcher: [
    {
      // Tout sauf les fichiers statiques ; on ignore les prefetch de next/link
      source: '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
