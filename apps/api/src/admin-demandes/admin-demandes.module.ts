import { Module } from '@nestjs/common';
import { AdminDemandesController } from './admin-demandes.controller';
import { AdminDemandesService } from './admin-demandes.service';

@Module({
  controllers: [AdminDemandesController],
  providers: [AdminDemandesService],
})
export class AdminDemandesModule {}