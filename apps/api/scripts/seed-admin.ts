// Crée (ou met à jour le mot de passe d') un compte admin RENFORT.
// Lancer :  npm run seed:admin -- admin@renfort.test "MotDePasse-10-caracteres-min"
import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

async function main() {
  const [emailArg, motDePasse] = process.argv.slice(2);
  const email = (emailArg ?? '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !motDePasse || motDePasse.length < 10) {
    console.error('Usage : npm run seed:admin -- email@exemple.test "mot-de-passe-de-10-caracteres-minimum"');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const existant = await prisma.user.findUnique({ where: { email } });
  if (existant && existant.role !== 'admin_renfort') {
    console.error(`Cet email appartient déjà à un compte "${existant.role}" : choisissez un autre email.`);
    process.exit(1);
  }

  const passwordHash = await argon2.hash(motDePasse);
  await prisma.user.upsert({
    where: { email },
    create: { email, role: 'admin_renfort', passwordHash, permissions: [] },
    update: { passwordHash },
  });
  console.log(`Compte admin prêt : ${email}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});