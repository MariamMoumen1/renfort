import { Module } from '@nestjs/common';
import { CandidaturesController } from './candidatures.controller';
import { MissionsController } from './missions.controller';
import { MissionsService } from './missions.service';

@Module({
  controllers: [MissionsController, CandidaturesController],
  providers: [MissionsService],
})
export class MissionsModule {}