// Postes et taux plancher (maquette C : "≥ plancher du poste").
// Mêmes valeurs que apps/api/src/common/postes.ts.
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

export const libellePoste = (code: string) => POSTES.find((p) => p.code === code)?.libelle ?? code;