// PHOTO DE PROFIL de l'extra.
//   POST   /extras/me/photo   : l'extra envoie sa photo (JPG, PNG ou WebP, 4 Mo max)
//   DELETE /extras/me/photo   : l'extra retire sa photo
//   GET    /extras/photo/:id  : affiche la photo d'un extra (404 s'il n'en a pas) -> utilisee par la plateforme
// La photo est enregistree dans apps/api/uploads/extras/<id de l'extra>.<jpg|png|webp>.
import {
  BadRequestException, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException,
  Param, ParseUUIDPipe, Post, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'fs';
import { join } from 'path';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';

const DOSSIER = join(process.cwd(), 'uploads', 'extras');
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// On verifie le VRAI contenu du fichier (et pas seulement ce que le telephone annonce)
function typeReel(b: Buffer): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 4 && b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return 'image/png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function supprimerAnciennes(id: string) {
  for (const ext of Object.values(EXTENSIONS)) {
    const p = join(DOSSIER, `${id}.${ext}`);
    if (existsSync(p)) unlinkSync(p);
  }
}

@Controller('extras')
@Auth('extra')
export class PhotoController {
  constructor(private readonly prisma: PrismaService) {}

  private async extraDe(user: AuthUser) {
    const extra = await this.prisma.extra.findUnique({ where: { userId: user.id } });
    if (!extra) throw new ForbiddenException('Profil extra introuvable');
    return extra;
  }

  @Post('me/photo')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 4 * 1024 * 1024 } }))
  async envoyer(@CurrentUser() user: AuthUser, @UploadedFile() fichier?: { buffer: Buffer }) {
    if (!fichier) throw new BadRequestException('Aucune photo reçue');
    const type = typeReel(fichier.buffer);
    if (!type) throw new BadRequestException('Format accepté : JPG, PNG ou WebP');
    const extra = await this.extraDe(user);
    mkdirSync(DOSSIER, { recursive: true });
    supprimerAnciennes(extra.id);
    writeFileSync(join(DOSSIER, `${extra.id}.${EXTENSIONS[type]}`), fichier.buffer);
    return { photoUrl: `/extras/photo/${extra.id}?v=${Date.now()}` };
  }

  @Delete('me/photo')
  @HttpCode(200)
  async retirer(@CurrentUser() user: AuthUser) {
    const extra = await this.extraDe(user);
    supprimerAnciennes(extra.id);
    return { photoUrl: null };
  }
}

// Affichage public d'une photo (une balise <img> ne peut pas envoyer de jeton). L'adresse contient
// l'identifiant aleatoire (UUID) de l'extra : elle ne se devine pas.
@Controller('extras')
export class PhotoPubliqueController {
  @Get('photo/:id')
  photo(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    for (const [mime, ext] of Object.entries(EXTENSIONS)) {
      const p = join(DOSSIER, `${id}.${ext}`);
      if (existsSync(p)) {
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // la plateforme (port 3001) doit pouvoir l'afficher
        return res.sendFile(p);
      }
    }
    throw new NotFoundException('Pas de photo');
  }
}