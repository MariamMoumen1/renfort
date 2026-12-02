// Affichage des dates, heures, taux et statuts (heure de Paris, comme l'API).
const FUSEAU = 'Europe/Paris';

export const jourCourt = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: FUSEAU });

export const heure = (iso: string) =>
  new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: FUSEAU });

export const creneau = (debut: string, fin: string) => `${jourCourt(debut)} · ${heure(debut)}–${heure(fin)}`;

export const tauxFr = (t: number) => `${Number.isInteger(t) ? t : t.toFixed(2).replace('.', ',')} €/h`;

// "chef_de_rang" -> "Chef de rang"
export const libellePoste = (code: string) => {
  const t = code.replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const STATUT_CANDIDATURE: Record<string, string> = {
  envoyee: 'Envoyée',
  vue: 'Vue',
  shortlist: 'Shortlist',
  confirmee: 'Confirmée ✓',
  refusee: 'Refusée',
  annulee: 'Annulée',
};