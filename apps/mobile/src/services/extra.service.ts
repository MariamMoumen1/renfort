// SERVICE "extra" : une fonction par route /extras/* de l'API (et la candidature).
// Chaque fonction reçoit "appeler" (appel avec jeton, fourni par useSession()).
import { Platform } from 'react-native';
import type { useSession } from '../lib/session';

export type Appeler = ReturnType<typeof useSession>['appeler'];

export type ProfilExtra = {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  telephone: string | null;
  postes: string[];
  experience: number;
  ville: string | null;
  rayonKm: number;
  noteMoyenne: number | null;
  profilComplet: boolean;
};

export type Referentiels = { postes: { code: string; libelle: string }[]; villes: string[] };
export type Creneau = { jour: string; debut: string; fin: string };

export type MissionListe = {
  id: string;
  poste: string;
  etablissement: string;
  ville: string | null;
  distanceKm: number | null;
  startAt: string;
  endAt: string;
  tauxHoraire: number;
  nbPostes: number;
  urgente: boolean;
  candidature: string | null;
};

export type MissionDetail = {
  id: string;
  poste: string;
  etablissement: string;
  ville: string | null;
  distanceKm: number | null;
  startAt: string;
  endAt: string;
  tauxHoraire: number;
  nbPostes: number;
  urgente: boolean;
  description: string | null;
  statut: string;
  adresse: string | null;
  candidature: { id: string; statut: string } | null;
  peutPostuler: boolean;
  raison: string | null;
};

export type CandidatureExtra = {
  id: string;
  statut: string;
  createdAt: string;
  adresse: string | null;
  mission: {
    id: string;
    poste: string;
    etablissement: string;
    ville: string | null;
    startAt: string;
    endAt: string;
    tauxHoraire: number;
    statut: string;
  };
};

export const lireReferentiels = (a: Appeler) => a<Referentiels>('/extras/referentiels');
export const lireProfil = (a: Appeler) => a<ProfilExtra>('/extras/me');
export const majProfil = (
  a: Appeler,
  d: { postes: string[]; experience: number; ville: string; rayonKm: number; telephone: string },
) => a<ProfilExtra>('/extras/me', { method: 'PATCH', body: d });

export const lireDisponibilites = (a: Appeler) => a<{ creneaux: Creneau[] }>('/extras/me/disponibilites');
export const remplacerDisponibilites = (a: Appeler, creneaux: Creneau[]) =>
  a<{ creneaux: Creneau[] }>('/extras/me/disponibilites', { method: 'PUT', body: { creneaux } });

export const listerMissions = (a: Appeler, cursor?: string) =>
  a<{ data: MissionListe[]; nextCursor: string | null }>(
    `/extras/me/missions-compatibles${cursor ? `?cursor=${cursor}` : ''}`,
  );
export const lireMission = (a: Appeler, id: string) => a<MissionDetail>(`/extras/me/missions/${id}`);
export const postuler = (a: Appeler, id: string) =>
  a<{ id: string; statut: string }>(`/missions/${id}/candidatures`, { method: 'POST', body: {} });
export const listerCandidatures = (a: Appeler) => a<CandidatureExtra[]>('/extras/me/candidatures');
// PHOTO DE PROFIL : envoi (multipart, champ "photo") et suppression. L'image est ensuite servie par
// GET /extras/photo/<id> et s'affiche aussi dans "Rechercher des extras" sur la plateforme web.
export async function envoyerPhoto(a: Appeler, uri: string, mime?: string | null) {
  const type = mime && mime.startsWith('image/') ? mime : 'image/jpeg';
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('photo', blob, `photo.${ext}`);
  } else {
    form.append('photo', { uri, name: `photo.${ext}`, type } as unknown as Blob);
  }
  return a<{ photoUrl: string }>('/extras/me/photo', { method: 'POST', body: form });
}
export const retirerPhoto = (a: Appeler) => a<unknown>('/extras/me/photo', { method: 'DELETE' });