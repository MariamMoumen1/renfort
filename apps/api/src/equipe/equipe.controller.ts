// Routes /equipe : réservées au gérant (vérifié côté serveur par @Auth('gerant')).
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { InviterManagerDto, ModifierManagerDto } from './equipe.dto';
import { EquipeService } from './equipe.service';

@Controller('equipe')
@Auth('gerant')
export class EquipeController {
  constructor(private readonly equipe: EquipeService) {}

  @Get()
  lister(@CurrentUser() user: AuthUser) {
    return this.equipe.lister(user);
  }

  @Post('managers')
  inviter(@CurrentUser() user: AuthUser, @Body() dto: InviterManagerDto) {
    return this.equipe.inviter(user, dto);
  }

  @Patch('managers/:id')
  modifier(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModifierManagerDto,
  ) {
    return this.equipe.modifier(user, id, dto);
  }

  @Post('managers/:id/invitation')
  @HttpCode(200)
  renvoyerInvitation(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.equipe.renvoyerInvitation(user, id);
  }
}