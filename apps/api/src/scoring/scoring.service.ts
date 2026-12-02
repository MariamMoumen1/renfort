// SCORING : note de 0 à 100 d'un extra (plus c'est haut, plus il a de chances de venir et de bien travailler).
// Le modèle est un fichier de poids (modele-score.json) créé par apps/api/ml/entrainer.mjs.
// Calcul : z = biais + somme(poids x indicateur)   puis   note = 100 / (1 + exp(-z))
import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

type Modele = { indicateurs: string[]; poids: number[]; biais: number };

export type Indicateurs = {
  distanceKm: number;
  rayonKm: number;
  experience: number;
  nbPostes: number;
  margeDispoH?: number; // temps libre en plus autour du créneau cherché (si un créneau est demandé)
};

// Si aucun créneau n'est demandé, on prend une marge "moyenne" pour ne favoriser personne
const MARGE_DISPO_NEUTRE_H = 3;

const enMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Marge (en heures, plafonnée à 6) entre la disponibilité de l'extra et le créneau demandé
export function margeDispoH(
  dispos: { jour: string; debut: string; fin: string }[],
  jour?: string,
  debut?: string,
  fin?: string,
): number | undefined {
  if (!jour || !debut || !fin) return undefined;
  const c = dispos.find((x) => x.jour === jour && enMinutes(x.debut) <= enMinutes(debut) && enMinutes(x.fin) >= enMinutes(fin));
  if (!c) return undefined;
  return Math.min((enMinutes(debut) - enMinutes(c.debut) + enMinutes(c.fin) - enMinutes(fin)) / 60, 6);
}

@Injectable()
export class ScoringService {
  private readonly log = new Logger(ScoringService.name);
  private readonly modele: Modele | null = this.charger();

  // L'API se lance depuis apps/api : le fichier est dans src/scoring/
  private charger(): Modele | null {
    try {
      const fichier = path.resolve(process.cwd(), 'src/scoring/modele-score.json');
      return JSON.parse(fs.readFileSync(fichier, 'utf-8')) as Modele;
    } catch {
      this.log.warn("modele-score.json introuvable : la recherche garde l'ordre par distance.");
      return null;
    }
  }

  // Retourne la note (entier de 0 à 100), ou null si le modèle n'est pas disponible
  noter(i: Indicateurs): number | null {
    const m = this.modele;
    if (!m) return null;
    const valeurs: Record<string, number> = {
      distance_km: i.distanceKm,
      marge_rayon: Math.max(0, (i.rayonKm - i.distanceKm) / Math.max(i.rayonKm, 1)),
      experience_annees: Math.min(i.experience, 15),
      marge_dispo_h: i.margeDispoH ?? MARGE_DISPO_NEUTRE_H,
      nb_postes: i.nbPostes,
    };
    let z = m.biais;
    m.indicateurs.forEach((nom, k) => {
      z += m.poids[k] * (valeurs[nom] ?? 0);
    });
    return Math.round(100 / (1 + Math.exp(-z)));
  }
}