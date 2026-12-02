// Guard n°1 : "l'utilisateur est-il connecté ?"
// Lit l'en-tête  Authorization: Bearer <jeton>, vérifie la signature et l'expiration du JWT,
// puis place l'utilisateur dans la requête (req.user).
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const entete: string | undefined = req.headers['authorization'];
    const token = entete?.startsWith('Bearer ') ? entete.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Connexion requise');
    try {
      const p = await this.jwt.verifyAsync(token);
      // Un jeton "setup" (création du mot de passe) ne donne accès à rien d'autre
      if (p.purpose) throw new Error('jeton non valable pour cet usage');
      req.user = { id: p.sub, role: p.role, etablissementId: p.etablissementId ?? null };
      return true;
    } catch {
      throw new UnauthorizedException('Session expirée ou invalide');
    }
  }
}