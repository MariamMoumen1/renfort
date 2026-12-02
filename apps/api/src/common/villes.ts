// Villes couvertes (referentiel_villes.json) : sert à calculer la distance à vol d'oiseau (RM-02).
export type Ville = { nom: string; lat: number; lon: number };

export const VILLES: Ville[] = [
  { nom: 'Lyon', lat: 45.764, lon: 4.8357 },
  { nom: 'Villeurbanne', lat: 45.7719, lon: 4.8902 },
  { nom: 'Caluire-et-Cuire', lat: 45.7953, lon: 4.8466 },
  { nom: 'Vénissieux', lat: 45.6975, lon: 4.8867 },
  { nom: 'Bron', lat: 45.7386, lon: 4.9136 },
  { nom: 'Écully', lat: 45.7744, lon: 4.7775 },
  { nom: 'Oullins', lat: 45.7146, lon: 4.8075 },
  { nom: 'Saint-Priest', lat: 45.696, lon: 4.944 },
  { nom: 'Tassin-la-Demi-Lune', lat: 45.7636, lon: 4.78 },
  { nom: 'Vaulx-en-Velin', lat: 45.7781, lon: 4.9225 },
  { nom: 'Givors', lat: 45.5906, lon: 4.7689 },
  { nom: 'Villefranche-sur-Saône', lat: 45.9899, lon: 4.7186 },
  { nom: 'Neuville-sur-Saône', lat: 45.8762, lon: 4.8411 },
  { nom: 'Meyzieu', lat: 45.7667, lon: 5.0036 },
];

// "Écully" et "ecully" doivent être reconnus comme la même ville
const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function trouverVille(nom?: string | null): Ville | undefined {
  if (!nom) return undefined;
  const n = norm(nom);
  return VILLES.find((v) => norm(v.nom) === n);
}

// Formule de haversine : distance en km entre deux points GPS
export function distanceKm(a: Ville, b: Ville): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}