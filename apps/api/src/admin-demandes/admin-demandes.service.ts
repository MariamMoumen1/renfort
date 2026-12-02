// Back-office : traitement des demandes d'accès (AD-03).
//  - lister : chaque demande est rapprochée du référentiel (SIRET exact, sinon nom + ville)
//  - valider : crée l'établissement (RM-07), le compte gérant et un code d'accès à usage unique
//  - rejeter / regenerer-code
// Le code d'accès n'est jamais stocké en clair : seule son empreinte est en base.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { DemandeStatut } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { empreinte, genererCodeAcces } from '../common/crypto';
import { PERMISSIONS } from '../common/permissions';
import type { AuthUser } from '../auth/auth.decorators';
import { analyserDemande } from './confiance';
import type { DemandeLigne } from './confiance';

const CODE_DUREE_MS = 7 * 24 * 3600 * 1000;
const A_TRAITER: DemandeStatut[] = ['nouvelle', 'rapprochee'];

// Mots ignorés pour comparer des noms ("Le Platane" ~ "SARL Platane")
const MOTS_VIDES = new Set(['le', 'la', 'les', 'l', 'du', 'de', 'des', 'd', 'et', 'au', 'aux', 'un', 'une', 'sarl', 'sas', 'sasu', 'eurl']);

type Ref = {
  id: string;
  siret: string;
  raisonSociale: string;
  enseigne: string | null;
  ville: string | null;
  email: string | null;
  telephone: string | null;
  etablissement: { id: string } | null;
};

