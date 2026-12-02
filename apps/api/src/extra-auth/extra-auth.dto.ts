// Données acceptées par les routes /auth/extra/* (app mobile).
import { Transform } from 'class-transformer';
import { Equals, IsBoolean, IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const nettoyer = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RegisterExtraDto {
  @Transform(nettoyer) @IsEmail({}, { message: 'Email invalide' }) @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(10, { message: 'Le mot de passe doit contenir au moins 10 caractères' })
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, { message: 'Le mot de passe doit contenir au moins une lettre et un chiffre' })
  password: string;

  @Transform(nettoyer) @IsString() @IsNotEmpty({ message: 'Prénom requis' }) @MaxLength(60)
  prenom: string;

  @Transform(nettoyer) @IsString() @IsNotEmpty({ message: 'Nom requis' }) @MaxLength(60)
  nom: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date de naissance invalide (AAAA-MM-JJ)' })
  dateNaissance: string;

  @IsBoolean({ message: 'Consentement requis' })
  @Equals(true, { message: 'Vous devez accepter les CGU et la politique de confidentialité' })
  consentementCgu: boolean;
}

export class VerifierEmailExtraDto {
  @Transform(nettoyer) @IsEmail({}, { message: 'Email invalide' })
  email: string;

  @Matches(/^\d{6}$/, { message: 'Le code doit contenir 6 chiffres' })
  code: string;
}

export class RenvoyerCodeDto {
  @Transform(nettoyer) @IsEmail({}, { message: 'Email invalide' })
  email: string;
}