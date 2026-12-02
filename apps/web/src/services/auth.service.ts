// SERVICE FRONT "authentification" : une fonction par route de l'API (/auth/...).
// Les pages appellent ces fonctions ; elles ne connaissent ni les URL ni le format des requêtes.
import { api } from '../lib/api';

export type Jetons = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: string };
};

// --- Connexion normale : email + mot de passe, puis code reçu par email (2FA) ---
export const demanderCodeConnexion = (email: string, password: string) =>
  api('/auth/login', { body: { email, password }, auth: false });

export const verifierCodeConnexion = (email: string, code: string) =>
  api<Jetons>('/auth/verify-code', { body: { email, code, purpose: 'login' }, auth: false });

// --- Première connexion du gérant (3 étapes) ---
export const demarrerPremiereConnexion = (codeAcces: string, email: string) =>
  api('/auth/etablissement/first-login', { body: { codeAcces, email }, auth: false });

export const verifierCodePremiereConnexion = (email: string, code: string) =>
  api<{ setupToken: string }>('/auth/verify-code', {
    body: { email, code, purpose: 'first-login' },
    auth: false,
  });

export const creerMotDePasse = (setupToken: string, password: string) =>
  api<Jetons>('/auth/etablissement/set-password', { body: { setupToken, password }, auth: false });