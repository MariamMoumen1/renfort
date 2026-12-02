// Données acceptées par les routes /extras/me/*.
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { CODES_POSTES } from '../common/postes';
import { JOURS } from './creneaux';

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const videEnUndefined = ({ value }: { value: unknown }) => (value === '' ? undefined : value);

// Tous les champs sont facultatifs : on n'envoie que ce qui change
export class MajProfilDto {
  @IsOptional() @IsArray() @ArrayMaxSize(12) @ArrayUnique()
  @IsIn(CODES_POSTES, { each: true, message: 'Poste inconnu' })
  postes?: string[];

  @IsOptional() @IsInt({ message: "Années d'expérience invalides" }) @Min(0) @Max(50)
  experience?: number;

  @IsOptional() @IsString() @MaxLength(80)
  ville?: string;

  @IsOptional() @IsInt({ message: 'Rayon invalide' }) @Min(1, { message: 'Rayon minimum : 1 km' }) @Max(50, { message: 'Rayon maximum : 50 km' })
  rayonKm?: number;

  // Visible par l'établissement seulement après confirmation (RGPD)
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @Matches(/^\+?[0-9 .-]{8,20}$/, { message: 'Téléphone invalide' })
  telephone?: string | null;
}

export class CreneauDto {
  @IsIn(JOURS, { message: 'Jour invalide' })
  jour: string;

  @Matches(HEURE, { message: 'Heure de début invalide (HH:MM)' })
  debut: string;

  @Matches(HEURE, { message: 'Heure de fin invalide (HH:MM)' })
  fin: string;
}

export class DisponibilitesDto {
  @IsArray() @ArrayMaxSize(21) @ValidateNested({ each: true }) @Type(() => CreneauDto)
  creneaux: CreneauDto[];
}

export class ListeMissionsDto {
  @IsOptional() @Transform(videEnUndefined) @IsUUID('4', { message: 'Curseur invalide' })
  cursor?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit?: number;
}