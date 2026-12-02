// Données acceptées pour créer un service (Salle, Cuisine, Bar, Réception...).
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreerServiceDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Le nom du service doit contenir au moins 2 caractères' })
  @MaxLength(60, { message: 'Le nom du service est trop long (60 caractères maximum)' })
  nom: string;
}