// Les parcours de connexion. Ce service orchestre : il s'appuie sur
//   OtpService (code email), TokensService (sessions) et AuditService (journal).
//
// Première connexion du gérant (3 étapes) :
//   1. firstLogin   : code d'accès + email  -> envoi d'un code à 6 chiffres
//   2. verifyCode   : code reçu             -> jeton "setup" (10 min)
//   3. setPassword  : nouveau mot de passe  -> code d'accès consommé, session ouverte
// Connexions suivantes :
//   login (email + mot de passe) -> verifyCode (2FA) -> session ouverte
import { GoneException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { empreinte } from '../common/crypto';
import { ObjetOtp, OTP_DUREE_SECONDES, OtpService } from './otp.service';
import { TokensService, Utilisateur } from './tokens.service';

const MESSAGE_CODE_ENVOYE = 'Un code à 6 chiffres vient de vous être envoyé par email.';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private otp: OtpService,
    private tokens: TokensService,
  ) {}

  private async ouvrirSession(user: Utilisateur) {
    const session = await this.tokens.emettre(user);
    await this.audit.journaliser(user.id, 'LOGIN', `user:${user.id}`);
    return session;
  }

  // ---------- Étape 1 : code d'accès + email ----------
  async firstLogin(codeAcces: string, email: string) {
    // On retrouve le code grâce à son empreinte : le code en clair n'est jamais en base
    const ac = await this.prisma.accessCode.findUnique({
      where: { codeHash: empreinte(codeAcces) },
      include: { user: true },
    });

    // Même réponse si le code n'existe pas ou si l'email ne correspond pas
    if (!ac || ac.user.email !== email.toLowerCase()) {
      await this.audit.journaliser(null, 'FIRST_LOGIN_ECHEC', `email:${email.toLowerCase()}`);
      throw new UnauthorizedException("Code d'accès ou email invalide");
    }
    if (ac.usedAt || ac.expiresAt < new Date()) {
      throw new GoneException("Ce code d'accès a expiré ou a déjà été utilisé. Contactez RENFORT.");
    }

    await this.otp.envoyer(ac.user, 'first-login', ac.id);
    await this.audit.journaliser(ac.user.id, 'FIRST_LOGIN_CODE_ENVOYE', `user:${ac.user.id}`);
    return { message: MESSAGE_CODE_ENVOYE, expiresInSeconds: OTP_DUREE_SECONDES };
  }

  // ---------- Étape 2 (et 2FA des connexions suivantes) : code à 6 chiffres ----------
  async verifyCode(email: string, code: string, objet: ObjetOtp) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) throw new UnauthorizedException('Code invalide ou expiré');

    const accessCodeId = await this.otp.verifier(user.id, code, objet);

    if (objet === 'first-login') {
      if (!accessCodeId) throw new UnauthorizedException('Code invalide ou expiré');
      return { setupToken: await this.tokens.creerJetonSetup(user.id, accessCodeId) };
    }
    return this.ouvrirSession(user);
  }

  // ---------- Étape 3 : création du mot de passe ----------
  async setPassword(setupToken: string, password: string) {
    const { userId, accessCodeId } = await this.tokens.lireJetonSetup(setupToken);

    const passwordHash = await argon2.hash(password); // argon2id : algorithme recommandé
    const maintenant = new Date();

    const user = await this.prisma.$transaction(async (tx) => {
      // Usage unique : le code d'accès est consommé ICI, de façon atomique.
      // Si deux requêtes arrivent en même temps, une seule peut passer (count === 1).
      const consomme = await tx.accessCode.updateMany({
        where: { id: accessCodeId, userId, usedAt: null, expiresAt: { gt: maintenant } },
        data: { usedAt: maintenant },
      });
      if (consomme.count !== 1) {
        throw new GoneException("Ce code d'accès a expiré ou a déjà été utilisé. Contactez RENFORT.");
      }
      return tx.user.update({ where: { id: userId }, data: { passwordHash } });
    });

    await this.audit.journaliser(user.id, 'MOT_DE_PASSE_CREE', `user:${user.id}`);
    return this.ouvrirSession(user);
  }

  // ---------- Connexion : email + mot de passe, puis code par email ----------
  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    const motDePasseOk = user?.passwordHash ? await argon2.verify(user.passwordHash, password) : false;

    // Même message dans tous les cas : on ne révèle pas si l'email existe
    if (!user || !motDePasseOk) {
      await this.audit.journaliser(user?.id ?? null, 'LOGIN_ECHEC', `email:${email.toLowerCase()}`);
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    await this.otp.envoyer(user, 'login');
    return { requires2fa: true, message: MESSAGE_CODE_ENVOYE };
  }

  refresh(refreshToken: string) {
    return this.tokens.renouveler(refreshToken);
  }

  async logout(refreshToken: string) {
    await this.tokens.revoquer(refreshToken);
    return { message: 'Déconnecté' };
  }

  // ---------- Qui suis-je ? (sert à construire le menu de l'interface) ----------
  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        etablissement: { include: { ref: true, services: true } },
        services: { include: { service: true } },
      },
    });
    if (!user) throw new UnauthorizedException('Session invalide');

    // Le gérant voit tous les services ; un manager seulement les siens
    const services =
      user.role === 'gerant'
        ? (user.etablissement?.services ?? [])
        : user.services.map((s) => s.service);

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions,
      etablissement: user.etablissement
        ? {
            id: user.etablissement.id,
            nom: user.etablissement.ref.enseigne ?? user.etablissement.ref.raisonSociale,
          }
        : null,
      services: services.map((s) => ({ id: s.id, nom: s.nom })),
    };
  }
}