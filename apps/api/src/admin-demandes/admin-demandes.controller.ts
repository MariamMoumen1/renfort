// Routes /admin/demandes-acces : réservées au rôle admin_renfort (vérifié côté serveur).
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { ListeDemandesDto, ValiderDemandeDto } from './admin-demandes.dto';
import { AdminDemandesService } from './admin-demandes.service';

@Controller('admin/demandes-acces')
@Auth('admin_renfort')
export class AdminDemandesController {
  constructor(private readonly service: AdminDemandesService) {}

  @Get()
  lister(@Query() dto: ListeDemandesDto) {
    return this.service.lister(dto.vue === 'traitees' ? 'traitees' : 'a_traiter');
  }

  @Post(':id/valider')
  @HttpCode(200)
  valider(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ValiderDemandeDto) {
    return this.service.valider(user, id, dto.refId);
  }

  @Post(':id/rejeter')
  @HttpCode(200)
  rejeter(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.rejeter(user, id);
  }

  @Post(':id/regenerer-code')
  @HttpCode(200)
  regenererCode(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.regenererCode(user, id);
  }
}