// Back-office : gestion des extras (AD-04).
//  - lister : recherche par nom, prénom ou email, filtre par statut
//  - suspendre / réactiver : un extra suspendu ne peut plus se connecter ni postuler (contrôlé à chaque requête
//    dans ExtrasService), ses sessions sont révoquées, et l'action est tracée dans le journal d'audit.
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.decorators';
import { ListeExtrasDto } from './admin-extras.dto';

@Injectable()
export class AdminExtrasService {
  constructor(private prisma: PrismaService) {}

  async lister(dto: ListeExtrasDto) {
    const q = dto.q?.trim();
    const where = {
      ...(dto.statut ? { statut: dto.statut } : {}),
      ...(q
        ? {
            OR: [
              { nom: { contains: q, mode: 'insensitive' as const } },
              { prenom: { contains: q, mode: 'insensitive' as const } },
              { email: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, extras] = await Promise.all([
      this.prisma.extra.count({ where }),
      this.prisma.extra.findMany({
        where,
        orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
        take: 200,
        include: { candidatures: { select: { statut: true } } },
      }),
    ]);

    return {
      total,
      extras: extras.map((e) => ({
        id: e.id,
        prenom: e.prenom,
        nom: e.nom,
        email: e.email,
        telephone: e.telephone,
        ville: e.ville,
        postes: e.postes,
        experience: e.experience,
        statut: e.statut,
        aUnCompte: e.userId !== null, // false = extra de démonstration (sans compte pour l'app)
        emailVerifie: e.emailVerifieAt !== null,
        nbCandidatures: e.candidatures.length,
        nbConfirmees: e.candidatures.filter((c) => c.statut === 'confirmee').length,
      })),
    };
  }

  private async changer(user: AuthUser, extraId: string, statut: 'actif' | 'suspendu') {
    const extra = await this.prisma.extra.findUnique({ where: { id: extraId } });
    if (!extra) throw new NotFoundException('Extra introuvable');
    if (extra.statut === statut) {
      throw new ConflictException(statut === 'suspendu' ? 'Cet extra est déjà suspendu' : 'Cet extra est déjà actif');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.extra.update({ where: { id: extraId }, data: { statut } });
      if (statut === 'suspendu' && extra.userId) {
        // Révocation : le jeton de renouvellement ne fonctionne plus
        await tx.refreshToken.updateMany({
          where: { userId: extra.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: statut === 'suspendu' ? 'EXTRA_SUSPENDU' : 'EXTRA_REACTIVE',
          resource: `extra:${extraId}`,
        },
      });
    });
    return { statut };
  }

  suspendre(user: AuthUser, extraId: string) {
    return this.changer(user, extraId, 'suspendu');
  }

  reactiver(user: AuthUser, extraId: string) {
    return this.changer(user, extraId, 'actif');
  }
}