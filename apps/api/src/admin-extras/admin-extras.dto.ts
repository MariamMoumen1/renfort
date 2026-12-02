// Filtres de la liste des extras (back-office) : recherche libre + statut.
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

const videEnUndefined = ({ value }: { value: unknown }) => (value === '' ? undefined : value);

export class ListeExtrasDto {
  @IsOptional() @Transform(videEnUndefined) @IsString() @MaxLength(80)
  q?: string;

  @IsOptional() @Transform(videEnUndefined) @IsIn(['actif', 'suspendu'], { message: 'Statut invalide' })
  statut?: string;
}