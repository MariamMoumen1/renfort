// Transforme une erreur en liste de messages affichables (l'API sépare plusieurs erreurs par " · ").
import { ApiError } from './api';

export function messagesErreur(e: unknown): string[] {
  return e instanceof ApiError ? e.message.split(' · ') : ['Une erreur est survenue.'];
}