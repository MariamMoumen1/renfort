// SERVICE FRONT "recherche d'extras" : une fonction par route /recherche-extras de l'API.
import { api } from '../lib/api';

export type Filtres = { poste: string; ville: string; jour: string; debut: string; fin: string };

export type ExtraTrouve = {
  id: string;
  prenom: string;
  nom: string;
  postes: string[];
  experience: number;
  ville: string | null;
  rayonKm: number;
  distanceKm: number | null;
  score: number | null; // note 0-100 (null si aucune ville n'est choisie)
  disponibilites: { jour: string; debut: string; fin: string }[];
};

export type Referentiels = { postes: { code: string; libelle: string }[]; villes: string[] };

export const listerReferentiels = () => api<Referentiels>('/recherche-extras/referentiels');

export function rechercherExtras(filtres: Filtres) {
  const q = new URLSearchParams();
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur) q.set(cle, valeur);
  });
  const texte = q.toString();
  return api<{ total: number; extras: ExtraTrouve[] }>(`/recherche-extras${texte ? `?${texte}` : ''}`);
}