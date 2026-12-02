import { Module } from '@nestjs/common';
import { RechercheExtrasController } from './recherche-extras.controller';
import { RechercheExtrasService } from './recherche-extras.service';
import { ScoringService } from '../scoring/scoring.service';

@Module({
  controllers: [RechercheExtrasController],
  providers: [RechercheExtrasService, ScoringService],
})
export class RechercheExtrasModule {}