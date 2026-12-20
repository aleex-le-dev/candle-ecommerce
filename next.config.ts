import type { NextConfig } from "next";

// En-têtes de sécurité appliqués à toutes les réponses.
// La CSP complète (avec nonce) est posée par src/proxy.ts sur les pages ; celle-ci, minimale,
// couvre aussi les réponses API et fichiers statiques (les deux politiques se cumulent).
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Build autonome (server.js + node_modules tracés) pour l'hébergement Node de Plesk : voir scripts/deploy.mjs
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
