// Filtre de période (dates AAAA-MM-JJ, facultatives).
import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';

const vide = ({ value }: { value: unknown }) => (value === '' ? undefined : value);

export class HistoriqueDto {
  @IsOptional() @Transform(vide) @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date de début invalide' })
  du?: string;

  @IsOptional() @Transform(vide) @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date de fin invalide' })
  au?: string;
}