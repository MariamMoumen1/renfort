// Jetons de session.
//  - accessToken : JWT court (15 min), envoyé à chaque requête.
//  - refreshToken : valeur aléatoire longue (14 jours), stockée en base sous forme d'empreinte,
//    REMPLACÉE à chaque renouvellement (rotation). S'il est réutilisé, on coupe toutes les sessions.
//  - setupToken : JWT de 10 min qui autorise uniquement la création du mot de passe.
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { empreinteBrute, genererJeton } from '../common/crypto';

const ACCES_DUREE_S = Number(process.env.JWT_ACCESS_TTL ?? 900);
const REFRESH_DUREE_MS = Number(process.env.JWT_REFRESH_TTL ?? 1209600) * 1000;

export type Utilisateur = { id: string; email: string; role: string; etablissementId: string | null };

@Injectable()
export class TokensService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private audit: AuditService,
  ) {}

  async emettre(user: Utilisateur) {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
      etablissementId: user.etablissementId,
    });
    const refreshToken = genererJeton();
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: empreinteBrute(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_DUREE_MS),
      },
    });
    return {
      accessToken,
      refreshToken,
      expiresIn: ACCES_DUREE_S,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async renouveler(refreshToken: string) {
    const rt = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: empreinteBrute(refreshToken) },
      include: { user: true },
    });
    if (!rt) throw new UnauthorizedException('Session invalide, reconnectez-vous');

    if (rt.revokedAt) {
      // Jeton déjà utilisé : vol possible -> on coupe toutes les sessions de cet utilisateur
      await this.prisma.refreshToken.updateMany({
        where: { userId: rt.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.audit.journaliser(rt.userId, 'REFRESH_REUTILISE', `user:${rt.userId}`);
      throw new UnauthorizedException('Session invalide, reconnectez-vous');
    }
    if (rt.expiresAt < new Date()) throw new UnauthorizedException('Session expirée, reconnectez-vous');

    await this.prisma.refreshToken.update({ where: { id: rt.id }, data: { revokedAt: new Date() } });
    return this.emettre(rt.user);
  }

  async revoquer(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: empreinteBrute(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  creerJetonSetup(userId: string, accessCodeId: string) {
    return this.jwt.signAsync({ sub: userId, purpose: 'setup', ac: accessCodeId }, { expiresIn: 600 });
  }

  async lireJetonSetup(token: string): Promise<{ userId: string; accessCodeId: string }> {
    const expire = () => new UnauthorizedException('Étape expirée, recommencez la première connexion');
    try {
      const p = await this.jwt.verifyAsync(token);
      if (p.purpose !== 'setup' || !p.ac) throw expire();
      return { userId: p.sub, accessCodeId: p.ac };
    } catch {
      throw expire();
    }
  }
}