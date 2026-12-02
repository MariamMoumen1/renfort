// Back-office RENFORT : Import CSV (AD-02), Référentiel établissements (AD-02), Journal d'audit (AD-05).
// Lecture seule : l'import lui-même se lance avec "npm run import" ; ici on consulte son rapport.
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { ListeJournalDto, ListeReferentielDto } from './admin-backoffice.dto';

const TAILLE_PAGE = 50;
// L'API est lancée depuis apps/api : le rapport est écrit dans apps/api/reports/
const RAPPORT = path.join(process.env.REPORT_DIR ?? path.resolve(process.cwd(), 'reports'), 'import-report.json');

@Injectable()
export class AdminBackofficeService {
  constructor(private prisma: PrismaService) {}

  // --- Import CSV : dernier rapport écrit par scripts/import.ts ---
  rapportImport() {
    if (!fs.existsSync(RAPPORT)) {
      throw new NotFoundException("Aucun import n'a encore été lancé (commande : npm run import)");
    }
    return JSON.parse(fs.readFileSync(RAPPORT, 'utf-8').replace(/^\uFEFF/, ''));
  }

  // --- Référentiel : établissements importés, avec indication "abonné" ---
  async referentiel(dto: ListeReferentielDto) {
    const page = dto.page ?? 1;
    const q = dto.q?.trim();
    const where: Prisma.EtablissementRefWhereInput = {
      ...(q
        ? {
            OR: [
              { raisonSociale: { contains: q, mode: 'insensitive' } },
              { enseigne: { contains: q, mode: 'insensitive' } },
              { ville: { contains: q, mode: 'insensitive' } },
              { siret: { contains: q } },
            ],
          }
        : {}),
      ...(dto.abonne === 'oui' ? { etablissement: { isNot: null } } : {}),
      ...(dto.abonne === 'non' ? { etablissement: { is: null } } : {}),
    };

    const [total, refs] = await Promise.all([
      this.prisma.etablissementRef.count({ where }),
      this.prisma.etablissementRef.findMany({
        where,
        orderBy: { raisonSociale: 'asc' },
        skip: (page - 1) * TAILLE_PAGE,
        take: TAILLE_PAGE,
        include: { etablissement: { select: { id: true } } },
      }),
    ]);

    return {
      total,
      page,
      taillePage: TAILLE_PAGE,
      lignes: refs.map((r) => ({
        id: r.id,
        siret: r.siret,
        nom: r.enseigne ?? r.raisonSociale,
        raisonSociale: r.raisonSociale,
        type: r.type,
        ville: r.ville,
        codePostal: r.codePostal,
        email: r.email,
        telephone: r.telephone,
        abonne: !!r.etablissement,
      })),
    };
  }

  // --- Journal d'audit : plus récent en premier, filtre par action ---
  async journal(dto: ListeJournalDto) {
    const page = dto.page ?? 1;
    const where: Prisma.AuditLogWhereInput = dto.action ? { action: dto.action } : {};

    const [total, logs, actions] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * TAILLE_PAGE,
        take: TAILLE_PAGE,
      }),
      this.prisma.auditLog.findMany({ distinct: ['action'], select: { action: true }, orderBy: { action: 'asc' } }),
    ]);

    // AuditLog ne porte que l'identifiant de l'utilisateur : on retrouve les emails en une requête
    const ids = [...new Set(logs.map((l) => l.userId).filter((id): id is string => !!id))];
    const users = ids.length
      ? await this.prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true } })
      : [];
    const emails = new Map(users.map((u) => [u.id, u.email]));

    return {
      total,
      page,
      taillePage: TAILLE_PAGE,
      actions: actions.map((a) => a.action),
      lignes: logs.map((l) => ({
        id: l.id,
        date: l.createdAt,
        utilisateur: l.userId ? (emails.get(l.userId) ?? null) : null,
        action: l.action,
        ressource: l.resource,
      })),
    };
  }
}