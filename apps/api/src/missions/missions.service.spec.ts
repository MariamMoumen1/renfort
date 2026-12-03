import { jest } from '@jest/globals';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { MissionsService } from './missions.service';

const gerant = { id: 'g1', role: 'gerant', etablissementId: 'e1' };
const manager = { id: 'm1', role: 'manager', etablissementId: 'e1' };

// Prisma est simulé : on teste la logique métier, sans base de données.
function preparer(opts: { mission?: object; chevauche?: object | null; nbConfirmes?: number } = {}) {
  const tx = {
    candidature: { update: jest.fn(), count: jest.fn().mockResolvedValue(opts.nbConfirmes ?? 1) },
    mission: { update: jest.fn() },
  };
  const prisma: any = {
    user: { findUnique: jest.fn() },
    candidature: {
      findUnique: jest.fn().mockResolvedValue({ id: 'c1', missionId: 'mi1', extraId: 'x1', statut: 'shortlist' }),
      findFirst: jest.fn().mockResolvedValue(opts.chevauche ?? null),
    },
    mission: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'mi1',
        statut: 'ouverte',
        nbPostes: 1,
        startAt: new Date('2027-03-15T10:00:00Z'),
        endAt: new Date('2027-03-15T14:00:00Z'),
        ...opts.mission,
      }),
    },
    $transaction: jest.fn((cb: any) => cb(tx)),
  };
  const audit = { journaliser: jest.fn() };
  const service = new MissionsService(prisma, audit as any);
  return { service, prisma, tx, audit };
}

describe('RM-04 : mission pourvue', () => {
  it('passe la mission en "pourvue" quand les confirmés atteignent nbPostes', async () => {
    const { service, tx } = preparer({ nbConfirmes: 1 });
    const res = await service.decider(gerant, 'c1', 'confirmee');
    expect(res.missionStatut).toBe('pourvue');
    expect(tx.mission.update).toHaveBeenCalledWith(expect.objectContaining({ data: { statut: 'pourvue' } }));
  });

  it('laisse la mission ouverte tant que les postes ne sont pas tous pourvus', async () => {
    const { service, tx } = preparer({ mission: { nbPostes: 2 }, nbConfirmes: 1 });
    const res = await service.decider(gerant, 'c1', 'confirmee');
    expect(res.missionStatut).toBe('ouverte');
    expect(tx.mission.update).not.toHaveBeenCalled();
  });

  it('refuse une confirmation si la mission est déjà pourvue', async () => {
    const { service } = preparer({ mission: { statut: 'pourvue' } });
    await expect(service.decider(gerant, 'c1', 'confirmee')).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('RM-03 : non-chevauchement des missions confirmées', () => {
  it('refuse de confirmer un extra déjà confirmé sur un créneau qui se chevauche', async () => {
    const { service } = preparer({ chevauche: { id: 'autre-candidature' } });
    await expect(service.decider(gerant, 'c1', 'confirmee')).rejects.toBeInstanceOf(ConflictException);
  });

  it('accepte la confirmation quand aucun chevauchement n\'existe', async () => {
    const { service } = preparer({ chevauche: null });
    await expect(service.decider(gerant, 'c1', 'confirmee')).resolves.toMatchObject({ statut: 'confirmee' });
  });
});

describe('RM-01 / 403 : un manager hors périmètre est refusé côté serveur', () => {
  it('refuse la publication dans un service non autorisé', async () => {
    const { service, prisma } = preparer();
    prisma.user.findUnique.mockResolvedValue({ permissions: ['missions:write'], services: [{ serviceId: 's1' }] });
    await expect(service.publier(manager, { serviceId: 's2' } as any)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuse la publication sans la permission missions:write', async () => {
    const { service, prisma } = preparer();
    prisma.user.findUnique.mockResolvedValue({ permissions: [], services: [{ serviceId: 's1' }] });
    await expect(service.publier(manager, { serviceId: 's1' } as any)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuse de décider sur une candidature sans la permission candidatures:decide', async () => {
    const { service, prisma } = preparer();
    prisma.user.findUnique.mockResolvedValue({ permissions: ['missions:read'], services: [{ serviceId: 's1' }] });
    await expect(service.decider(manager, 'c1', 'shortlist')).rejects.toBeInstanceOf(ForbiddenException);
  });
});
