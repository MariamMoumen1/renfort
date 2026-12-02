// Vérifie qu'un utilisateur a une permission. Le gérant les a toutes ;
// pour un manager, on relit ses permissions en base à chaque requête (effet immédiat si le gérant les change).
import { ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.decorators';
import type { Permission } from './permissions';

export async function exigerPermission(prisma: PrismaService, user: AuthUser, permission: Permission) {
  if (user.role === 'gerant') return;
  const u = await prisma.user.findUnique({ where: { id: user.id }, select: { permissions: true } });
  if (!u || !u.permissions.includes(permission)) {
    throw new ForbiddenException("Vous n'avez pas la permission d'accéder à cette page");
  }
}