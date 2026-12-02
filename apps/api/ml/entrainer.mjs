// ENTRAÎNEMENT du modèle de score extra <-> mission (JavaScript pur : aucune bibliothèque à installer).
// Lancer depuis la racine du projet :  node apps/api/ml/entrainer.mjs
//
// Ce que fait ce script, en 4 étapes :
//   1) lit les extras, les missions et les villes (dossier data/)
//   2) fabrique des "paires" extra + mission avec des indicateurs (distance, expérience, marge de dispo...)
//   3) simule un historique "venu / pas venu" (on n'a pas de vraies données passées)
//   4) entraîne une régression logistique et écrit ses poids dans
//      apps/api/src/scoring/modele-score.json  -> c'est ce fichier que l'API NestJS lit pour noter les extras.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = resolve(ICI, '..', '..', '..');
const DATA = join(RACINE, 'data');
const SORTIE_MODELE = join(RACINE, 'apps', 'api', 'src', 'scoring', 'modele-score.json');
const SORTIE_PAIRES = join(ICI, 'paires_apprentissage.csv');

// Les indicateurs (dans cet ordre précis : l'API doit utiliser le même)
const INDICATEURS = ['distance_km', 'marge_rayon', 'experience_annees', 'marge_dispo_h', 'nb_postes'];
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

const lireJson = (nom) => JSON.parse(readFileSync(join(DATA, nom), 'utf8').replace(/^\uFEFF/, ''));

// 'Écully ' -> 'ecully' : pour retrouver une ville même mal écrite
const normaliser = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

