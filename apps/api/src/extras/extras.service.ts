// Logique métier de l'extra : profil (EX-02), disponibilités (EX-03), missions compatibles (EX-04),
// candidatures (EX-05).
//   RM-02 : compatible = poste maîtrisé ET ville dans le rayon ET disponibilités couvrant le créneau
//   RM-04 : une mission "pourvue" n'accepte plus de candidature
//   RGPD  : l'adresse exacte n'est donnée qu'après confirmation
// L'extra vient toujours du jeton (jamais d'un identifiant envoyé par le client).
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { POSTES } from '../common/postes';
import { VILLES, distanceKm, trouverVille } from '../common/villes';
import type { AuthUser } from '../auth/auth.decorators';
import { Creneau, decouper, disponibilitesCouvrent, erreurCreneaux, recomposer } from './creneaux';
import { DisponibilitesDto, ListeMissionsDto, MajProfilDto } from './extras.dto';

type ProfilCompat = { postes: string[]; ville: string | null; rayonKm: number };
type MissionCompat = { poste: string; startAt: Date; endAt: Date; etablissement: { ref: { ville: string | null } } };
type Evaluation = { ok: boolean; distanceKm: number | null; raison: string | null };
type Ref = { enseigne: string | null; raisonSociale: string; adresse: string | null; codePostal: string | null; ville: string | null };

