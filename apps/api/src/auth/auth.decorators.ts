// Décorateurs pour protéger les routes simplement :
//   @Auth()            -> connexion obligatoire
//   @Auth('gerant')    -> connexion + rôle "gerant" obligatoire (sinon 403)
//   @Roles('gerant')   -> sur une méthode : restreint le rôle exigé par @Auth de la classe
//   @CurrentUser()     -> récupère l'utilisateur connecté dans le contrôleur
import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

export type AuthUser = { id: string; role: string; etablissementId: string | null };

export const Auth = (...roles: string[]) =>
  applyDecorators(SetMetadata('roles', roles), UseGuards(JwtAuthGuard, RolesGuard));

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);

export const CurrentUser = createParamDecorator(
  (_donnee: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);