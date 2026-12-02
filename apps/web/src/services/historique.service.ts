// SERVICE FRONT "historique" : une fonction par route /historique de l'API.
import { api } from '../lib/api';

export type MissionHistorique = {
  id: string;
  poste: string;
  service: string;
  startAt: string;
  endAt: string;
  nbPostes: number;
  nbConfirmes: number;
  tauxHoraire: number;
  urgente: boolean;
  statut: 'terminee' | 'annulee';
  extras: string[];
};

export function listerHistorique(du: string, au: string) {
  const q = new URLSearchParams();
  if (du) q.set('du', du);
  if (au) q.set('au', au);
  const texte = q.toString();
  return api<MissionHistorique[]>(`/historique${texte ? `?${texte}` : ''}`);
}