// Distance à vol d'oiseau entre deux points GPS (Haversine, comme la règle RM-02)
function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = (x) => (x * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Retourne null si les disponibilités de l'extra ne couvrent pas la mission,
// sinon la marge en heures (temps libre en plus autour de la mission, plafonné à 6 h).
// Les heures sont lues "telles quelles" (heure locale de la mission), sans conversion.
function margeDeDispo(extra, debut, fin) {
  const jourIndex = (d) => (d.getUTCDay() + 6) % 7; // lundi = 0
  const segments = [];
  let courant = new Date(debut);
  while (courant < fin) {
    const minuit = new Date(Date.UTC(courant.getUTCFullYear(), courant.getUTCMonth(), courant.getUTCDate() + 1));
    const bout = fin < minuit ? fin : minuit;
    const debutMin = courant.getUTCHours() * 60 + courant.getUTCMinutes();
    const finMin = bout.getTime() === minuit.getTime() ? 1440 : bout.getUTCHours() * 60 + bout.getUTCMinutes();
    segments.push([JOURS[jourIndex(courant)], debutMin, finMin]);
    courant = bout;
  }
  let marge = 0;
  for (const [jour, d, f] of segments) {
    const c = (extra.disponibilites_hebdo ?? []).find((x) => x.jour === jour && minutes(x.debut) <= d && f <= minutes(x.fin));
    if (!c) return null;
    marge += d - minutes(c.debut) + (minutes(c.fin) - f);
  }
  return Math.min(marge / 60, 6);
}

function construirePaires() {
  const extras = lireJson('extras_seed.json').extras;
  const missions = lireJson('missions_seed.json').missions;
  const villes = new Map(lireJson('referentiel_villes.json').map((v) => [normaliser(v.ville), v]));
  const etabs = new Map();
  const lignes = readFileSync(join(DATA, 'etablissements.csv'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const entete = lignes[0].split(';');
  for (const l of lignes.slice(1)) {
    const c = l.split(';');
    etabs.set(c[entete.indexOf('siret')], { ville: c[entete.indexOf('ville')] });
  }

  const paires = [];
  let ignorees = 0;
  for (const m of missions) {
    // Anomalies volontaires dans les données : on ignore ce qui est inexploitable
    const etab = etabs.get(String(m.siret_etablissement));
    const villeM = etab ? villes.get(normaliser(etab.ville)) : undefined;
    const debut = new Date(`${m.debut}Z`);
    const fin = new Date(`${m.fin}Z`);
    if (!villeM || isNaN(debut) || isNaN(fin) || fin <= debut) {
      ignorees++;
      continue;
    }
    for (const e of extras) {
      const villeE = villes.get(normaliser(e.ville));
      if (!villeE || e.statut !== 'actif') continue;
      const marge = margeDeDispo(e, debut, fin);
      if (marge === null) continue; // dispo non couverte = pas compatible
      const d = distanceKm(villeE.lat, villeE.lon, villeM.lat, villeM.lon);
      const rayon = Math.max(e.rayon_km || 1, 1);
      paires.push({
        extra: e.ref,
        mission: m.ref,
        distance_km: +d.toFixed(2),
        marge_rayon: +Math.max(0, (rayon - d) / rayon).toFixed(3),
        experience_annees: Math.min(e.experience_annees || 0, 15),
        marge_dispo_h: +marge.toFixed(2),
        nb_postes: (e.postes ?? []).length,
      });
    }
  }
  console.log(`${extras.length} extras, ${missions.length} missions -> ${paires.length} paires exploitables (${ignorees} missions ignorées)`);
  return paires;
}

// Générateur de hasard reproductible (même graine = mêmes résultats à chaque lancement)
function hasard(graine) {
  let a = graine;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const sigmoide = (z) => 1 / (1 + Math.exp(-z));

// Pas d'historique réel : on SIMULE "l'extra est venu et a bien travaillé" avec une règle réaliste + du hasard.
// Plus l'extra est proche, expérimenté et disponible largement, plus il a de chances de venir.
function simulerHistorique(paires, n = 4000) {
  const rnd = hasard(42);
  const X = [], y = [];
  for (let i = 0; i < n; i++) {
    const p = paires[Math.floor(rnd() * paires.length)]; // paires tirées au hasard (avec remise)
    const z = 1.2 - 0.12 * p.distance_km + 1.0 * p.marge_rayon + 0.22 * p.experience_annees +
      0.25 * p.marge_dispo_h + 0.15 * p.nb_postes + 0.8 * gauss(rnd); // + le hasard de la vraie vie
    X.push(INDICATEURS.map((k) => p[k]));
    y.push(rnd() < sigmoide(z) ? 1 : 0);
  }
  return { X, y };
}

// Régression logistique : on ajuste les poids petit à petit pour réduire l'erreur (descente de gradient)
function entrainer(X, y) {
  const n = X.length, k = X[0].length;
  const moy = Array.from({ length: k }, (_, j) => X.reduce((s, r) => s + r[j], 0) / n);
  const ecart = Array.from({ length: k }, (_, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - moy[j]) ** 2, 0) / n) || 1);
  const Z = X.map((r) => r.map((v, j) => (v - moy[j]) / ecart[j])); // indicateurs centrés/réduits
  const w = new Array(k).fill(0);
  let b = 0;
  for (let tour = 0; tour < 3000; tour++) {
    const gw = new Array(k).fill(0);
    let gb = 0;
    for (let i = 0; i < n; i++) {
      const erreur = sigmoide(b + Z[i].reduce((s, v, j) => s + v * w[j], 0)) - y[i];
      for (let j = 0; j < k; j++) gw[j] += erreur * Z[i][j];
      gb += erreur;
    }
    for (let j = 0; j < k; j++) w[j] -= (0.3 * (gw[j] / n + 0.001 * w[j]));
    b -= 0.3 * (gb / n);
  }
  // On "dé-normalise" pour que l'API calcule directement avec les valeurs brutes :
  //   z = biais + somme(poids * indicateur)    puis    score = 100 * sigmoide(z)
  const poids = w.map((v, j) => v / ecart[j]);
  const biais = b - poids.reduce((s, v, j) => s + v * moy[j], 0);
  return { poids, biais };
}

// AUC : probabilité qu'un "venu" reçoive une meilleure note qu'un "pas venu" (0,5 = hasard, 1 = parfait)
function auc(scores, y) {
  const idx = scores.map((s, i) => [s, y[i]]).sort((a, b) => a[0] - b[0]);
  let rangPos = 0, nPos = 0;
  idx.forEach(([, c], i) => { if (c === 1) { rangPos += i + 1; nPos++; } });
  const nNeg = idx.length - nPos;
  return (rangPos - (nPos * (nPos + 1)) / 2) / (nPos * nNeg);
}

function main() {
  const paires = construirePaires();
  if (paires.length < 10) throw new Error('Pas assez de paires : vérifiez le dossier data/.');

  const csv = [Object.keys(paires[0]).join(';'), ...paires.map((p) => Object.values(p).join(';'))].join('\n');
  writeFileSync(SORTIE_PAIRES, csv, 'utf8');
  console.log('Paires écrites (à ouvrir dans Excel) :', SORTIE_PAIRES);

  const { X, y } = simulerHistorique(paires);
  const coupe = Math.floor(X.length * 0.75); // 75 % pour apprendre, 25 % gardés de côté pour tester
  const { poids, biais } = entrainer(X.slice(0, coupe), y.slice(0, coupe));
  const note = (v) => sigmoide(biais + v.reduce((s, x, j) => s + x * poids[j], 0));
  const sTest = X.slice(coupe).map(note), yTest = y.slice(coupe);
  const precision = sTest.filter((s, i) => (s >= 0.5 ? 1 : 0) === yTest[i]).length / yTest.length;
  const aire = auc(sTest, yTest);
  console.log(`Qualité sur les exemples gardés de côté : précision ${(precision * 100).toFixed(0)} %, AUC ${aire.toFixed(2)}`);

  const sortie = {
    description: 'Régression logistique entraînée par apps/api/ml/entrainer.mjs sur un historique SIMULÉ.',
    indicateurs: INDICATEURS,
    poids: poids.map((p) => +p.toFixed(5)),
    biais: +biais.toFixed(5),
    qualite: { precision: +precision.toFixed(3), auc: +aire.toFixed(3) },
  };
  mkdirSync(dirname(SORTIE_MODELE), { recursive: true });
  writeFileSync(SORTIE_MODELE, JSON.stringify(sortie, null, 2), 'utf8');
  console.log('Modèle écrit :', SORTIE_MODELE);
  console.log('Importance de chaque indicateur (poids) :');
  INDICATEURS.forEach((nom, j) => console.log(`   ${nom.padEnd(20)} ${sortie.poids[j] >= 0 ? '+' : ''}${sortie.poids[j].toFixed(3)}`));

  console.log('\nExemples de notes (0-100) :');
  const rnd = hasard(3);
  for (let i = 0; i < 4; i++) {
    const p = paires[Math.floor(rnd() * paires.length)];
    const s = note(INDICATEURS.map((k) => p[k]));
    console.log(`   ${p.extra} x ${p.mission}  distance ${p.distance_km.toFixed(1).padStart(5)} km, exp ${p.experience_annees} ans -> note ${Math.round(s * 100)}/100`);
  }
}
main();