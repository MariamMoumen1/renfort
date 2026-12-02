// CONFIANCE DU RAPPROCHEMENT (back-office, demandes d'accès).
// Pour une demande, on compare 5 indices avec chaque établissement du référentiel :
// SIRET, nom, ville, email, téléphone. Chaque indice qui correspond renforce la confiance ;
// chaque contradiction (ex. l'email appartient à un AUTRE établissement) la réduit et crée une alerte.
// Ce n'est pas un modèle entraîné : ce sont des règles de scoring simples, lisibles et expliquables.
// L'admin garde toujours la décision finale (aucune validation automatique).

export type DemandeLigne = {
  id: string;
  idFormulaire: string | null;
  etablissementSaisi: string;
  siretSaisi: string | null;
  ville: string | null;
  email: string;
  telephone: string | null;
};

export type RefLigne = {
  id: string;
  siret: string;
  raisonSociale: string;
  enseigne: string | null;
  ville: string | null;
  email: string | null;
  telephone: string | null;
};

const MOTS_VIDES = new Set(['le', 'la', 'les', 'l', 'du', 'de', 'des', 'd', 'et', 'au', 'aux', 'un', 'une', 'sarl', 'sas', 'sasu', 'eurl']);
const MESSAGERIES = new Set(['gmail', 'yahoo', 'hotmail', 'outlook', 'orange', 'free', 'wanadoo', 'sfr', 'live', 'icloud']);

const sansAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const mots = (s: string) => sansAccents(s).split(/[^a-z0-9]+/).filter((m) => m && !MOTS_VIDES.has(m));

// --- Ressemblance de deux noms (0 à 1) : mots communs ET lettres communes (pour tolérer les fautes de frappe)
function diceMots(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const B = new Set(b);
  const communs = new Set(a.filter((m) => B.has(m))).size;
  return (2 * communs) / (new Set(a).size + B.size);
}

function trigrammes(s: string): Set<string> {
  const t = new Set<string>();
  if (s.length < 3) return new Set(s ? [s] : []);
  for (let i = 0; i <= s.length - 3; i++) t.add(s.slice(i, i + 3));
  return t;
}

function diceLettres(a: string, b: string): number {
  const A = trigrammes(a);
  const B = trigrammes(b);
  if (A.size === 0 || B.size === 0) return 0;
  let communs = 0;
  A.forEach((g) => {
    if (B.has(g)) communs++;
  });
  return (2 * communs) / (A.size + B.size);
}

function similariteNom(saisi: string, r: RefLigne): number {
  const a = mots(saisi);
  return Math.max(
    ...[r.raisonSociale, r.enseigne ?? ''].map((nom) => {
      const b = mots(nom);
      return Math.max(diceMots(a, b), diceLettres(a.join(''), b.join('')));
    }),
  );
}

// --- Email et téléphone
const normEmail = (e: string) => sansAccents(e).trim();
const emailValide = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());
const domaine = (e: string) => {
  const d = normEmail(e).split('@')[1]?.split('.')[0] ?? '';
  return MESSAGERIES.has(d) ? '' : d;
};
function normTel(t: string | null): string | null {
  const n = (t ?? '').replace(/\D/g, '').replace(/^33/, '0');
  return /^0\d{9}$/.test(n) ? n : null;
}

export type Analyse = {
  confiance: number | null; // 0 à 100, ou null si aucun établissement ne ressemble
  suggestion: { refId: string; nom: string; ville: string | null; confiance: number } | null;
  alertes: string[];
};

