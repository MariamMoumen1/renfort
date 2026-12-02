import { Module } from '@nestjs/common';
import { AdminBackofficeController } from './admin-backoffice.controller';
import { AdminBackofficeService } from './admin-backoffice.service';

@Module({
  controllers: [AdminBackofficeController],
  providers: [AdminBackofficeService],
})
export class AdminBackofficeModule {}