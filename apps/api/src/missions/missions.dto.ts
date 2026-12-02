// Données acceptées pour publier une mission (contrat OpenAPI : MissionInput).
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { CODES_POSTES } from '../common/postes';

export class PublierMissionDto {
  @IsUUID('4', { message: 'Service invalide' })
  serviceId: string;

  @IsIn(CODES_POSTES, { message: 'Poste inconnu' })
  poste: string;

  @IsISO8601({}, { message: 'Date de début invalide' })
  debut: string;

  @IsISO8601({}, { message: 'Date de fin invalide' })
  fin: string;

  @IsNumber({}, { message: 'Taux horaire invalide' })
  @Min(0)
  tauxHoraire: number;

  @IsInt({ message: 'Nombre de postes invalide' })
  @Min(1, { message: 'Au moins 1 poste' })
  nbPostes: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(1000, { message: 'Description trop longue (1000 caractères maximum)' })
  description?: string;
}