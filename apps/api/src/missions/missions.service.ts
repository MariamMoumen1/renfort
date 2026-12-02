// Logique métier des missions (ET-04) et des candidatures (ET-05).
//   RM-01 : publier = permission missions:write ET service autorisé (vérifié ici, côté serveur)
//   RM-03 : un extra ne peut pas être confirmé sur deux missions qui se chevauchent
//   RM-04 : quand les confirmés atteignent nbPostes, la mission passe "pourvue"
//   RM-05 / RM-06 : voir regles-missions.ts
// L'établissement vient toujours du jeton, jamais du corps de la requête.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { etablissementDe } from '../common/contexte';
import { CODES_POSTES } from '../common/postes';
import { distanceKm, trouverVille } from '../common/villes';
import type { AuthUser } from '../auth/auth.decorators';
import { PublierMissionDto } from './missions.dto';
import { estUrgente, verifierMission } from './regles-missions';

type Droits = { gerant: boolean; permissions: string[]; serviceIds: string[] };

const DEMO = 'Mission de démonstration';

@Injectable()
export class MissionsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  // Droits relus en base à chaque requête : une modification du gérant est effective tout de suite
  private async droits(user: AuthUser): Promise<Droits> {
    if (user.role === 'gerant') return { gerant: true, permissions: [], serviceIds: [] };
    const u = await this.prisma.user.findUnique({ where: { id: user.id }, include: { services: true } });
    if (!u) throw new ForbiddenException('Compte introuvable');
    return { gerant: false, permissions: u.permissions, serviceIds: u.services.map((s) => s.serviceId) };
  }

  private exiger(d: Droits, permission: string) {
    if (!d.gerant && !d.permissions.includes(permission)) {
      throw new ForbiddenException(`Permission manquante : ${permission}`);
    }
  }

  // Le gérant voit tout l'établissement ; un manager seulement ses services
  private portee(d: Droits) {
    return d.gerant ? {} : { serviceId: { in: d.serviceIds } };
  }

  private async trouverMission(user: AuthUser, missionId: string, permission: string) {
    const etablissementId = etablissementDe(user);
    const d = await this.droits(user);
    this.exiger(d, permission);
    const mission = await this.prisma.mission.findFirst({
      where: { id: missionId, etablissementId, ...this.portee(d) },
    });
    if (!mission) throw new NotFoundException('Mission introuvable');
    return mission;
  }

  async lister(user: AuthUser) {
    const etablissementId = etablissementDe(user);
    const d = await this.droits(user);
    this.exiger(d, 'missions:read');

    const missions = await this.prisma.mission.findMany({
      where: { etablissementId, ...this.portee(d) },
      orderBy: { startAt: 'asc' },
      include: { service: true, candidatures: { select: { statut: true } } },
    });

    return missions.map((m) => ({
      id: m.id,
      poste: m.poste,
      service: { id: m.service.id, nom: m.service.nom },
      startAt: m.startAt,
      endAt: m.endAt,
      tauxHoraire: Number(m.tauxHoraire),
      nbPostes: m.nbPostes,
      statut: m.statut,
      urgente: m.urgente,
      confirmes: m.candidatures.filter((c) => c.statut === 'confirmee').length,
      nbCandidatures: m.candidatures.length,
      nouvelles: m.candidatures.filter((c) => c.statut === 'envoyee').length,
    }));
  }

  // Aperçu "N extras compatibles" (maquette C). Critères disponibles dans la base : poste + zone (RM-02).
  // Les disponibilités ne sont pas dans la base : elles viendront avec l'app mobile.
  async apercu(user: AuthUser, poste: string) {
    const etablissementId = etablissementDe(user);
    const d = await this.droits(user);
    this.exiger(d, 'missions:write');
    if (!(CODES_POSTES as readonly string[]).includes(poste)) return { nb: 0 };

    const etab = await this.prisma.etablissement.findUnique({ where: { id: etablissementId }, include: { ref: true } });
    const villeMission = trouverVille(etab?.ref.ville);
    if (!villeMission) return { nb: 0 };

    const extras = await this.prisma.extra.findMany({
      where: { postes: { has: poste }, statut: 'actif' },
      select: { ville: true, rayonKm: true },
    });
    const nb = extras.filter((e) => {
      const v = trouverVille(e.ville);
      return v !== undefined && distanceKm(villeMission, v) <= e.rayonKm;
    }).length;
    return { nb };
  }

  async publier(user: AuthUser, dto: PublierMissionDto) {
    const etablissementId = etablissementDe(user);
    const d = await this.droits(user);
    this.exiger(d, 'missions:write'); // RM-01 : la permission
    if (!d.gerant && !d.serviceIds.includes(dto.serviceId)) {
      throw new ForbiddenException('Service non autorisé pour cet utilisateur'); // RM-01 : le service
    }
    const service = await this.prisma.service.findFirst({ where: { id: dto.serviceId, etablissementId } });
    if (!service) throw new NotFoundException('Service introuvable');

    const debut = new Date(dto.debut);
    const fin = new Date(dto.fin);
    verifierMission(dto.poste, dto.tauxHoraire, debut, fin); // RM-06 + dates

    const mission = await this.prisma.mission.create({
      data: {
        etablissementId,
        serviceId: service.id,
        createdById: user.id,
        poste: dto.poste,
        startAt: debut,
        endAt: fin,
        tauxHoraire: dto.tauxHoraire,
        nbPostes: dto.nbPostes,
        description: dto.description ? dto.description : null,
        urgente: estUrgente(debut), // RM-05 : calculé par le serveur
      },
    });
    await this.audit.journaliser(user.id, 'MISSION_PUBLIEE', `mission:${mission.id}`);
    return { id: mission.id, urgente: mission.urgente };
  }

  async annuler(user: AuthUser, missionId: string) {
    const mission = await this.trouverMission(user, missionId, 'missions:write');
    if (mission.statut === 'annulee' || mission.statut === 'terminee') {
      throw new ConflictException('Cette mission ne peut plus être annulée');
    }
    await this.prisma.$transaction([
      this.prisma.mission.update({ where: { id: missionId }, data: { statut: 'annulee' } }),
      this.prisma.candidature.updateMany({
        where: { missionId, statut: { in: ['envoyee', 'vue', 'shortlist', 'confirmee'] } },
        data: { statut: 'annulee' },
      }),
    ]);
    await this.audit.journaliser(user.id, 'MISSION_ANNULEE', `mission:${missionId}`);
    return { message: 'Mission annulée' };
  }

  async candidatures(user: AuthUser, missionId: string) {
    const mission = await this.trouverMission(user, missionId, 'missions:read');
    const liste = await this.prisma.candidature.findMany({
      where: { missionId },
      orderBy: { createdAt: 'asc' },
      include: { extra: true },
    });
    return {
      mission: {
        id: mission.id,
        poste: mission.poste,
        startAt: mission.startAt,
        endAt: mission.endAt,
        nbPostes: mission.nbPostes,
        statut: mission.statut,
      },
      candidatures: liste.map((c) => ({
        id: c.id,
        statut: c.statut,
        extra: {
          prenom: c.extra.prenom,
          nom: `${c.extra.nom.charAt(0)}.`, // minimisation : initiale seulement
          experience: c.extra.experience,
          ville: c.extra.ville,
          // RGPD : le téléphone n'est visible qu'APRÈS confirmation
          telephone: c.statut === 'confirmee' ? c.extra.telephone : null,
        },
      })),
    };
  }

  // Aucune décision n'est définitive : on peut corriger une erreur de clic.
  // Changements autorisés :
  //   Reçues    -> Shortlist | Refusée
  //   Shortlist -> Confirmée | Refusée | Reçues
  //   Confirmée -> Shortlist (annule la confirmation ; la mission est rouverte si elle était "pourvue")
  //   Refusée   -> Reçues (récupérer la candidature)
  async decider(user: AuthUser, candidatureId: string, statut: 'envoyee' | 'shortlist' | 'confirmee' | 'refusee') {
    const c = await this.prisma.candidature.findUnique({ where: { id: candidatureId } });
    if (!c) throw new NotFoundException('Candidature introuvable');
    const mission = await this.trouverMission(user, c.missionId, 'candidatures:decide');

    if (mission.statut === 'annulee' || mission.statut === 'terminee') {
      throw new ConflictException('Cette mission est clôturée');
    }
    if (c.statut === 'annulee') {
      throw new ConflictException('Cette candidature est annulée');
    }
    const permis: Record<string, string[]> = {
      envoyee: ['shortlist', 'refusee'],
      vue: ['shortlist', 'refusee'],
      shortlist: ['confirmee', 'refusee', 'envoyee'],
      confirmee: ['shortlist'],
      refusee: ['envoyee'],
    };
    if (!(permis[c.statut] ?? []).includes(statut)) {
      throw new ConflictException("Ce changement de statut n'est pas possible");
    }

    if (statut === 'confirmee') {
      if (mission.statut === 'pourvue') throw new ConflictException('La mission est déjà pourvue'); // RM-04
      const chevauche = await this.prisma.candidature.findFirst({
        where: {
          extraId: c.extraId,
          statut: 'confirmee',
          id: { not: c.id },
          mission: { statut: { not: 'annulee' }, startAt: { lt: mission.endAt }, endAt: { gt: mission.startAt } },
        },
      });
      if (chevauche) {
        throw new ConflictException('Cet extra est déjà confirmé sur une mission au même moment'); // RM-03
      }
    }

    const missionStatut = await this.prisma.$transaction(async (tx) => {
      await tx.candidature.update({ where: { id: candidatureId }, data: { statut } });
      let resultat: string = mission.statut;
      const nb = await tx.candidature.count({ where: { missionId: mission.id, statut: 'confirmee' } });
      if (statut === 'confirmee' && nb >= mission.nbPostes) {
        await tx.mission.update({ where: { id: mission.id }, data: { statut: 'pourvue' } }); // RM-04
        resultat = 'pourvue';
      }
      // Confirmation annulée : s'il n'y a plus assez de confirmés, la mission redevient ouverte
      if (c.statut === 'confirmee' && statut !== 'confirmee' && mission.statut === 'pourvue' && nb < mission.nbPostes) {
        await tx.mission.update({ where: { id: mission.id }, data: { statut: 'ouverte' } });
        resultat = 'ouverte';
      }
      return resultat;
    });

    await this.audit.journaliser(user.id, `CANDIDATURE_${statut.toUpperCase()}`, `candidature:${candidatureId}`);
    return { statut, missionStatut };
  }

  // Données de démonstration (hors production) : l'app mobile n'existe pas encore,
  // donc personne ne peut postuler. Cette route crée des extras, 2 missions et des candidatures.
  async demo(user: AuthUser) {
    if (process.env.NODE_ENV === 'production') throw new ForbiddenException('Indisponible en production');
    const etablissementId = etablissementDe(user);

    const service =
      (await this.prisma.service.findFirst({ where: { etablissementId, nom: 'Salle' } })) ??
      (await this.prisma.service.findFirst({ where: { etablissementId } }));
    if (!service) throw new BadRequestException("Créez d'abord un service (menu Services)");
    if (await this.prisma.mission.findFirst({ where: { etablissementId, description: DEMO } })) {
      throw new ConflictException('Les données de démonstration sont déjà chargées');
    }

    const modeles = [
      { prenom: 'Lina', nom: 'Martin', experience: 4, ville: 'Lyon' },
      { prenom: 'Yanis', nom: 'Benali', experience: 1, ville: 'Villeurbanne' },
      { prenom: 'Camille', nom: 'Durand', experience: 7, ville: 'Lyon' },
      { prenom: 'Mehdi', nom: 'Rahmani', experience: 3, ville: 'Bron' },
      { prenom: 'Sarah', nom: 'Petit', experience: 2, ville: 'Caluire-et-Cuire' },
    ];
    const extras = await Promise.all(
      modeles.map((m, i) =>
        this.prisma.extra.upsert({
          where: { email: `demo.extra${i + 1}@renfort.test` },
          update: {},
          create: {
            prenom: m.prenom,
            nom: m.nom,
            email: `demo.extra${i + 1}@renfort.test`,
            telephone: `06 00 00 00 0${i + 1}`,
            postes: ['serveur', 'barman'],
            experience: m.experience,
            ville: m.ville,
            rayonKm: 15,
          },
        }),
      ),
    );

    // Mission 1 : Serveur dans moins de 24 h (donc urgente), 2 postes
    const d1 = new Date(Date.now() + 20 * 3600 * 1000);
    d1.setMinutes(0, 0, 0);
    const m1 = await this.prisma.mission.create({
      data: {
        etablissementId, serviceId: service.id, createdById: user.id, poste: 'serveur',
        startAt: d1, endAt: new Date(d1.getTime() + 6 * 3600 * 1000),
        tauxHoraire: 14, nbPostes: 2, description: DEMO, urgente: true,
      },
    });
    // Mission 2 : Barman dans 6 jours, 1 poste
    const d2 = new Date();
    d2.setDate(d2.getDate() + 6);
    d2.setHours(19, 0, 0, 0);
    const m2 = await this.prisma.mission.create({
      data: {
        etablissementId, serviceId: service.id, createdById: user.id, poste: 'barman',
        startAt: d2, endAt: new Date(d2.getTime() + 6 * 3600 * 1000),
        tauxHoraire: 15, nbPostes: 1, description: DEMO, urgente: false,
      },
    });

    const statuts = ['envoyee', 'envoyee', 'shortlist', 'confirmee', 'envoyee'] as const;
    await this.prisma.candidature.createMany({
      data: [
        ...extras.map((e, i) => ({ missionId: m1.id, extraId: e.id, statut: statuts[i] })),
        { missionId: m2.id, extraId: extras[0].id, statut: 'envoyee' as const },
        { missionId: m2.id, extraId: extras[2].id, statut: 'envoyee' as const },
      ],
      skipDuplicates: true,
    });

    await this.audit.journaliser(user.id, 'DEMO_CHARGEE', `etablissement:${etablissementId}`);
    return { message: 'Données de démonstration chargées' };
  }
}