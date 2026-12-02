// SERVICE FRONT "équipe" : une fonction par route /equipe de l'API (réservées au gérant).
import { api } from '../lib/api';

export type Membre = {
  id: string;
  email: string;
  role: 'gerant' | 'manager';
  permissions: string[];
  tousLesServices: boolean;
  services: { id: string; nom: string }[];
  actif: boolean;
  invitationExpire: string | null;
};

export type DroitsManager = { serviceIds: string[]; permissions: string[] };

export const listerEquipe = () => api<Membre[]>('/equipe');
export const inviterManager = (email: string, droits: DroitsManager) =>
  api<{ id: string; email: string; emailEnvoye: boolean }>('/equipe/managers', { body: { email, ...droits } });
export const modifierManager = (id: string, droits: DroitsManager) =>
  api<{ message: string }>(`/equipe/managers/${id}`, { method: 'PATCH', body: droits });
export const renvoyerInvitation = (id: string) =>
  api<{ message: string }>(`/equipe/managers/${id}/invitation`, { method: 'POST', body: {} });