// Routes /recherche-extras : gérant ou manager connecté ; la permission extras:search est vérifiée dans le service.
import { Controller, Get, Query } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { RechercheExtrasDto } from './recherche-extras.dto';
import { RechercheExtrasService } from './recherche-extras.service';

@Controller('recherche-extras')
@Auth('gerant', 'manager')
export class RechercheExtrasController {
  constructor(private readonly service: RechercheExtrasService) {}

  @Get('referentiels')
  referentiels() {
    return this.service.referentiels();
  }

  @Get()
  rechercher(@CurrentUser() user: AuthUser, @Query() dto: RechercheExtrasDto) {
    return this.service.rechercher(user, dto);
  }
}