// Importe les extras (data/extras_seed.json) puis leurs disponibilités.
// Lancer :  npm run import:dispo      (relançable : extras mis à jour par email, créneaux remplacés, jamais de doublons)
import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

const DATA_DIR = path.resolve(__dirname, '../../../data');
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOUR_SUIVANT: Record<string, string> = {
  lundi: 'mardi', mardi: 'mercredi', mercredi: 'jeudi', jeudi: 'vendredi',
  vendredi: 'samedi', samedi: 'dimanche', dimanche: 'lundi',
};
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const lire = (f: string) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8'));

async function main() {
  const prisma = new PrismaClient();
  const { extras } = lire('extras_seed.json');
  const postesOk = new Set<string>(lire('referentiel_postes.json').postes.map((p: { code: string }) => p.code));
  const villesOk = new Set<string>(lire('referentiel_villes.json').map((v: { ville: string }) => norm(v.ville)));

  const vus = new Map<string, string>();
  const limiteMajeur = new Date();
  limiteMajeur.setUTCFullYear(limiteMajeur.getUTCFullYear() - 18);

  let importes = 0, rejetes = 0, doublons = 0, avertissements = 0, creneaux = 0, creneauxNuit = 0, creneauxIgnores = 0;

  for (const x of extras) {
    const email = String(x.email ?? '').trim().toLowerCase();

    // Erreurs bloquantes -> rejetée
    if (!EMAIL_OK.test(email)) { rejetes++; console.log(`  ${x.ref} email invalide "${x.email}" -> rejeté`); continue; }
    const naissance = new Date(`${x.date_naissance}T00:00:00Z`);
    if (isNaN(naissance.getTime()) || naissance > limiteMajeur) {
      rejetes++; console.log(`  ${x.ref} mineur ou date de naissance invalide "${x.date_naissance}" -> rejeté (extras majeurs uniquement)`); continue;
    }
    if (!villesOk.has(norm(String(x.ville ?? '')))) {
      rejetes++; console.log(`  ${x.ref} ville hors référentiel "${x.ville}" -> rejeté`); continue;
    }

    // Postes : on retire ceux qui sont hors référentiel
    const postes: string[] = (x.postes ?? []).filter((p: string) => postesOk.has(p));
    const retires = (x.postes ?? []).filter((p: string) => !postesOk.has(p));
    if (retires.length) { avertissements++; console.log(`  ${x.ref} poste(s) hors référentiel ${JSON.stringify(retires)} -> retiré(s)`); }
    if (postes.length === 0) { rejetes++; console.log(`  ${x.ref} aucun poste valide -> rejeté`); continue; }

    // Doublon d'email : on garde la 1re ligne
    const premier = vus.get(email);
    if (premier) { doublons++; console.log(`  ${x.ref} même email que ${premier} -> ignoré (1re occurrence conservée)`); continue; }
    vus.set(email, x.ref);

    let rayonKm = x.rayon_km;
    if (!Number.isInteger(rayonKm) || rayonKm <= 0) {
      avertissements++; console.log(`  ${x.ref} rayon invalide ${rayonKm} -> importé avec 10 km par défaut`);
      rayonKm = 10;
    }
    const experience = Number.isInteger(x.experience_annees) && x.experience_annees >= 0 ? x.experience_annees : 0;

    const data = {
      prenom: x.prenom,
      nom: x.nom,
      telephone: x.telephone || null,
      postes,
      experience,
      ville: x.ville,
      rayonKm,
    };
    const extra = await prisma.extra.upsert({ where: { email }, create: { email, ...data }, update: data });

    // Disponibilités : un créneau de nuit (17:00-01:00) est coupé en deux jours
    const valides: { extraId: string; jour: string; debut: string; fin: string }[] = [];
    for (const d of x.disponibilites_hebdo ?? []) {
      const jour = String(d.jour).toLowerCase();
      if (!JOURS.includes(jour) || !HEURE.test(d.debut) || !HEURE.test(d.fin) || d.debut === d.fin) {
        creneauxIgnores++; console.log(`  ${x.ref} créneau invalide ${JSON.stringify(d)} -> ignoré`); continue;
      }
      if (d.debut < d.fin) {
        valides.push({ extraId: extra.id, jour, debut: d.debut, fin: d.fin });
      } else {
        creneauxNuit++;
        valides.push({ extraId: extra.id, jour, debut: d.debut, fin: '24:00' });
        if (d.fin !== '00:00') valides.push({ extraId: extra.id, jour: JOUR_SUIVANT[jour], debut: '00:00', fin: d.fin });
      }
    }
    await prisma.$transaction([
      prisma.disponibilite.deleteMany({ where: { extraId: extra.id } }),
      prisma.disponibilite.createMany({ data: valides }),
    ]);
    importes++;
    creneaux += valides.length;
  }

  console.log(
    `\n${extras.length} extras · ${importes} importés · ${doublons} doublons · ${rejetes} rejetés · ${avertissements} avertissements` +
      `\n${creneaux} créneaux enregistrés (dont ${creneauxNuit} de nuit coupés à minuit) · ${creneauxIgnores} ignorés`,
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});