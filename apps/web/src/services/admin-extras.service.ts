// SERVICE FRONT "admin extras" : une fonction par route /admin/extras de l'API.
import { api } from '../lib/api';

export type ExtraAdmin = {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  telephone: string | null;
  ville: string | null;
  postes: string[];
  experience: number;
  statut: string;
  aUnCompte: boolean;
  emailVerifie: boolean;
  nbCandidatures: number;
  nbConfirmees: number;
};

export function listerExtras(q: string, statut: string) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (statut) params.set('statut', statut);
  const texte = params.toString();
  return api<{ total: number; extras: ExtraAdmin[] }>(`/admin/extras${texte ? `?${texte}` : ''}`);
}

export const suspendreExtra = (id: string) =>
  api<{ statut: string }>(`/admin/extras/${id}/suspendre`, { method: 'POST', body: {} });
export const reactiverExtra = (id: string) =>
  api<{ statut: string }>(`/admin/extras/${id}/reactiver`, { method: 'POST', body: {} });