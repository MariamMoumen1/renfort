// Import des CSV : etablissements.csv + demandes_acces.csv
// Lancer :  npm run import -- --dry-run   (simulation, n'écrit rien en base)
//           npm run import                (import réel, relançable sans doublons)

import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

const DRY_RUN = process.argv.includes('--dry-run');
const DATA_DIR = path.resolve(__dirname, '../../../data');
const REPORT_DIR = path.resolve(__dirname, '../reports');

// ---------- Outils ----------
type Row = Record<string, string>;
type Ligne = { ligne: number; cle: string; probleme: string; traitement: string };

function lireCsv(fichier: string): Row[] {
  const contenu = fs.readFileSync(path.join(DATA_DIR, fichier), 'utf-8');
  return parse(contenu, {
    columns: true, delimiter: ';', bom: true, trim: true, skip_empty_lines: true,
  }) as Row[];
}

// "Écully" -> "ecully" ; "LYON" -> "lyon" ; "Lyon 3e" -> "lyon"
function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\s+\d+\s*(er|e|eme|ème)?$/i, '').replace(/\s+/g, ' ').trim();
}

const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function normaliserTel(tel: string): string | null {
  let d = tel.replace(/\D/g, '');
  if (d.startsWith('33') && d.length === 11) d = '0' + d.slice(2);
  if (!/^0\d{9}$/.test(d)) return null;
  return d.replace(/(\d{2})(?=\d)/g, '$1 ');
}

