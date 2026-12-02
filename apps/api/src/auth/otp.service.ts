// Code à 6 chiffres envoyé par email (2FA).
// Règles : valable 10 minutes, 5 essais maximum, stocké sous forme d'empreinte (jamais en clair),
// supprimé dès qu'il a servi.
import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { AuditService } from '../audit/audit.service';
import { egal, empreinteBrute, genererOtp } from '../common/crypto';

export type ObjetOtp = 'login' | 'first-login' | 'inscription';

const DUREE_MS = 10 * 60 * 1000;
const ESSAIS_MAX = 5;
export const OTP_DUREE_SECONDES = DUREE_MS / 1000;

@Injectable()
export class OtpService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private audit: AuditService,
  ) {}

  // Génère un code, le stocke (empreinte) et l'envoie par email. Un nouveau code remplace l'ancien.
  async envoyer(user: { id: string; email: string }, objet: ObjetOtp, accessCodeId?: string) {
    const code = genererOtp();
    await this.prisma.otpCode.deleteMany({ where: { userId: user.id, purpose: objet } });
    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        purpose: objet,
        accessCodeId: accessCodeId ?? null,
        codeHash: empreinteBrute(`${user.id}:${code}`),
        expiresAt: new Date(Date.now() + DUREE_MS),
      },
    });
    await this.mail.send(
      user.email,
      'Votre code de connexion RENFORT',
      `Votre code : ${code}\n\nIl est valable 10 minutes (5 essais maximum).\n` +
        `Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.`,
    );
  }

  // Vérifie le code saisi. Si OK : le code est supprimé et on renvoie l'id du code d'accès lié (ou null).
  async verifier(userId: string, code: string, objet: ObjetOtp): Promise<string | null> {
    const invalide = () => new UnauthorizedException('Code invalide ou expiré');

    const otp = await this.prisma.otpCode.findFirst({
      where: { userId, purpose: objet },
      orderBy: { expiresAt: 'desc' },
    });
    if (!otp || otp.expiresAt < new Date()) throw invalide();
    if (otp.attempts >= ESSAIS_MAX) {
      throw new HttpException("Trop d'essais. Demandez un nouveau code.", HttpStatus.TOO_MANY_REQUESTS);
    }

    if (!egal(empreinteBrute(`${userId}:${code}`), otp.codeHash)) {
      await this.prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      await this.audit.journaliser(userId, 'OTP_ECHEC', `objet:${objet}`);
      throw invalide();
    }

    await this.prisma.otpCode.delete({ where: { id: otp.id } });
    return otp.accessCodeId;
  }
}