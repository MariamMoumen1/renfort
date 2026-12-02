import { Module } from '@nestjs/common';
import { ExtraAuthController } from './extra-auth.controller';
import { ExtraAuthService } from './extra-auth.service';

@Module({
  controllers: [ExtraAuthController],
  providers: [ExtraAuthService],
})
export class ExtraAuthModule {}