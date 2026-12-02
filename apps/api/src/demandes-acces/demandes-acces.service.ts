import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { CreateDemandeDto } from './dto/create-demande.dto';

@Injectable()
export class DemandesAccesService {
  private readonly logger = new Logger(DemandesAccesService.name);

  constructor(private prisma: PrismaService, private mail: MailService) {}

  async creer(dto: CreateDemandeDto) {
    const demande = await this.prisma.demandeAcces.create({
      data: {
        ...dto,
        email: dto.email.toLowerCase(),
        idFormulaire: `W-${Date.now().toString(36).toUpperCase()}`,
      },
    });

    // Notification à l'équipe : si l'email échoue, la demande reste enregistrée
    try {
      await this.mail.send(
        process.env.TEAM_EMAIL ?? 'equipe@renfort.test',
        `Nouvelle demande d'accès : ${dto.etablissementSaisi}`,
        [
          `Établissement : ${dto.etablissementSaisi}`,
          `SIRET saisi : ${dto.siretSaisi ?? 'non renseigné'}`,
          `Ville : ${dto.ville ?? '-'}`,
          `Contact : ${dto.nomContact} (${dto.fonction ?? '-'})`,
          `Email : ${dto.email}`,
          `Téléphone : ${dto.telephone ?? '-'}`,
          `Besoin : ${dto.besoin ?? '-'} · ${dto.nbExtrasMois ?? '?'} extras/mois`,
        ].join('\n'),
      );
    } catch (e) {
      this.logger.warn(`Notification équipe non envoyée : ${(e as Error).message}`);
    }

    return { id: demande.id, message: "Votre demande a bien été envoyée. L'équipe RENFORT vous recontactera." };
  }
}