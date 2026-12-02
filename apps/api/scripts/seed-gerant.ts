// Crée un gérant de démonstration + son code d'accès (affiché UNE fois).
// Temporaire : plus tard, ce code sera généré par la validation d'une demande dans le back-office.
//
// Lancer :  npx tsx scripts/seed-gerant.ts
//   ou      npx tsx scripts/seed-gerant.ts autre@email.test 14SIRETdu14chiffres
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { empreinte, genererCodeAcces } from '../src/common/crypto';
import { PERMISSIONS } from '../src/common/permissions';

async function main() {
  const prisma = new PrismaClient();
  const email = (process.argv[2] ?? 'gerant@demo.test').toLowerCase();
  const siret = process.argv[3];

  let user = await prisma.user.findUnique({ where: { email } });
  if (user?.passwordHash) {
    console.log(`Le compte ${email} est déjà activé (mot de passe créé). Utilisez la page de connexion.`);
    await prisma.$disconnect();
    return;
  }

  if (!user) {
    const ref = siret
      ? await prisma.etablissementRef.findUnique({ where: { siret } })
      : await prisma.etablissementRef.findFirst({
          where: { etablissement: { is: null } },
          orderBy: { raisonSociale: 'asc' },
        });
    if (!ref) throw new Error("Aucun établissement disponible dans le référentiel (l'import a-t-il été fait ?)");

    const etab = await prisma.etablissement.create({ data: { refId: ref.id } });
    user = await prisma.user.create({
      data: { email, role: 'gerant', etablissementId: etab.id, permissions: [...PERMISSIONS] },
    });
    console.log(`Établissement créé : ${ref.raisonSociale} (SIRET ${ref.siret})`);
  }

  // Nouveau code : les anciens codes non utilisés sont supprimés
  await prisma.accessCode.deleteMany({ where: { userId: user.id, usedAt: null } });
  const code = genererCodeAcces();
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  await prisma.accessCode.create({ data: { userId: user.id, codeHash: empreinte(code), expiresAt } });

  console.log(`\nGérant prêt.\n  email         : ${email}\n  code d'accès  : ${code}   (affiché une seule fois)\n  expire le     : ${expiresAt.toLocaleString('fr-FR')}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});