// Logique de la recherche d'extras (ET-06).
// Poste et disponibilité sont filtrés en base ; la zone (RM-02) est calculée ici avec les coordonnées
// de referentiel_villes.json : l'extra est joignable si distance(sa ville, ville cherchée) <= son rayon.
// Ensuite, chaque extra retenu reçoit une NOTE de 0 à 100 (ScoringService) et la liste est triée par note.
import { BadRequestException, Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { exigerPermission } from '../common/droits';
import type { AuthUser } from '../auth/auth.decorators';
import { ScoringService, margeDispoH } from '../scoring/scoring.service';
import { RechercheExtrasDto } from './recherche-extras.dto';

type Ville = { ville: string; lat: number; lon: number };
type Poste = { code: string; libelle: string };

// L'API se lance depuis apps/api : le dossier data est à la racine du projet
const DATA_DIR = path.resolve(process.cwd(), '../../data');
const lire = <T>(fichier: string): T => JSON.parse(fs.readFileSync(path.join(DATA_DIR, fichier), 'utf-8'));

// "Écully" -> "ecully" ; "LYON" -> "lyon" ; "Lyon 3e" -> "lyon"
function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+\d+\s*(er|e|eme|ème)?$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Distance à vol d'oiseau (formule de haversine), en km
function distanceKm(a: Ville, b: Ville): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

@Injectable()
export class RechercheExtrasService {
  private villes = new Map(lire<Ville[]>('referentiel_villes.json').map((v) => [norm(v.ville), v] as [string, Ville]));
  private postes = lire<{ postes: Poste[] }>('referentiel_postes.json').postes;

  constructor(
    private prisma: PrismaService,
    private scoring: ScoringService,
  ) {}

  // Listes pour les menus déroulants du formulaire
  referentiels() {
    return {
      postes: this.postes.map((p) => ({ code: p.code, libelle: p.libelle })),
      villes: [...this.villes.values()].map((v) => v.ville),
    };
  }

  async rechercher(user: AuthUser, dto: RechercheExtrasDto) {
    await exigerPermission(this.prisma, user, 'extras:search');

    if (dto.poste && !this.postes.some((p) => p.code === dto.poste)) throw new BadRequestException('Poste inconnu');
    let cible: Ville | undefined;
    if (dto.ville) {
      cible = this.villes.get(norm(dto.ville));
      if (!cible) throw new BadRequestException('Ville inconnue');
    }
    if ((dto.debut || dto.fin) && !dto.jour) throw new BadRequestException('Choisissez un jour pour filtrer sur les horaires');
    if (!!dto.debut !== !!dto.fin) throw new BadRequestException("Indiquez l'heure de début et l'heure de fin");
    if (dto.debut && dto.fin && dto.debut >= dto.fin) throw new BadRequestException("L'heure de fin doit être après l'heure de début");

    const extras = await this.prisma.extra.findMany({
      where: {
        statut: 'actif',
        ...(dto.poste ? { postes: { has: dto.poste } } : {}),
        // Un créneau déclaré le même jour qui couvre toute la plage demandée
        ...(dto.jour
          ? {
              disponibilites: {
                some: {
                  jour: dto.jour,
                  ...(dto.debut && dto.fin ? { debut: { lte: dto.debut }, fin: { gte: dto.fin } } : {}),
                },
              },
            }
          : {}),
      },
      orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
      select: {
        id: true,
        prenom: true,
        nom: true,
        postes: true,
        experience: true,
        ville: true,
        rayonKm: true,
        disponibilites: { select: { jour: true, debut: true, fin: true } },
      },
    });

    // Pas d'email ni de téléphone ici : visibles seulement après confirmation sur une mission (RGPD)
    let resultat = extras.map((e) => {
      const villeExtra = e.ville ? this.villes.get(norm(e.ville)) : undefined;
      const distance = cible && villeExtra ? Math.round(distanceKm(cible, villeExtra) * 10) / 10 : null;
      // Note 0-100 : seulement si on connaît la distance (ville cherchée renseignée)
      const score =
        distance !== null
          ? this.scoring.noter({
              distanceKm: distance,
              rayonKm: e.rayonKm,
              experience: e.experience,
              nbPostes: e.postes.length,
              margeDispoH: margeDispoH(e.disponibilites, dto.jour, dto.debut, dto.fin),
            })
          : null;
      return { ...e, distanceKm: distance, score };
    });

    if (cible) {
      resultat = resultat
        .filter((e) => e.distanceKm !== null && e.distanceKm <= e.rayonKm)
        // Meilleure note d'abord ; à note égale (ou sans modèle), le plus proche d'abord
        .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }
    return { total: resultat.length, extras: resultat };
  }
}