// Logique métier des services d'un établissement (ET-02).
// Chaque requête est limitée à l'établissement de l'utilisateur connecté.
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { etablissementDe } from '../common/contexte';
import type { AuthUser } from '../auth/auth.decorators';

@Injectable()
export class ServicesEtabService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  // Le gérant voit tous les services ; un manager seulement ceux qui lui sont attribués
  async lister(user: AuthUser) {
    const etablissementId = etablissementDe(user);
    const services = await this.prisma.service.findMany({
      where: {
        etablissementId,
        ...(user.role === 'manager' ? { users: { some: { userId: user.id } } } : {}),
      },
      orderBy: { nom: 'asc' },
      include: { _count: { select: { missions: true, users: true } } },
    });
    return services.map((s) => ({
      id: s.id,
      nom: s.nom,
      nbMissions: s._count.missions,
      nbManagers: s._count.users,
    }));
  }

  async creer(user: AuthUser, nom: string) {
    const etablissementId = etablissementDe(user);
    try {
      const service = await this.prisma.service.create({ data: { nom, etablissementId } });
      await this.audit.journaliser(user.id, 'SERVICE_CREE', `service:${service.id}`);
      return { id: service.id, nom: service.nom, nbMissions: 0, nbManagers: 0 };
    } catch (e) {
      // Contrainte d'unicité (etablissementId + nom) de la base
      if ((e as { code?: string }).code === 'P2002') {
        throw new ConflictException('Un service porte déjà ce nom');
      }
      throw e;
    }
  }

  async supprimer(user: AuthUser, serviceId: string) {
    const etablissementId = etablissementDe(user);
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, etablissementId },
      include: { _count: { select: { missions: true } } },
    });
    if (!service) throw new NotFoundException('Service introuvable');
    if (service._count.missions > 0) {
      throw new ConflictException('Ce service contient des missions : il ne peut pas être supprimé');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userService.deleteMany({ where: { serviceId } }); // retire le service des managers
      await tx.service.delete({ where: { id: serviceId } });
    });
    await this.audit.journaliser(user.id, 'SERVICE_SUPPRIME', `service:${serviceId}`);
    return { message: 'Service supprimé' };
  }
}