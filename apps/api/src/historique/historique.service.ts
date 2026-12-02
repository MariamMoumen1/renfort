// Historique des missions : terminées, annulées, ou dont la date de fin est passée.
// Limité à l'établissement du jeton ; un manager ne voit que les missions de ses services.
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { exigerPermission } from '../common/droits';
import { etablissementDe } from '../common/contexte';
import type { AuthUser } from '../auth/auth.decorators';
import { HistoriqueDto } from './historique.dto';

@Injectable()
export class HistoriqueService {
  constructor(private prisma: PrismaService) {}

  async lister(user: AuthUser, dto: HistoriqueDto) {
    const etablissementId = etablissementDe(user);
    await exigerPermission(this.prisma, user, 'missions:read');

    const debut = dto.du ? new Date(`${dto.du}T00:00:00.000Z`) : undefined;
    const fin = dto.au ? new Date(`${dto.au}T23:59:59.999Z`) : undefined;
    if ((debut && isNaN(debut.getTime())) || (fin && isNaN(fin.getTime()))) throw new BadRequestException('Date invalide');
    if (debut && fin && debut > fin) throw new BadRequestException('La date de début doit précéder la date de fin');

    const maintenant = new Date();
    const missions = await this.prisma.mission.findMany({
      where: {
        etablissementId,
        OR: [{ statut: { in: ['terminee', 'annulee'] } }, { endAt: { lt: maintenant } }],
        ...(user.role === 'manager' ? { service: { users: { some: { userId: user.id } } } } : {}),
        ...(debut || fin
          ? { startAt: { ...(debut ? { gte: debut } : {}), ...(fin ? { lte: fin } : {}) } }
          : {}),
      },
      orderBy: { startAt: 'desc' },
      take: 200,
      include: {
        service: { select: { nom: true } },
        candidatures: {
          where: { statut: 'confirmee' },
          include: { extra: { select: { prenom: true, nom: true } } },
        },
      },
    });

    return missions.map((m) => ({
      id: m.id,
      poste: m.poste,
      service: m.service.nom,
      startAt: m.startAt,
      endAt: m.endAt,
      nbPostes: m.nbPostes,
      nbConfirmes: m.candidatures.length,
      tauxHoraire: Number(m.tauxHoraire),
      urgente: m.urgente,
      // Une mission passée et non annulée est affichée "terminée"
      statut: m.statut === 'annulee' ? 'annulee' : 'terminee',
      extras: m.candidatures.map((c) => `${c.extra.prenom} ${c.extra.nom}`),
    }));
  }
}