const nomDe = (ref: Ref) => ref.enseigne ?? ref.raisonSociale;
const adresseDe = (ref: Ref) =>
  [ref.adresse, [ref.codePostal, ref.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');

@Injectable()
export class ExtrasService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private async extraDe(user: AuthUser) {
    const extra = await this.prisma.extra.findUnique({ where: { userId: user.id } });
    if (!extra) throw new ForbiddenException('Profil extra introuvable');
    if (extra.statut !== 'actif') throw new ForbiddenException('Ce compte est suspendu. Contactez RENFORT.');
    return extra;
  }

  private creneauxDe(extraId: string): Promise<Creneau[]> {
    return this.prisma.disponibilite.findMany({ where: { extraId }, select: { jour: true, debut: true, fin: true } });
  }

  // RM-02 : les 3 conditions, avec la raison si la mission n'est pas compatible
  private evaluer(extra: ProfilCompat, dispos: Creneau[], m: MissionCompat): Evaluation {
    if (!extra.postes.includes(m.poste)) return { ok: false, distanceKm: null, raison: 'Vous ne maîtrisez pas ce poste' };
    const villeExtra = trouverVille(extra.ville);
    if (!villeExtra) return { ok: false, distanceKm: null, raison: 'Renseignez votre ville dans votre profil' };
    const villeMission = trouverVille(m.etablissement.ref.ville);
    if (!villeMission) return { ok: false, distanceKm: null, raison: 'Ville de la mission inconnue' };

    const distance = Math.round(distanceKm(villeExtra, villeMission) * 10) / 10;
    if (distance > extra.rayonKm) {
      return { ok: false, distanceKm: distance, raison: `Mission hors de votre rayon (${distance} km)` };
    }
    if (!disponibilitesCouvrent(dispos, m.startAt, m.endAt)) {
      return { ok: false, distanceKm: distance, raison: 'Vos disponibilités ne couvrent pas ce créneau' };
    }
    return { ok: true, distanceKm: distance, raison: null };
  }

  // ---------- Référentiels (menus du profil) ----------
  referentiels() {
    return {
      postes: POSTES.map((p) => ({ code: p.code, libelle: p.libelle })),
      villes: VILLES.map((v) => v.nom),
    };
  }

  // ---------- Profil (EX-02) ----------
  private versProfil(e: {
    id: string; prenom: string; nom: string; email: string; telephone: string | null; postes: string[];
    experience: number; ville: string | null; rayonKm: number; statut: string;
  }) {
    return {
      id: e.id,
      prenom: e.prenom,
      nom: e.nom,
      email: e.email,
      telephone: e.telephone,
      postes: e.postes,
      experience: e.experience,
      ville: e.ville,
      rayonKm: e.rayonKm,
      noteMoyenne: null, // la notation (EX-07) viendra plus tard
      statut: e.statut,
      profilComplet: e.postes.length > 0 && !!e.ville,
    };
  }

  async profil(user: AuthUser) {
    return this.versProfil(await this.extraDe(user));
  }

  async majProfil(user: AuthUser, dto: MajProfilDto) {
    const extra = await this.extraDe(user);
    let ville: string | undefined;
    if (dto.ville !== undefined) {
      const v = trouverVille(dto.ville);
      if (!v) throw new BadRequestException('Ville non couverte par RENFORT');
      ville = v.nom;
    }
    const maj = await this.prisma.extra.update({
      where: { id: extra.id },
      data: { postes: dto.postes, experience: dto.experience, ville, rayonKm: dto.rayonKm, telephone: dto.telephone },
    });
    await this.audit.journaliser(user.id, 'EXTRA_PROFIL_MAJ', `extra:${extra.id}`);
    return this.versProfil(maj);
  }

  // ---------- Disponibilités (EX-03) ----------
  async disponibilites(user: AuthUser) {
    const extra = await this.extraDe(user);
    return { creneaux: recomposer(await this.creneauxDe(extra.id)) };
  }

  // Remplace tous les créneaux (la liste envoyée devient la nouvelle liste)
  async remplacerDisponibilites(user: AuthUser, dto: DisponibilitesDto) {
    const extra = await this.extraDe(user);
    const saisis: Creneau[] = dto.creneaux.map((c) => ({ jour: c.jour, debut: c.debut, fin: c.fin }));
    const erreur = erreurCreneaux(saisis);
    if (erreur) throw new BadRequestException(erreur);

    const lignes = saisis.flatMap(decouper);
    await this.prisma.$transaction([
      this.prisma.disponibilite.deleteMany({ where: { extraId: extra.id } }),
      this.prisma.disponibilite.createMany({ data: lignes.map((l) => ({ extraId: extra.id, ...l })) }),
    ]);
    await this.audit.journaliser(user.id, 'EXTRA_DISPOS_MAJ', `extra:${extra.id}`);
    return { creneaux: recomposer(lignes) };
  }

  // ---------- Missions compatibles (EX-04, RM-02) ----------
  async missionsCompatibles(user: AuthUser, dto: ListeMissionsDto) {
    const extra = await this.extraDe(user);
    const dispos = await this.creneauxDe(extra.id);

    const missions = extra.postes.length
      ? await this.prisma.mission.findMany({
          where: {
            statut: 'ouverte',
            startAt: { gt: new Date() },
            poste: { in: extra.postes },
            etablissement: { statut: 'actif' },
          },
          orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
          take: 500,
          include: {
            etablissement: { include: { ref: true } },
            candidatures: { where: { extraId: extra.id }, select: { statut: true } },
          },
        })
      : [];

    const compatibles = missions.flatMap((m) => {
      const ev = this.evaluer(extra, dispos, m);
      return ev.ok ? [{ m, ev }] : [];
    });

    // Pagination par curseur : le curseur est l'identifiant de la dernière mission reçue
    const limite = dto.limit ?? 20;
    const debut = dto.cursor ? compatibles.findIndex((x) => x.m.id === dto.cursor) + 1 : 0;
    const page = compatibles.slice(debut, debut + limite);

    return {
      data: page.map(({ m, ev }) => ({
        id: m.id,
        poste: m.poste,
        etablissement: nomDe(m.etablissement.ref),
        ville: m.etablissement.ref.ville,
        distanceKm: ev.distanceKm,
        startAt: m.startAt,
        endAt: m.endAt,
        tauxHoraire: Number(m.tauxHoraire),
        nbPostes: m.nbPostes,
        urgente: m.urgente,
        candidature: m.candidatures[0]?.statut ?? null,
      })),
      nextCursor: debut + limite < compatibles.length ? page[page.length - 1].m.id : null,
    };
  }

  // ---------- Détail d'une mission (EX-05) ----------
  async detailMission(user: AuthUser, missionId: string) {
    const extra = await this.extraDe(user);
    const m = await this.prisma.mission.findUnique({
      where: { id: missionId },
      include: {
        etablissement: { include: { ref: true } },
        candidatures: { where: { extraId: extra.id }, select: { id: true, statut: true } },
      },
    });
    const cand = m?.candidatures[0] ?? null;
    // Une mission fermée n'est visible que par un extra qui y a postulé
    if (!m || (!cand && m.statut !== 'ouverte')) throw new NotFoundException('Mission introuvable');

    const ev = this.evaluer(extra, await this.creneauxDe(extra.id), m);
    const ref = m.etablissement.ref;
    const ouverte = m.statut === 'ouverte' && m.startAt > new Date();
    return {
      id: m.id,
      poste: m.poste,
      etablissement: nomDe(ref),
      ville: ref.ville,
      distanceKm: ev.distanceKm,
      startAt: m.startAt,
      endAt: m.endAt,
      tauxHoraire: Number(m.tauxHoraire),
      nbPostes: m.nbPostes,
      urgente: m.urgente,
      description: m.description,
      statut: m.statut,
      adresse: cand?.statut === 'confirmee' ? adresseDe(ref) : null, // RGPD : après confirmation seulement
      candidature: cand,
      peutPostuler: ouverte && !cand && ev.ok,
      raison: ouverte && !cand && !ev.ok ? ev.raison : null,
    };
  }

  // ---------- Postuler (EX-05) ----------
  async postuler(user: AuthUser, missionId: string) {
    const extra = await this.extraDe(user);
    const m = await this.prisma.mission.findUnique({
      where: { id: missionId },
      include: { etablissement: { include: { ref: true } } },
    });
    if (!m || m.etablissement.statut !== 'actif') throw new NotFoundException('Mission introuvable');
    if (m.statut !== 'ouverte') throw new ConflictException("Cette mission n'accepte plus de candidatures"); // RM-04
    if (m.startAt <= new Date()) throw new ConflictException('Cette mission a déjà commencé');

    const ev = this.evaluer(extra, await this.creneauxDe(extra.id), m);
    if (!ev.ok) throw new UnprocessableEntityException(ev.raison ?? 'Mission non compatible avec votre profil'); // RM-02, côté serveur

    const candidature = await this.prisma.candidature
      .create({ data: { missionId, extraId: extra.id }, select: { id: true, statut: true } })
      .catch((e: unknown) => {
        if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Vous avez déjà postulé à cette mission');
        throw e;
      });
    await this.audit.journaliser(user.id, 'CANDIDATURE_ENVOYEE', `candidature:${candidature.id}`);
    return candidature;
  }

  // ---------- Mes candidatures (EX-05) ----------
  async mesCandidatures(user: AuthUser) {
    const extra = await this.extraDe(user);
    const liste = await this.prisma.candidature.findMany({
      where: { extraId: extra.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { mission: { include: { etablissement: { include: { ref: true } } } } },
    });
    return liste.map((c) => ({
      id: c.id,
      statut: c.statut,
      createdAt: c.createdAt,
      adresse: c.statut === 'confirmee' ? adresseDe(c.mission.etablissement.ref) : null,
      mission: {
        id: c.mission.id,
        poste: c.mission.poste,
        etablissement: nomDe(c.mission.etablissement.ref),
        ville: c.mission.etablissement.ref.ville,
        startAt: c.mission.startAt,
        endAt: c.mission.endAt,
        tauxHoraire: Number(c.mission.tauxHoraire),
        statut: c.mission.statut,
      },
    }));
  }
}