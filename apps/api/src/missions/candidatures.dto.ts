// Corps de PATCH /candidatures/:id : le nouveau statut voulu.
// "envoyee" = remettre la candidature dans la colonne "Reçues" (retour en arrière).
import { IsIn } from 'class-validator';

export class DeciderCandidatureDto {
  @IsIn(['envoyee', 'shortlist', 'confirmee', 'refusee'], { message: 'Statut invalide' })
  statut!: 'envoyee' | 'shortlist' | 'confirmee' | 'refusee';
}