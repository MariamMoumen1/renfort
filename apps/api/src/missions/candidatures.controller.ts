// Route /candidatures/:id : shortlister, confirmer ou refuser (permission candidatures:decide).
import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { DeciderCandidatureDto } from './candidatures.dto';
import { MissionsService } from './missions.service';

@Controller('candidatures')
@Auth('gerant', 'manager')
export class CandidaturesController {
  constructor(private readonly missions: MissionsService) {}

  @Patch(':id')
  decider(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DeciderCandidatureDto,
  ) {
    return this.missions.decider(user, id, dto.statut);
  }
}