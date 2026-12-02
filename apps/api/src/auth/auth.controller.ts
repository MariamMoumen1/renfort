// Contrôleur = la liste des routes HTTP. Il ne contient AUCUNE logique : il valide l'entrée (DTO)
// et délègue au service. Le débit est limité sur chaque route (anti brute-force).
import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { Auth, CurrentUser } from './auth.decorators';
import type { AuthUser } from './auth.decorators';
import { FirstLoginDto, LoginDto, RefreshDto, SetPasswordDto, VerifyCodeDto } from './auth.dto';

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('etablissement/first-login') // étape 1
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  firstLogin(@Body() dto: FirstLoginDto) {
    return this.auth.firstLogin(dto.codeAcces, dto.email);
  }

  @Post('verify-code') // étape 2 de la 1re connexion, et 2FA des connexions suivantes
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  verifyCode(@Body() dto: VerifyCodeDto) {
    return this.auth.verifyCode(dto.email, dto.code, dto.purpose);
  }

  @Post('etablissement/set-password') // étape 3
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  setPassword(@Body() dto: SetPasswordDto) {
    return this.auth.setPassword(dto.setupToken, dto.password);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Body() dto: RefreshDto) {
    return this.auth.logout(dto.refreshToken);
  }

  @Get('me')
  @Auth() // route protégée : il faut être connecté
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
}