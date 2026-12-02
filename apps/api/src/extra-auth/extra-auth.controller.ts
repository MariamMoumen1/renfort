// Routes /auth/extra/* (app mobile). Débit limité sur chaque route (anti brute-force).
import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { LoginDto } from '../auth/auth.dto';
import { RegisterExtraDto, RenvoyerCodeDto, VerifierEmailExtraDto } from './extra-auth.dto';
import { ExtraAuthService } from './extra-auth.service';

@Controller('auth/extra')
@UseGuards(ThrottlerGuard)
export class ExtraAuthController {
  constructor(private readonly service: ExtraAuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  register(@Body() dto: RegisterExtraDto) {
    return this.service.inscrire(dto);
  }

  @Post('verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  verify(@Body() dto: VerifierEmailExtraDto) {
    return this.service.verifier(dto.email, dto.code);
  }

  @Post('resend')
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  resend(@Body() dto: RenvoyerCodeDto) {
    return this.service.renvoyer(dto.email);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  login(@Body() dto: LoginDto) {
    return this.service.connecter(dto.email, dto.password);
  }
}