function normaliserDate(s: string): Date | null {
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`);
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return new Date(`${m[3]}-${m[2]}-${m[1]}T00:00:00Z`);
  return null;
}

// ---------- 1. Établissements ----------
async function importEtablissements(prisma: any) {
  const rows = lireCsv('etablissements.csv');
  const villes: { ville: string }[] = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'referentiel_villes.json'), 'utf-8'),
  );
  const villesRef = new Map(villes.map((v) => [norm(v.ville), v.ville]));

  const rejetees: Ligne[] = [];
  const corrigees: Ligne[] = [];
  const avertissements: Ligne[] = [];
  const doublons: Ligne[] = [];
  const vus = new Map<string, Row>();
  let importees = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const ligne = i + 2; // +1 en-tête, +1 car les lignes commencent à 1
    const siret = r.siret.replace(/\s/g, '');
    const cle = siret || `(ligne ${ligne})`;

    // Erreurs bloquantes -> quarantaine (rapport seulement)
    if (!/^\d{14}$/.test(siret)) {
      rejetees.push({ ligne, cle, probleme: `SIRET invalide "${r.siret}" (14 chiffres attendus)`, traitement: 'rejetée (quarantaine)' });
      continue;
    }
    if (!r.raison_sociale) {
      rejetees.push({ ligne, cle, probleme: 'raison sociale vide', traitement: 'rejetée (quarantaine)' });
      continue;
    }
    if (!/^\d{5}$/.test(r.code_postal)) {
      rejetees.push({ ligne, cle, probleme: `code postal invalide "${r.code_postal}"`, traitement: 'rejetée (quarantaine)' });
      continue;
    }
    const villeCanon = villesRef.get(norm(r.ville));
    if (!villeCanon) {
      rejetees.push({ ligne, cle, probleme: `ville hors référentiel "${r.ville}"`, traitement: 'rejetée (quarantaine)' });
      continue;
    }

    // Doublon de SIRET : on garde la 1re ligne
    const premier = vus.get(siret);
    if (premier) {
      const diff = ['raison_sociale', 'enseigne', 'adresse', 'code_postal', 'ville', 'email', 'telephone']
        .filter((k) => (premier as Row)[k] !== r[k]);
      doublons.push({
        ligne, cle,
        probleme: diff.length ? `SIRET déjà vu, champs différents : ${diff.join(', ')}` : 'SIRET déjà vu, ligne identique',
        traitement: 'ignorée (1re occurrence conservée)',
      });
      continue;
    }
    vus.set(siret, r);

    // Corrections automatiques
    if (villeCanon !== r.ville) {
      corrigees.push({ ligne, cle, probleme: `ville "${r.ville}"`, traitement: `corrigée en "${villeCanon}"` });
    }

    let telephone: string | null = null;
    if (r.telephone) {
      telephone = normaliserTel(r.telephone);
      if (!telephone) {
        avertissements.push({ ligne, cle, probleme: `téléphone inexploitable "${r.telephone}"`, traitement: 'importée, téléphone vidé' });
      } else if (telephone !== r.telephone) {
        corrigees.push({ ligne, cle, probleme: `téléphone "${r.telephone}"`, traitement: `normalisé en "${telephone}"` });
      }
    }

    let email: string | null = r.email || null;
    if (!email) {
      avertissements.push({ ligne, cle, probleme: 'email manquant', traitement: 'importée, email vide' });
    } else if (!EMAIL_OK.test(email)) {
      avertissements.push({ ligne, cle, probleme: `email invalide "${email}"`, traitement: 'importée, email vidé' });
      email = null;
    }

    let dateCreation: Date | null = null;
    if (r.date_creation) {
      dateCreation = normaliserDate(r.date_creation);
      if (!dateCreation) {
        avertissements.push({ ligne, cle, probleme: `date invalide "${r.date_creation}"`, traitement: 'importée, date vide' });
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date_creation)) {
        corrigees.push({ ligne, cle, probleme: `date "${r.date_creation}"`, traitement: 'convertie au format AAAA-MM-JJ' });
      }
    }

    const data = {
      raisonSociale: r.raison_sociale,
      enseigne: r.enseigne || null,
      type: r.type || null,
      adresse: r.adresse || null,
      codePostal: r.code_postal,
      ville: villeCanon,
      email,
      telephone,
      dateCreation,
    };

    if (!DRY_RUN) {
      await prisma.etablissementRef.upsert({
        where: { siret },
        create: { siret, ...data },
        update: data,
      });
    }
    importees++;
  }

  return {
    fichier: 'etablissements.csv',
    lignes: rows.length,
    importees,
    doublons: doublons.length,
    rejetees: rejetees.length,
    corrigees: corrigees.length,
    avertissements: avertissements.length,
    detail: { rejetees, doublons, corrigees, avertissements },
  };
}

// ---------- 2. Demandes d'accès ----------
async function importDemandes(prisma: any) {
  const rows = lireCsv('demandes_acces.csv');
  const rejetees: Ligne[] = [];
  const doublons: Ligne[] = [];
  const avertissements: Ligne[] = [];
  const vus = new Map<string, string>();
  let importees = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const ligne = i + 2;
    const cle = r.id_formulaire;

    if (!EMAIL_OK.test(r.email)) {
      rejetees.push({ ligne, cle, probleme: `email invalide "${r.email}"`, traitement: 'rejetée (quarantaine) : on ne peut pas recontacter' });
      continue;
    }

    const siret = r.siret_saisi.replace(/\s/g, '') || null;
    const empreinte = [r.email.toLowerCase(), norm(r.etablissement_saisi), siret ?? ''].join('|');
    const deja = vus.get(empreinte);
    if (deja) {
      doublons.push({ ligne, cle, probleme: `même demande que ${deja} (email + établissement + SIRET)`, traitement: 'ignorée (1re occurrence conservée)' });
      continue;
    }
    vus.set(empreinte, cle);

    if (!siret) {
      avertissements.push({ ligne, cle, probleme: 'SIRET non saisi', traitement: 'importée, rapprochement par nom + ville' });
    } else if (!/^\d{14}$/.test(siret)) {
      avertissements.push({ ligne, cle, probleme: `SIRET saisi invalide "${siret}"`, traitement: 'importée, rapprochement par nom + ville' });
    }

    const data = {
      horodatage: new Date(r.horodatage.replace(' ', 'T') + 'Z'),
      nomContact: r.nom_contact,
      fonction: r.fonction || null,
      email: r.email.toLowerCase(),
      telephone: r.telephone || null,
      etablissementSaisi: r.etablissement_saisi,
      siretSaisi: siret,
      ville: r.ville || null,
      besoin: r.besoin || null,
      nbExtrasMois: r.nb_extras_mois ? parseInt(r.nb_extras_mois, 10) : null,
    };

    if (!DRY_RUN) {
      await prisma.demandeAcces.upsert({
        where: { idFormulaire: cle },
        create: { idFormulaire: cle, ...data },
        update: data,
      });
    }
    importees++;
  }

  return {
    fichier: 'demandes_acces.csv',
    lignes: rows.length,
    importees,
    doublons: doublons.length,
    rejetees: rejetees.length,
    avertissements: avertissements.length,
    detail: { rejetees, doublons, avertissements },
  };
}

// ---------- Programme principal ----------
async function main() {
  let prisma: any = null;
  if (!DRY_RUN) {
    const { PrismaClient } = await import('@prisma/client');
    prisma = new PrismaClient();
  }

  const etab = await importEtablissements(prisma);
  const dem = await importDemandes(prisma);

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const rapport = { date: new Date().toISOString(), simulation: DRY_RUN, etablissements: etab, demandes: dem };
  fs.writeFileSync(path.join(REPORT_DIR, 'import-report.json'), JSON.stringify(rapport, null, 2), 'utf-8');

  for (const x of [etab, dem]) {
    console.log(
      `\n${x.fichier} : ${x.lignes} lignes · ${x.importees} importées · ${x.doublons} doublons · ${x.rejetees} rejetées · ${x.avertissements} avertissements`,
    );
    for (const l of Object.values(x.detail).flat() as Ligne[]) {
      console.log(`  ligne ${l.ligne} [${l.cle}] ${l.probleme} -> ${l.traitement}`);
    }
  }
  console.log(`\nRapport écrit dans ${path.join(REPORT_DIR, 'import-report.json')}${DRY_RUN ? '  (SIMULATION : rien écrit en base)' : ''}`);

  if (prisma) await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});