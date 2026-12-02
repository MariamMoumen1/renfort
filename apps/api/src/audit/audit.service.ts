// Journal d'audit : trace "qui a fait quoi, quand, sur quelle ressource".
// Exigé par le cahier des charges pour les actions sensibles (connexion, validation, confirmation...).
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  journaliser(userId: string | null, action: string, resource?: string) {
    return this.prisma.auditLog.create({ data: { userId, action, resource } });
  }
}