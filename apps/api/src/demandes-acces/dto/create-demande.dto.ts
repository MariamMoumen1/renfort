import { Transform, Type } from 'class-transformer';
import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';

export class CreateDemandeDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  nomContact: string;

  @IsOptional() @IsString() @MaxLength(120)
  fonction?: string;

  @IsEmail({}, { message: 'Email invalide' })
  email: string;

  @IsOptional() @IsString() @MaxLength(30)
  telephone?: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  etablissementSaisi: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/\s/g, '') : value))
  @Matches(/^\d{14}$/, { message: 'Le SIRET doit contenir 14 chiffres' })
  siretSaisi?: string;

  @IsOptional() @IsString() @MaxLength(120)
  ville?: string;

  @IsOptional() @IsString() @MaxLength(500)
  besoin?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  nbExtrasMois?: number;
}