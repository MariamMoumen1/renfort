// Filtres acceptés pour la recherche d'extras (tous facultatifs).
// Un champ vide envoyé par le formulaire est traité comme "non renseigné".
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const videEnUndefined = ({ value }: { value: unknown }) => (value === '' ? undefined : value);

export class RechercheExtrasDto {
  @IsOptional() @Transform(videEnUndefined) @IsString()
  poste?: string;

  @IsOptional() @Transform(videEnUndefined) @IsString()
  ville?: string;

  @IsOptional() @Transform(videEnUndefined) @IsIn(JOURS, { message: 'Jour invalide' })
  jour?: string;

  @IsOptional() @Transform(videEnUndefined) @Matches(HEURE, { message: 'Heure de début invalide (HH:MM)' })
  debut?: string;

  @IsOptional() @Transform(videEnUndefined) @Matches(HEURE, { message: 'Heure de fin invalide (HH:MM)' })
  fin?: string;
}