export function analyserDemande(d: DemandeLigne, refs: RefLigne[], demandes: DemandeLigne[]): Analyse {
  const alertes: string[] = [];
  const siret = (d.siretSaisi ?? '').replace(/\s/g, '');
  const siretValide = /^\d{14}$/.test(siret);
  const refParSiret = siretValide ? refs.find((r) => r.siret === siret) : undefined;
  const email = emailValide(d.email) ? normEmail(d.email) : null;
  const tel = normTel(d.telephone);
  const villeD = d.ville ? sansAccents(d.ville).trim() : null;
  const refsEmail = email ? refs.filter((r) => r.email && normEmail(r.email) === email) : [];
  const refsTel = tel ? refs.filter((r) => normTel(r.telephone) === tel) : [];

  // Score d'un établissement du référentiel pour cette demande
  const noter = (r: RefLigne) => {
    const nom = similariteNom(d.etablissementSaisi, r);
    const siretOk = siretValide && r.siret === siret;
    const memeVille = !!villeD && !!r.ville && sansAccents(r.ville).trim() === villeD;
    const villeDiff = !!villeD && !!r.ville && !memeVille;
    const emailOk = !!email && !!r.email && (normEmail(r.email) === email || (domaine(r.email) !== '' && domaine(r.email) === domaine(d.email)));
    const telOk = !!tel && normTel(r.telephone) === tel;
    if (!siretOk && nom < 0.4 && !emailOk && !telOk) return null;

    // Indices qui renforcent (combinés : plus il y en a, plus on est sûr)
    const indices = [siretOk ? 0.85 : 0, nom >= 0.4 ? 0.7 * nom * nom : 0, memeVille ? 0.25 : 0, emailOk ? 0.6 : 0, telOk ? 0.6 : 0];
    let confiance = 1 - indices.reduce((reste, e) => reste * (1 - e), 1);

    // Contradictions qui réduisent
    const emailAutre = refsEmail.length > 0 && !refsEmail.some((x) => x.id === r.id);
    const telAutre = refsTel.length > 0 && !refsTel.some((x) => x.id === r.id);
    const siretAutre = !!refParSiret && refParSiret.id !== r.id;
    if (emailAutre) confiance *= 0.65;
    if (telAutre) confiance *= 0.65;
    if (siretAutre) confiance *= 0.5;
    if (nom < 0.25 && (siretOk || emailOk || telOk)) confiance *= 0.5;
    if (villeDiff) confiance *= 0.85;
    return { r, nom, siretOk, villeDiff, emailAutre, telAutre, siretAutre, confiance: Math.min(99, Math.round(confiance * 100)) };
  };

  let meilleur: NonNullable<ReturnType<typeof noter>> | null = null;
  for (const r of refs) {
    const n = noter(r);
    if (n && (!meilleur || n.confiance > meilleur.confiance)) meilleur = n;
  }

  // --- Alertes lisibles par l'admin
  if (d.siretSaisi && d.siretSaisi.trim() && !siretValide) alertes.push('SIRET invalide (14 chiffres attendus)');
  else if (siretValide && !refParSiret) alertes.push("Le SIRET saisi n'existe pas dans le référentiel");
  if (!email) alertes.push('Email invalide');
  if (d.telephone && !tel) alertes.push('Téléphone invalide');
  if (meilleur) {
    const nomRef = (r: RefLigne) => r.enseigne ?? r.raisonSociale;
    if (meilleur.emailAutre) alertes.push(`L'email correspond à un autre établissement : ${nomRef(refsEmail[0])}`);
    if (meilleur.telAutre) alertes.push(`Le téléphone correspond à un autre établissement : ${nomRef(refsTel[0])}`);
    if (meilleur.siretAutre && refParSiret) alertes.push(`Le SIRET saisi appartient à un autre établissement : ${nomRef(refParSiret)}`);
    if (meilleur.siretOk && meilleur.nom < 0.5) alertes.push("Le nom saisi diffère de l'établissement du SIRET");
    if (meilleur.siretOk && meilleur.villeDiff) alertes.push('La ville saisie diffère de celle du référentiel');
    if (meilleur.nom < 0.4) alertes.push("Le nom saisi ne ressemble pas à l'établissement suggéré (l'email ou le téléphone pointe vers lui)");
  }
  const doublons = demandes.filter(
    (x) => x.id !== d.id && ((siretValide && (x.siretSaisi ?? '').replace(/\s/g, '') === siret) || (!!email && emailValide(x.email) && normEmail(x.email) === email)),
  );
  if (doublons.length > 0) alertes.push(`Doublon probable de ${doublons.slice(0, 2).map((x) => x.idFormulaire ?? 'une autre demande').join(', ')}`);

  return {
    confiance: meilleur ? meilleur.confiance : null,
    suggestion: meilleur
      ? { refId: meilleur.r.id, nom: meilleur.r.enseigne ?? meilleur.r.raisonSociale, ville: meilleur.r.ville, confiance: meilleur.confiance }
      : null,
    alertes,
  };
}