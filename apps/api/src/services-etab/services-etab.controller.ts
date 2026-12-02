// Routes /services. Tout le monde (gérant, manager) peut LIRE ; seul le gérant peut créer/supprimer.
import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Auth, CurrentUser, Roles } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { CreerServiceDto } from './services-etab.dto';
import { ServicesEtabService } from './services-etab.service';

@Controller('services')
@Auth('gerant', 'manager')
export class ServicesEtabController {
  constructor(private readonly services: ServicesEtabService) {}

  @Get()
  lister(@CurrentUser() user: AuthUser) {
    return this.services.lister(user);
  }

  @Post()
  @Roles('gerant')
  creer(@CurrentUser() user: AuthUser, @Body() dto: CreerServiceDto) {
    return this.services.creer(user, dto.nom);
  }

  @Delete(':id')
  @Roles('gerant')
  @HttpCode(200)
  supprimer(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.services.supprimer(user, id);
  }
}