function sansAccents(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function mots(s: string): Set<string> {
  return new Set(sansAccents(s).split(/[^a-z0-9]+/).filter((m) => m && !MOTS_VIDES.has(m)));
}

// Ressemblance entre deux noms : 1 = mêmes mots, 0 = rien en commun
function ressemblance(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let communs = 0;
  a.forEach((m) => {
    if (b.has(m)) communs++;
  });
  return (2 * communs) / (a.size + b.size);
}

function versCandidat(r: Ref, score: number) {
  return {
    refId: r.id,
    siret: r.siret,
    nom: r.enseigne ?? r.raisonSociale,
    raisonSociale: r.raisonSociale,
    ville: r.ville,
    dejaAbonne: !!r.etablissement,
    score: Math.round(score * 100) / 100,
  };
}

@Injectable()
export class AdminDemandesService {
  constructor(private prisma: PrismaService) {}

  private rapprocher(d: { etablissementSaisi: string; siretSaisi: string | null; ville: string | null }, refs: Ref[]) {
    const siret = (d.siretSaisi ?? '').replace(/\s/g, '');
    const siretValide = /^\d{14}$/.test(siret);

    if (siretValide) {
      const exacte = refs.find((r) => r.siret === siret);
      if (exacte) return { correspondance: 'exacte' as const, candidats: [versCandidat(exacte, 1)], noteSiret: null };
    }

    // Pas de SIRET exact : on cherche par nom, les établissements de la même ville passent en premier
    const saisi = mots(d.etablissementSaisi);
    const ville = d.ville ? sansAccents(d.ville).trim() : null;
    const candidats = refs
      .map((r) => {
        const score = Math.max(
          ressemblance(saisi, mots(r.raisonSociale)),
          r.enseigne ? ressemblance(saisi, mots(r.enseigne)) : 0,
        );
        const memeVille = !!ville && !!r.ville && sansAccents(r.ville).trim() === ville;
        return { r, score, memeVille };
      })
      .filter((x) => x.score >= 0.5)
      .sort((a, b) => Number(b.memeVille) - Number(a.memeVille) || b.score - a.score)
      .slice(0, 6)
      .map((x) => versCandidat(x.r, x.score));

    const noteSiret = !siret ? null : siretValide ? 'SIRET saisi absent du référentiel' : 'SIRET saisi invalide';
    return {
      correspondance: (candidats.length > 0 ? 'candidats' : 'introuvable') as 'candidats' | 'introuvable',
      candidats,
      noteSiret,
    };
  }

  // Rapprochement existant + confiance en % et alertes (confiance.ts)
  private enrichir(d: DemandeLigne, refs: Ref[], demandes: DemandeLigne[]) {
    const base = this.rapprocher(d, refs);
    const analyse = analyserDemande(d, refs, demandes);
    let correspondance: 'exacte' | 'candidats' | 'introuvable' = base.correspondance;
    let candidats = [...base.candidats];
    const s = analyse.suggestion;
    // Si la meilleure suggestion n'est pas dans la liste des candidats, on l'ajoute en tête
    if (s && correspondance !== 'exacte' && !candidats.some((c) => c.refId === s.refId)) {
      const ref = refs.find((r) => r.id === s.refId);
      if (ref) {
        candidats = [versCandidat(ref, s.confiance / 100), ...candidats];
        correspondance = 'candidats';
      }
    }
    return { ...base, correspondance, candidats, confiance: analyse.confiance, suggestion: analyse.suggestion, alertes: analyse.alertes };
  }

  async lister(vue: 'a_traiter' | 'traitees') {
    const aTraiter = vue === 'a_traiter';
    const statuts: DemandeStatut[] = aTraiter ? A_TRAITER : ['validee', 'rejetee'];

    const demandes = await this.prisma.demandeAcces.findMany({
      where: { statut: { in: statuts } },
      orderBy: { horodatage: aTraiter ? 'asc' : 'desc' },
      take: 200,
    });
    const refs: Ref[] = aTraiter
      ? await this.prisma.etablissementRef.findMany({
          select: {
            id: true,
            siret: true,
            raisonSociale: true,
            enseigne: true,
            ville: true,
            email: true,
            telephone: true,
            etablissement: { select: { id: true } },
          },
        })
      : [];

    return demandes.map((d) => ({
      id: d.id,
      idFormulaire: d.idFormulaire,
      horodatage: d.horodatage,
      nomContact: d.nomContact,
      fonction: d.fonction,
      email: d.email,
      telephone: d.telephone,
      etablissementSaisi: d.etablissementSaisi,
      siretSaisi: d.siretSaisi,
      ville: d.ville,
      besoin: d.besoin,
      statut: d.statut,
      ...(aTraiter ? this.enrichir(d, refs, demandes) : { correspondance: null, candidats: [], noteSiret: null, confiance: null, suggestion: null, alertes: [] }),
    }));
  }

  async valider(user: AuthUser, demandeId: string, refId?: string) {
    const demande = await this.prisma.demandeAcces.findUnique({ where: { id: demandeId } });
    if (!demande) throw new NotFoundException('Demande introuvable');
    if (!A_TRAITER.includes(demande.statut)) throw new ConflictException('Cette demande a déjà été traitée');

    // Établissement du référentiel : celui choisi par l'admin, sinon celui du SIRET saisi
    const siret = (demande.siretSaisi ?? '').replace(/\s/g, '');
    const ref = refId
      ? await this.prisma.etablissementRef.findUnique({ where: { id: refId }, include: { etablissement: true } })
      : /^\d{14}$/.test(siret)
        ? await this.prisma.etablissementRef.findUnique({ where: { siret }, include: { etablissement: true } })
        : null;
    if (!ref) throw new BadRequestException("Choisissez l'établissement du référentiel correspondant");
    if (ref.etablissement) throw new ConflictException('Cet établissement est déjà abonné');

    const email = demande.email.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('Un compte existe déjà avec cet email');
    }

    const code = genererCodeAcces();
    const expiresAt = new Date(Date.now() + CODE_DUREE_MS);
    const refChoisiId = ref.id;

    try {
      await this.prisma.$transaction(async (tx) => {
        // Ce updateMany protège d'un double clic : une seule requête peut passer la demande en "validée"
        const maj = await tx.demandeAcces.updateMany({
          where: { id: demandeId, statut: { in: A_TRAITER } },
          data: { statut: 'validee' },
        });
        if (maj.count !== 1) throw new ConflictException('Cette demande a déjà été traitée');

        const etab = await tx.etablissement.create({ data: { refId: refChoisiId } });
        const gerant = await tx.user.create({
          data: { email, role: 'gerant', etablissementId: etab.id, permissions: [...PERMISSIONS] },
        });
        await tx.accessCode.create({ data: { userId: gerant.id, codeHash: empreinte(code), expiresAt } });
        await tx.auditLog.create({
          data: { userId: user.id, action: 'DEMANDE_VALIDEE', resource: `demande:${demandeId}` },
        });
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        throw new ConflictException('Cet établissement est déjà abonné ou un compte existe déjà avec cet email');
      }
      throw e;
    }

    return { code, expiresAt, email, etablissement: ref.enseigne ?? ref.raisonSociale };
  }

  async rejeter(user: AuthUser, demandeId: string) {
    const demande = await this.prisma.demandeAcces.findUnique({ where: { id: demandeId } });
    if (!demande) throw new NotFoundException('Demande introuvable');

    const maj = await this.prisma.demandeAcces.updateMany({
      where: { id: demandeId, statut: { in: A_TRAITER } },
      data: { statut: 'rejetee' },
    });
    if (maj.count !== 1) throw new ConflictException('Cette demande a déjà été traitée');

    await this.prisma.auditLog.create({
      data: { userId: user.id, action: 'DEMANDE_REJETEE', resource: `demande:${demandeId}` },
    });
    return { message: 'Demande rejetée' };
  }

  // Nouveau code si le premier a été perdu (seulement tant que le gérant n'a pas activé son compte)
  async regenererCode(user: AuthUser, demandeId: string) {
    const demande = await this.prisma.demandeAcces.findUnique({ where: { id: demandeId } });
    if (!demande) throw new NotFoundException('Demande introuvable');
    if (demande.statut !== 'validee') throw new ConflictException("Seule une demande validée a un code d'accès");

    const gerant = await this.prisma.user.findUnique({
      where: { email: demande.email.toLowerCase() },
      include: { etablissement: { include: { ref: true } } },
    });
    if (!gerant || gerant.role !== 'gerant') throw new NotFoundException('Compte gérant introuvable');
    if (gerant.passwordHash) throw new ConflictException('Le gérant a déjà activé son compte');

    const code = genererCodeAcces();
    const expiresAt = new Date(Date.now() + CODE_DUREE_MS);
    await this.prisma.$transaction([
      this.prisma.accessCode.deleteMany({ where: { userId: gerant.id, usedAt: null } }),
      this.prisma.accessCode.create({ data: { userId: gerant.id, codeHash: empreinte(code), expiresAt } }),
      this.prisma.auditLog.create({
        data: { userId: user.id, action: 'CODE_ACCES_REGENERE', resource: `demande:${demandeId}` },
      }),
    ]);

    const ref = gerant.etablissement?.ref;
    return { code, expiresAt, email: gerant.email, etablissement: ref ? (ref.enseigne ?? ref.raisonSociale) : '' };
  }
}