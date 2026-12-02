// SERVICE FRONT "services" : une fonction par route /services de l'API.
import { api } from '../lib/api';

export type ServiceEtab = { id: string; nom: string; nbMissions: number; nbManagers: number };

export const listerServices = () => api<ServiceEtab[]>('/services');
export const creerService = (nom: string) => api<ServiceEtab>('/services', { body: { nom } });
export const supprimerService = (id: string) => api<{ message: string }>(`/services/${id}`, { method: 'DELETE' });