// Petits formats d'affichage partagés (maquette B : "06/12 18:00–00:00", "Ouverte · urgente").
import type { MissionLigne } from '../../services/missions.service';

export function creneau(debut: string, fin: string): string {
  const d = new Date(debut);
  const f = new Date(fin);
  const date = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  const heure = (x: Date) => x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${date} ${heure(d)}–${heure(f)}`;
}

export function jourMois(debut: string): string {
  return new Date(debut).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

const LIBELLES: Record<string, string> = {
  ouverte: 'Ouverte',
  pourvue: 'Pourvue',
  annulee: 'Annulée',
  terminee: 'Terminée',
};

export function libelleStatut(m: Pick<MissionLigne, 'statut' | 'urgente'>): string {
  const base = LIBELLES[m.statut] ?? m.statut;
  return m.urgente && m.statut === 'ouverte' ? `${base} · urgente` : base;
}