import { Module } from '@nestjs/common';
import { ServicesEtabController } from './services-etab.controller';
import { ServicesEtabService } from './services-etab.service';

@Module({
  controllers: [ServicesEtabController],
  providers: [ServicesEtabService],
})
export class ServicesEtabModule {}