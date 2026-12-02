// Module racine : assemble toutes les briques de l'API.
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { DemandesAccesModule } from './demandes-acces/demandes-acces.module';
import { ServicesEtabModule } from './services-etab/services-etab.module';
import { EquipeModule } from './equipe/equipe.module';
import { MissionsModule } from './missions/missions.module';
import { RechercheExtrasModule } from './recherche-extras/recherche-extras.module';
import { HistoriqueModule } from './historique/historique.module';
import { AdminDemandesModule } from './admin-demandes/admin-demandes.module';
import { AdminBackofficeModule } from './admin-backoffice/admin-backoffice.module';
import { ExtraAuthModule } from './extra-auth/extra-auth.module';
import { ExtrasModule } from './extras/extras.module';
import { AdminExtrasModule } from './admin-extras/admin-extras.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]), // limite par défaut : 60 requêtes/minute/IP
    PrismaModule,
    MailModule,
    AuditModule,
    AuthModule,
    DemandesAccesModule,
    ServicesEtabModule,
    EquipeModule,
    MissionsModule,
    RechercheExtrasModule,
    HistoriqueModule,
    AdminDemandesModule,
    AdminBackofficeModule,
    ExtraAuthModule,
    ExtrasModule,
    AdminExtrasModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}