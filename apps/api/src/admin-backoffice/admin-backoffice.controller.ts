// Routes /admin/import, /admin/referentiel, /admin/journal : réservées au rôle admin_renfort (vérifié côté serveur).
import { Controller, Get, Query } from '@nestjs/common';
import { Auth } from '../auth/auth.decorators';
import { ListeJournalDto, ListeReferentielDto } from './admin-backoffice.dto';
import { AdminBackofficeService } from './admin-backoffice.service';

@Controller('admin')
@Auth('admin_renfort')
export class AdminBackofficeController {
  constructor(private readonly service: AdminBackofficeService) {}

  @Get('import/rapport')
  rapportImport() {
    return this.service.rapportImport();
  }

  @Get('referentiel')
  referentiel(@Query() dto: ListeReferentielDto) {
    return this.service.referentiel(dto);
  }

  @Get('journal')
  journal(@Query() dto: ListeJournalDto) {
    return this.service.journal(dto);
  }
}