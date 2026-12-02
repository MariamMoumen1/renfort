// Données acceptées par les routes /admin/demandes-acces.
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

export class ListeDemandesDto {
  // "a_traiter" (par défaut) = nouvelles demandes ; "traitees" = validées ou rejetées
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsIn(['a_traiter', 'traitees'], { message: 'Vue invalide' })
  vue?: string;
}

export class ValiderDemandeDto {
  // Établissement du référentiel choisi par l'admin (facultatif si le SIRET correspond exactement)
  @IsOptional()
  @IsUUID('4', { message: 'Établissement invalide' })
  refId?: string;
}