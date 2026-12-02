// DTO = "Data Transfer Object" : décrit et VALIDE ce que le client a le droit d'envoyer.
// Grâce au ValidationPipe (main.ts), une requête invalide est refusée (400) avant d'atteindre le service.
import { IsEmail, IsIn, IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class FirstLoginDto {
  @IsString()
  @Matches(/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/, {
    message: "Le code d'accès doit avoir le format XXXX-XXXX-XXXX",
  })
  codeAcces: string;

  @IsEmail({}, { message: 'Email invalide' })
  email: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Email invalide' })
  email: string;

  @IsString() @IsNotEmpty({ message: 'Mot de passe requis' })
  password: string;
}

export class VerifyCodeDto {
  @IsEmail({}, { message: 'Email invalide' })
  email: string;

  @Matches(/^\d{6}$/, { message: 'Le code doit contenir 6 chiffres' })
  code: string;

  @IsIn(['first-login', 'login'])
  purpose: 'first-login' | 'login';
}

export class SetPasswordDto {
  @IsString() @IsNotEmpty()
  setupToken: string;

  @IsString()
  @MinLength(10, { message: 'Le mot de passe doit contenir au moins 10 caractères' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Le mot de passe doit contenir au moins une lettre et un chiffre',
  })
  password: string;
}

export class RefreshDto {
  @IsString() @IsNotEmpty()
  refreshToken: string;
}