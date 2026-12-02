// Logique métier de l'équipe (ET-03) : le gérant invite des managers et règle leurs droits.
//
// Droits d'un manager = 2 choses :
//   - les SERVICES auxquels il a accès (table UserService)
//   - ses PERMISSIONS (missions:read, missions:write, candidatures:decide, extras:search)
// L'invitation réutilise le mécanisme du code d'accès : le manager reçoit un code par email,
// puis fait sa première connexion exactement comme le gérant.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { AuditService } from '../audit/audit.service';
import { empreinte, genererCodeAcces } from '../common/crypto';
import { etablissementDe } from '../common/contexte';
import type { AuthUser } from '../auth/auth.decorators';
import { InviterManagerDto, ModifierManagerDto } from './equipe.dto';

const INVITATION_DUREE_MS = 7 * 24 * 3600 * 1000;

@Injectable()
export class EquipeService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private audit: AuditService,
  ) {}

  async lister(user: AuthUser) {
    const etablissementId = etablissementDe(user);
    const [membres, tousLesServices] = await Promise.all([
      this.prisma.user.findMany({
        where: { etablissementId },
        orderBy: [{ role: 'asc' }, { email: 'asc' }],
        include: {
          services: { include: { service: true } },
          // dernier code d'accès non utilisé = invitation en attente
          accessCodes: { where: { usedAt: null }, orderBy: { expiresAt: 'desc' }, take: 1 },
        },
      }),
      this.prisma.service.findMany({ where: { etablissementId }, orderBy: { nom: 'asc' } }),
    ]);

    return membres.map((m) => {
      const estGerant = m.role === 'gerant';
      const services = estGerant ? tousLesServices : m.services.map((s) => s.service);
      return {
        id: m.id,
        email: m.email,
        role: m.role,
        permissions: m.permissions,
        tousLesServices: estGerant,
        services: services.map((s) => ({ id: s.id, nom: s.nom })),
        actif: m.passwordHash !== null,
        invitationExpire: m.passwordHash === null ? (m.accessCodes[0]?.expiresAt ?? null) : null,
      };
    });
  }

  // Vérifie que tous les services demandés appartiennent bien à l'établissement
  private async verifierServices(etablissementId: string, serviceIds: string[]) {
    const trouves = await this.prisma.service.count({ where: { id: { in: serviceIds }, etablissementId } });
    if (trouves !== serviceIds.length) throw new BadRequestException('Un des services est introuvable');
  }

  private async envoyerInvitation(etablissementId: string, email: string, code: string) {
    const etab = await this.prisma.etablissement.findUnique({
      where: { id: etablissementId },
      include: { ref: true },
    });
    const nom = etab?.ref.enseigne ?? etab?.ref.raisonSociale ?? 'un établissement';
    const lien = `${process.env.WEB_URL ?? 'http://localhost:3001'}/etablissement/premiere-connexion`;
    await this.mail.send(
      email,
      `Invitation à rejoindre ${nom} sur RENFORT`,
      `Vous êtes invité(e) à rejoindre ${nom} sur RENFORT.\n\n` +
        `Votre code d'accès : ${code}\n` +
        `Il est valable 7 jours et ne peut servir qu'une fois.\n\n` +
        `Pour activer votre compte, rendez-vous sur :\n${lien}\n` +
        `et saisissez ce code avec votre adresse email (${email}).`,
    );
  }

  async inviter(user: AuthUser, dto: InviterManagerDto) {
    const etablissementId = etablissementDe(user);
    const serviceIds = [...new Set(dto.serviceIds)];
    const permissions = [...new Set(dto.permissions)];
    await this.verifierServices(etablissementId, serviceIds);

    if (await this.prisma.user.findUnique({ where: { email: dto.email } })) {
      throw new ConflictException('Un compte existe déjà avec cet email');
    }

    const code = genererCodeAcces();
    const expiresAt = new Date(Date.now() + INVITATION_DUREE_MS);

    let manager;
    try {
      manager = await this.prisma.$transaction(async (tx) => {
        const m = await tx.user.create({
          data: { email: dto.email, role: 'manager', etablissementId, permissions },
        });
        await tx.userService.createMany({ data: serviceIds.map((serviceId) => ({ userId: m.id, serviceId })) });
        await tx.accessCode.create({ data: { userId: m.id, codeHash: empreinte(code), expiresAt } });
        await tx.auditLog.create({ data: { userId: user.id, action: 'MANAGER_INVITE', resource: `user:${m.id}` } });
        return m;
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Un compte existe déjà avec cet email');
      throw e;
    }

    // Si l'email échoue, le manager est quand même créé : le gérant peut renvoyer l'invitation
    let emailEnvoye = true;
    try {
      await this.envoyerInvitation(etablissementId, manager.email, code);
    } catch {
      emailEnvoye = false;
    }
    return { id: manager.id, email: manager.email, emailEnvoye };
  }

  private async trouverManager(etablissementId: string, managerId: string) {
    const manager = await this.prisma.user.findFirst({
      where: { id: managerId, etablissementId, role: 'manager' },
    });
    if (!manager) throw new NotFoundException('Manager introuvable');
    return manager;
  }

  // Modifie les services et les permissions : effectif immédiatement (relus en base à chaque requête)
  async modifier(user: AuthUser, managerId: string, dto: ModifierManagerDto) {
    const etablissementId = etablissementDe(user);
    await this.trouverManager(etablissementId, managerId);
    const serviceIds = [...new Set(dto.serviceIds)];
    const permissions = [...new Set(dto.permissions)];
    await this.verifierServices(etablissementId, serviceIds);

    await this.prisma.$transaction(async (tx) => {
      await tx.userService.deleteMany({ where: { userId: managerId } });
      await tx.userService.createMany({ data: serviceIds.map((serviceId) => ({ userId: managerId, serviceId })) });
      await tx.user.update({ where: { id: managerId }, data: { permissions } });
      await tx.auditLog.create({ data: { userId: user.id, action: 'MANAGER_MODIFIE', resource: `user:${managerId}` } });
    });
    return { message: 'Droits mis à jour' };
  }

  // Nouveau code si l'invitation a expiré ou n'est pas arrivée
  async renvoyerInvitation(user: AuthUser, managerId: string) {
    const etablissementId = etablissementDe(user);
    const manager = await this.trouverManager(etablissementId, managerId);
    if (manager.passwordHash) throw new ConflictException('Ce manager a déjà activé son compte');

    const code = genererCodeAcces();
    await this.prisma.accessCode.deleteMany({ where: { userId: managerId, usedAt: null } });
    await this.prisma.accessCode.create({
      data: { userId: managerId, codeHash: empreinte(code), expiresAt: new Date(Date.now() + INVITATION_DUREE_MS) },
    });
    await this.audit.journaliser(user.id, 'MANAGER_INVITATION_RENVOYEE', `user:${managerId}`);

    await this.envoyerInvitation(etablissementId, manager.email, code);
    return { message: 'Invitation renvoyée' };
  }
}