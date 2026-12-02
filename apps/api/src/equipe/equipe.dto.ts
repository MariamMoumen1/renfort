// Données acceptées pour inviter ou modifier un manager.
// On valide que les permissions font partie des 4 permissions connues.
import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsEmail, IsIn, IsUUID } from 'class-validator';
import { PERMISSIONS } from '../common/permissions';

export class ModifierManagerDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Choisissez au moins un service' })
  @IsUUID('4', { each: true, message: 'Service invalide' })
  serviceIds: string[];

  @IsArray()
  @IsIn(PERMISSIONS, { each: true, message: 'Permission inconnue' })
  permissions: string[];
}

export class InviterManagerDto extends ModifierManagerDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Email invalide' })
  email: string;
}