// Petit utilitaire : l'établissement de l'utilisateur connecté.
// Il vient du jeton (signé par le serveur), jamais du corps de la requête :
// un utilisateur ne peut donc pas agir sur l'établissement d'un autre.
import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.decorators';

export function etablissementDe(user: AuthUser): string {
  if (!user.etablissementId) throw new ForbiddenException('Aucun établissement associé à ce compte');
  return user.etablissementId;
}