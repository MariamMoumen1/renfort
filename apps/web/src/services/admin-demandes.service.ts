// SERVICE FRONT "admin demandes" : une fonction par route /admin/demandes-acces de l'API.
import { api } from '../lib/api';

export type Candidat = {
  refId: string;
  siret: string;
  nom: string;
  raisonSociale: string;
  ville: string | null;
  dejaAbonne: boolean;
  score: number;
};

export type DemandeAdmin = {
  id: string;
  idFormulaire: string | null;
  horodatage: string;
  nomContact: string;
  fonction: string | null;
  email: string;
  telephone: string | null;
  etablissementSaisi: string;
  siretSaisi: string | null;
  ville: string | null;
  besoin: string | null;
  statut: 'nouvelle' | 'rapprochee' | 'validee' | 'rejetee';
  correspondance: 'exacte' | 'candidats' | 'introuvable' | null;
  candidats: Candidat[];
  noteSiret: string | null;
  confiance: number | null; // 0-100 : confiance dans la meilleure suggestion
  suggestion: { refId: string; nom: string; ville: string | null; confiance: number } | null;
  alertes: string[]; // points à vérifier : doublon, SIRET faux, email d'un autre établissement...
};

export type CodeAcces = { code: string; expiresAt: string; email: string; etablissement: string };

export const listerDemandes = (vue: 'a_traiter' | 'traitees') =>
  api<DemandeAdmin[]>(`/admin/demandes-acces?vue=${vue}`);
export const validerDemande = (id: string, refId?: string) =>
  api<CodeAcces>(`/admin/demandes-acces/${id}/valider`, { method: 'POST', body: refId ? { refId } : {} });
export const rejeterDemande = (id: string) =>
  api<{ message: string }>(`/admin/demandes-acces/${id}/rejeter`, { method: 'POST', body: {} });
export const regenererCode = (id: string) =>
  api<CodeAcces>(`/admin/demandes-acces/${id}/regenerer-code`, { method: 'POST', body: {} });