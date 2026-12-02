// Compte de l'extra (EX-01) : inscription -> code email -> session ; connexion email + mot de passe.
// On réutilise OtpService (code à 6 chiffres, 10 min, 5 essais) et TokensService (JWT court + refresh avec rotation).
//   RGPD : consentement horodaté ; extras majeurs uniquement (date de naissance contrôlée).
import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { OTP_DUREE_SECONDES, OtpService } from '../auth/otp.service';
import { TokensService } from '../auth/tokens.service';
import { RegisterExtraDto } from './extra-auth.dto';

const MESSAGE_CODE_ENVOYE = 'Un code à 6 chiffres vient de vous être envoyé par email.';

@Injectable()
export class ExtraAuthService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private otp: OtpService,
    private tokens: TokensService,
  ) {}

  // Date au format AAAA-MM-JJ, réelle (pas de 30 février), et au moins 18 ans
  private dateMajeure(texte: string): Date {
    const naissance = new Date(`${texte}T00:00:00.000Z`);
    if (isNaN(naissance.getTime()) || naissance.toISOString().slice(0, 10) !== texte || naissance.getUTCFullYear() < 1900) {
      throw new BadRequestException('Date de naissance invalide');
    }
    const limite = new Date();
    limite.setUTCFullYear(limite.getUTCFullYear() - 18);
    if (naissance > limite) throw new BadRequestException('Vous devez être majeur(e) pour vous inscrire');
    return naissance;
  }

  private async ouvrirSession(user: { id: string; email: string; role: string; etablissementId: string | null }) {
    const session = await this.tokens.emettre(user);
    await this.audit.journaliser(user.id, 'LOGIN', `user:${user.id}`);
    return session;
  }

  // ---------- Étape 1 : inscription ----------
  async inscrire(dto: RegisterExtraDto) {
    const email = dto.email.trim().toLowerCase();
    const naissance = this.dateMajeure(dto.dateNaissance);

    const existe =
      (await this.prisma.user.findUnique({ where: { email } })) ??
      (await this.prisma.extra.findUnique({ where: { email } }));
    if (existe) throw new ConflictException('Un compte existe déjà avec cet email');

    const passwordHash = await argon2.hash(dto.password); // argon2id
    const user = await this.prisma
      .$transaction(async (tx) => {
        const u = await tx.user.create({ data: { email, passwordHash, role: 'extra', permissions: [] } });
        await tx.extra.create({
          data: {
            userId: u.id,
            email,
            prenom: dto.prenom,
            nom: dto.nom,
            postes: [],
            dateNaissance: naissance,
            consentementAt: new Date(), // consentement explicite, horodaté
          },
        });
        return u;
      })
      .catch((e: unknown) => {
        if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Un compte existe déjà avec cet email');
        throw e;
      });

    await this.otp.envoyer(user, 'inscription');
    await this.audit.journaliser(user.id, 'EXTRA_INSCRIT', `user:${user.id}`);
    return { message: MESSAGE_CODE_ENVOYE, expiresInSeconds: OTP_DUREE_SECONDES };
  }

  // ---------- Étape 2 : code reçu par email -> compte vérifié + session ouverte ----------
  async verifier(email: string, code: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { extra: true },
    });
    if (!user || user.role !== 'extra' || !user.extra) throw new UnauthorizedException('Code invalide ou expiré');

    await this.otp.verifier(user.id, code, 'inscription');
    await this.prisma.extra.update({ where: { id: user.extra.id }, data: { emailVerifieAt: new Date() } });
    await this.audit.journaliser(user.id, 'EXTRA_EMAIL_VERIFIE', `user:${user.id}`);
    return this.ouvrirSession(user);
  }

  // Renvoyer le code (même réponse que le compte existe ou non : on ne révèle rien)
  async renvoyer(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { extra: true },
    });
    if (user?.role === 'extra' && user.extra && !user.extra.emailVerifieAt) {
      await this.otp.envoyer(user, 'inscription');
    }
    return { message: MESSAGE_CODE_ENVOYE, expiresInSeconds: OTP_DUREE_SECONDES };
  }

  // ---------- Connexion : email + mot de passe ----------
  async connecter(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { extra: true },
    });
    const motDePasseOk = user?.role === 'extra' && user.passwordHash ? await argon2.verify(user.passwordHash, password) : false;

    if (!user || !user.extra || !motDePasseOk) {
      await this.audit.journaliser(user?.id ?? null, 'LOGIN_ECHEC', `email:${email.trim().toLowerCase()}`);
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }
    if (user.extra.statut !== 'actif') throw new ForbiddenException('Ce compte est suspendu. Contactez RENFORT.');
    if (!user.extra.emailVerifieAt) {
      // Compte jamais vérifié : on renvoie un code, l'app ouvre l'écran de saisie du code
      await this.otp.envoyer(user, 'inscription');
      throw new ForbiddenException('Email non vérifié. Un nouveau code vient de vous être envoyé.');
    }
    return this.ouvrirSession(user);
  }
}