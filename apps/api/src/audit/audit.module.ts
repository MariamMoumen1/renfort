import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';

// @Global : AuditService est utilisable partout sans réimporter le module
@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}