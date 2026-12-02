// Route /historique : gérant ou manager connecté ; la permission missions:read est vérifiée dans le service.
import { Controller, Get, Query } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { HistoriqueDto } from './historique.dto';
import { HistoriqueService } from './historique.service';

@Controller('historique')
@Auth('gerant', 'manager')
export class HistoriqueController {
  constructor(private readonly service: HistoriqueService) {}

  @Get()
  lister(@CurrentUser() user: AuthUser, @Query() dto: HistoriqueDto) {
    return this.service.lister(user, dto);
  }
}