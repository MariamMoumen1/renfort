import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { DemandesAccesService } from './demandes-acces.service';
import { CreateDemandeDto } from './dto/create-demande.dto';

@Controller('public/demandes-acces')
@UseGuards(ThrottlerGuard)
export class DemandesAccesController {
  constructor(private readonly service: DemandesAccesService) {}

  // Route publique, limitée à 5 envois par minute et par adresse IP
  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  creer(@Body() dto: CreateDemandeDto) {
    return this.service.creer(dto);
  }
}