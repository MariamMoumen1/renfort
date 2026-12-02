// Postes autorisés et taux horaire plancher (référentiel_postes.json, règle RM-06).
export const POSTES = [
  { code: 'serveur', libelle: 'Serveur / Serveuse', plancher: 12.5 },
  { code: 'chef_de_rang', libelle: 'Chef de rang', plancher: 13.5 },
  { code: 'commis_cuisine', libelle: 'Commis de cuisine', plancher: 12.5 },
  { code: 'cuisinier', libelle: 'Cuisinier / Cuisinière', plancher: 14.0 },
  { code: 'plongeur', libelle: 'Plongeur / Plongeuse', plancher: 12.0 },
  { code: 'barman', libelle: 'Barman / Barmaid', plancher: 13.0 },
  { code: 'receptionniste', libelle: 'Réceptionniste', plancher: 13.0 },
  { code: 'veilleur_nuit', libelle: 'Veilleur de nuit', plancher: 13.0 },
  { code: 'femme_chambre', libelle: 'Valet / Femme de chambre', plancher: 12.2 },
  { code: 'maitre_hotel', libelle: "Maître d'hôtel", plancher: 15.5 },
  { code: 'runner', libelle: 'Runner', plancher: 12.0 },
  { code: 'traiteur_service', libelle: 'Serveur événementiel traiteur', plancher: 13.0 },
] as const;

export const CODES_POSTES = POSTES.map((p) => p.code);
export const plancherDe = (code: string) => POSTES.find((p) => p.code === code)?.plancher;