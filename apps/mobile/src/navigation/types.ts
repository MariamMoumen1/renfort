// Écrans de la partie "pas encore connecté" et de la partie "connecté", avec leurs paramètres.
export type AuthParams = {
  Connexion: undefined;
  Inscription: undefined;
  VerifierCode: { email: string };
};

export type AppParams = {
  Onglets: undefined;
  DetailMission: { id: string };
};