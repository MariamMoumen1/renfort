// Routes /missions. Les droits (missions:read / missions:write) sont vérifiés dans le service.
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Auth, CurrentUser, Roles } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { PublierMissionDto } from './missions.dto';
import { MissionsService } from './missions.service';

@Controller('missions')
@Auth('gerant', 'manager')
export class MissionsController {
  constructor(private readonly missions: MissionsService) {}

  @Get()
  lister(@CurrentUser() user: AuthUser) {
    return this.missions.lister(user);
  }

  @Get('apercu')
  apercu(@CurrentUser() user: AuthUser, @Query('poste') poste: string) {
    return this.missions.apercu(user, poste ?? '');
  }

  @Post()
  publier(@CurrentUser() user: AuthUser, @Body() dto: PublierMissionDto) {
    return this.missions.publier(user, dto);
  }

  @Post('demo')
  @Roles('gerant')
  @HttpCode(200)
  demo(@CurrentUser() user: AuthUser) {
    return this.missions.demo(user);
  }

  @Get(':id/candidatures')
  candidatures(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.missions.candidatures(user, id);
  }

  @Patch(':id/annulation')
  annuler(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.missions.annuler(user, id);
  }
}