// SERVICE FRONT "missions" : une fonction par route /missions et /candidatures de l'API.
import { api } from '../lib/api';

export type MissionLigne = {
  id: string;
  poste: string;
  service: { id: string; nom: string };
  startAt: string;
  endAt: string;
  tauxHoraire: number;
  nbPostes: number;
  statut: string;
  urgente: boolean;
  confirmes: number;
  nbCandidatures: number;
  nouvelles: number;
};

export type CandidatureLigne = {
  id: string;
  statut: string;
  extra: { prenom: string; nom: string; experience: number; ville: string | null; telephone: string | null };
};

export type DetailCandidatures = {
  mission: { id: string; poste: string; startAt: string; endAt: string; nbPostes: number; statut: string };
  candidatures: CandidatureLigne[];
};

export type PublicationMission = {
  serviceId: string;
  poste: string;
  debut: string;
  fin: string;
  tauxHoraire: number;
  nbPostes: number;
  description?: string;
};

export const listerMissions = () => api<MissionLigne[]>('/missions');
export const apercuExtras = (poste: string) =>
  api<{ nb: number }>(`/missions/apercu?poste=${encodeURIComponent(poste)}`);
export const publierMission = (donnees: PublicationMission) =>
  api<{ id: string; urgente: boolean }>('/missions', { body: donnees });
export const annulerMission = (id: string) =>
  api<{ message: string }>(`/missions/${id}/annulation`, { method: 'PATCH', body: {} });
export const listerCandidatures = (id: string) => api<DetailCandidatures>(`/missions/${id}/candidatures`);
export const deciderCandidature = (id: string, statut: 'envoyee' | 'shortlist' | 'confirmee' | 'refusee') =>
  api<{ statut: string; missionStatut: string }>(`/candidatures/${id}`, { method: 'PATCH', body: { statut } });
export const chargerDemo = () => api<{ message: string }>('/missions/demo', { body: {} });