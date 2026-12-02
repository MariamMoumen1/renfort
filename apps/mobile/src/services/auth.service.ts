// SERVICE "auth" : une fonction par route /auth/extra/* de l'API.
import { api } from '../lib/api';

export type Session = { accessToken: string; refreshToken: string };

export type Inscription = {
  prenom: string;
  nom: string;
  dateNaissance: string; // AAAA-MM-JJ
  email: string;
  password: string;
  consentementCgu: true;
};

export const inscrire = (d: Inscription) =>
  api<{ message: string; expiresInSeconds: number }>('/auth/extra/register', { body: d });
export const verifier = (email: string, code: string) =>
  api<Session>('/auth/extra/verify', { body: { email, code } });
export const renvoyer = (email: string) =>
  api<{ message: string }>('/auth/extra/resend', { body: { email } });
export const connecter = (email: string, password: string) =>
  api<Session>('/auth/extra/login', { body: { email, password } });