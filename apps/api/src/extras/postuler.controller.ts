// Route du contrat OpenAPI : POST /missions/:id/candidatures = "un extra postule".
// Contrôleur à part : celui des missions est réservé au gérant et aux managers.
import { Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { ExtrasService } from './extras.service';

@Controller('missions')
@Auth('extra')
export class PostulerController {
  constructor(private readonly service: ExtrasService) {}

  @Post(':id/candidatures')
  postuler(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.postuler(user, id);
  }
}