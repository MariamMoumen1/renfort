// Paramètres acceptés par les routes /admin/journal et /admin/referentiel.
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

const videEnUndefined = ({ value }: { value: unknown }) => (value === '' ? undefined : value);

class PageDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}

export class ListeJournalDto extends PageDto {
  @IsOptional()
  @Transform(videEnUndefined)
  @IsString()
  @MaxLength(60)
  action?: string;
}

export class ListeReferentielDto extends PageDto {
  @IsOptional()
  @Transform(videEnUndefined)
  @IsString()
  @MaxLength(100)
  q?: string;

  // oui = déjà abonnés, non = pas encore abonnés
  @IsOptional()
  @Transform(videEnUndefined)
  @IsIn(['oui', 'non'])
  abonne?: string;
}