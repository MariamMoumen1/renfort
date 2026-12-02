import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';

// Alphabet sans caractères ambigus (pas de 0/O, 1/I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function hmac(valeur: string): string {
  const pepper = process.env.HASH_PEPPER;
  if (!pepper) throw new Error('HASH_PEPPER manquant dans apps/api/.env');
  return createHmac('sha256', pepper).update(valeur).digest('hex');
}

// Code d'accès établissement, du type  7KQ2-M9XA-P4TR
export function genererCodeAcces(): string {
  const bloc = () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `${bloc()}-${bloc()}-${bloc()}`;
}

// Empreinte d'un code d'accès (insensible aux tirets et à la casse)
export function empreinte(code: string): string {
  return hmac(code.toUpperCase().replace(/[^A-Z0-9]/g, ''));
}

// Empreinte d'une valeur quelconque (code email, jeton de session)
export function empreinteBrute(valeur: string): string {
  return hmac(valeur);
}

// Code à 6 chiffres envoyé par email (2FA)
export function genererOtp(): string {
  return randomInt(0, 1000000).toString().padStart(6, '0');
}

// Jeton de renouvellement de session (valeur aléatoire, jamais stockée en clair)
export function genererJeton(): string {
  return randomBytes(48).toString('base64url');
}

// Comparaison en temps constant
export function egal(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}