// SERVICE FRONT "back-office" : Import CSV, Référentiel, Journal d'audit (routes /admin/... de l'API).
import { api } from '../lib/api';

export type LigneRapport = { ligne: number; cle: string; probleme: string; traitement: string };
export type SectionRapport = {
  fichier: string;
  lignes: number;
  importees: number;
  doublons: number;
  rejetees: number;
  corrigees?: number;
  avertissements: number;
  detail: Record<string, LigneRapport[]>;
};
export type RapportImport = {
  date: string;
  simulation: boolean;
  etablissements: SectionRapport;
  demandes: SectionRapport;
};

export type LigneReferentiel = {
  id: string;
  siret: string;
  nom: string;
  raisonSociale: string;
  type: string | null;
  ville: string | null;
  codePostal: string | null;
  email: string | null;
  telephone: string | null;
  abonne: boolean;
};
export type PageReferentiel = { total: number; page: number; taillePage: number; lignes: LigneReferentiel[] };

export type LigneJournal = { id: string; date: string; utilisateur: string | null; action: string; ressource: string | null };
export type PageJournal = { total: number; page: number; taillePage: number; actions: string[]; lignes: LigneJournal[] };

export const chargerRapportImport = () => api<RapportImport>('/admin/import/rapport');

export const listerReferentiel = (page: number, q: string, abonne: string) => {
  const p = new URLSearchParams({ page: String(page) });
  if (q) p.set('q', q);
  if (abonne) p.set('abonne', abonne);
  return api<PageReferentiel>(`/admin/referentiel?${p.toString()}`);
};

export const listerJournal = (page: number, action: string) => {
  const p = new URLSearchParams({ page: String(page) });
  if (action) p.set('action', action);
  return api<PageJournal>(`/admin/journal?${p.toString()}`);
};