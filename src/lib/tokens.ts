import crypto from 'crypto';

// Jetons à usage unique (lien magique, vérification d'email, changement d'email).
// Seul le hash SHA-256 est stocké en base : une fuite de la base ne donne aucun lien utilisable.

export function newToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** Valide le format d'un jeton reçu (64 caractères hexadécimaux) avant toute requête en base. */
export function isTokenFormat(token: unknown): token is string {
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
}
