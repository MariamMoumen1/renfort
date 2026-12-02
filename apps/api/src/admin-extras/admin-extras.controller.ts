// Routes /admin/extras : réservées au rôle admin_renfort (vérifié côté serveur).
import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { ListeExtrasDto } from './admin-extras.dto';
import { AdminExtrasService } from './admin-extras.service';

@Controller('admin/extras')
@Auth('admin_renfort')
export class AdminExtrasController {
  constructor(private readonly service: AdminExtrasService) {}

  @Get()
  lister(@Query() dto: ListeExtrasDto) {
    return this.service.lister(dto);
  }

  @Post(':id/suspendre')
  @HttpCode(200)
  suspendre(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.suspendre(user, id);
  }

  @Post(':id/reactiver')
  @HttpCode(200)
  reactiver(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.reactiver(user, id);
  }
}