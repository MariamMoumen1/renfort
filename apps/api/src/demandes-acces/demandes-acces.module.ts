import { Module } from '@nestjs/common';
import { DemandesAccesController } from './demandes-acces.controller';
import { DemandesAccesService } from './demandes-acces.service';

@Module({
  controllers: [DemandesAccesController],
  providers: [DemandesAccesService],
})
export class DemandesAccesModule {}