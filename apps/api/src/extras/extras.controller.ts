// Routes /extras/* : réservées au rôle "extra" (vérifié côté serveur). L'extra vient du jeton.
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Put, Query } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { DisponibilitesDto, ListeMissionsDto, MajProfilDto } from './extras.dto';
import { ExtrasService } from './extras.service';

@Controller('extras')
@Auth('extra')
export class ExtrasController {
  constructor(private readonly service: ExtrasService) {}

  @Get('referentiels')
  referentiels() {
    return this.service.referentiels();
  }

  @Get('me')
  profil(@CurrentUser() user: AuthUser) {
    return this.service.profil(user);
  }

  @Patch('me')
  majProfil(@CurrentUser() user: AuthUser, @Body() dto: MajProfilDto) {
    return this.service.majProfil(user, dto);
  }

  @Get('me/disponibilites')
  disponibilites(@CurrentUser() user: AuthUser) {
    return this.service.disponibilites(user);
  }

  @Put('me/disponibilites')
  @HttpCode(200)
  remplacerDisponibilites(@CurrentUser() user: AuthUser, @Body() dto: DisponibilitesDto) {
    return this.service.remplacerDisponibilites(user, dto);
  }

  @Get('me/missions-compatibles')
  missionsCompatibles(@CurrentUser() user: AuthUser, @Query() dto: ListeMissionsDto) {
    return this.service.missionsCompatibles(user, dto);
  }

  @Get('me/missions/:id')
  detailMission(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.detailMission(user, id);
  }

  @Get('me/candidatures')
  mesCandidatures(@CurrentUser() user: AuthUser) {
    return this.service.mesCandidatures(user);
  }
}