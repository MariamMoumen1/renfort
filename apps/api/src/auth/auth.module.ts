// Module = regroupe les fichiers d'une même fonctionnalité.
// @Global : le JwtService et les guards sont utilisables dans les autres modules (missions, équipe...).
import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OtpService } from './otp.service';
import { TokensService } from './tokens.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret) throw new Error('JWT_SECRET manquant dans apps/api/.env');
        return { secret, signOptions: { expiresIn: Number(process.env.JWT_ACCESS_TTL ?? 900) } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, OtpService, TokensService],
  exports: [OtpService, TokensService],
})
export class AuthModule {}