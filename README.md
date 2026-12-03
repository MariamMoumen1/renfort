# RENFORT

Plateforme de mise en relation entre **extras** de l'hôtellerie-restauration et **établissements** qui ont besoin de renfort sous 48 h. Projet réalisé pour le cas pratique « Architecture full-stack » (SQWAD). RENFORT est une entreprise fictive, toutes les données sont fictives.

| Brique | Technologies | Dossier |
|---|---|---|
| API REST (`/api/v1`) | NestJS 12, TypeScript, Prisma, PostgreSQL, Argon2, JWT, Nodemailer | [`apps/api`](apps/api) |
| Plateforme web + back-office | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 | [`apps/web`](apps/web) |
| Application mobile Extra | React Native, Expo SDK 58, React Navigation, SecureStore | [`apps/mobile`](apps/mobile) |

## Documentation

- [`ARCHITECTURE.md`](ARCHITECTURE.md) : schémas C4, modèle de données, diagrammes de séquence, sécurité, RGPD, limites
- [`docs/adr`](docs/adr) : base de données, authentification, temps réel, hébergement
- [`docs/openapi.yaml`](docs/openapi.yaml) : contrat d'API (51 opérations)
- Rapport d'import : généré dans `apps/api/reports/import-report.json` par `npm run import` (non versionné)

## Prérequis

Node.js 22 ou plus, npm, Docker Desktop.

## Démarrage

Toutes les commandes sont données pour **PowerShell** (Windows), depuis la racine du dépôt.

### 1. Base de données et messagerie de test

```powershell
docker compose up -d
```

Lance PostgreSQL et Mailpit (les emails d'OTP et de vérification y arrivent ; interface par défaut sur http://localhost:8025). Vérifie les ports et les identifiants dans `docker-compose.yml` et reporte-les dans `DATABASE_URL`, `SMTP_HOST` et `SMTP_PORT`.

### 2. API

```powershell
cd apps/api
Copy-Item .env.example .env
```

Renseigne `.env` : `DATABASE_URL`, `JWT_SECRET`, `HASH_PEPPER` (chaînes longues et aléatoires), `CORS_ORIGINS=http://localhost:3001`, `WEB_URL=http://localhost:3001`, `SMTP_*`, `MAIL_FROM`, `TEAM_EMAIL`.

```powershell
npm install
npx prisma migrate deploy
npx prisma generate
npm run start:dev
```

L'API écoute sur `http://localhost:3000/api/v1` (variable `API_PORT`).

### 3. Import des données et seed de démonstration

```powershell
cd apps/api
npm run import -- --dry-run
npm run import
npm run import:dispo
npm run seed:admin -- admin@renfort.test "MotDePasse-10-caracteres-min"
npx tsx scripts/seed-gerant.ts
```

- `--dry-run` simule l'import sans rien écrire. L'import est **idempotent** (relançable sans doublon) et écrit son rapport d'anomalies dans `apps/api/reports/import-report.json`.
- Les fichiers sources sont lus dans le dossier `data/` à la racine.
- `seed-gerant` affiche **une seule fois** le code d'accès du gérant de démonstration.

### 4. Plateforme web

```powershell
cd apps/web
Copy-Item .env.example .env.local
npm install
npm run dev
```

Disponible sur http://localhost:3001 (`NEXT_PUBLIC_API_URL` pointe vers l'API).

### 5. Application mobile

```powershell
cd apps/mobile
Copy-Item .env.example .env
npm install
npm start
```

Dans `.env`, remplace `localhost` par l'adresse IP de ton ordinateur sur le réseau local si tu testes sur un téléphone. Scanne le QR code avec Expo Go.

## Comptes de démonstration

| Rôle | Identifiants | Comment l'obtenir |
|---|---|---|
| Admin RENFORT | `admin@renfort.test` + mot de passe choisi | `npm run seed:admin` |
| Gérant | `gerant@demo.test` | `npx tsx scripts/seed-gerant.ts` : code d'accès affiché une fois, puis OTP (dans Mailpit) et création du mot de passe |
| Manager | créé par le gérant | web, menu **Équipe**, avec permissions et services restreints |
| Extra 1 et 2 | email au choix | inscription depuis l'app mobile ; le code à 6 chiffres arrive dans Mailpit |

La route `POST /missions/demo` (gérant connecté, **désactivée en production**) crée aussi des extras, des missions et des candidatures de démonstration.

## Tests

```powershell
cd apps/api
npm test
```

Couvre notamment :
- **RM-02** : les disponibilités couvrent tout le créneau (`creneaux.spec.ts`) ;
- **RM-03** : refus de confirmer un extra déjà confirmé sur un créneau qui se chevauche ;
- **RM-04** : la mission passe en « pourvue » quand les postes sont comblés et n'accepte plus de confirmation ensuite ;
- **403** : un manager sans la permission, ou hors de ses services, est refusé côté serveur (`missions.service.spec.ts`).

Prisma est simulé dans ces tests : ils ne demandent pas de base de données.

## Règles métier

| Règle | Implémentation |
|---|---|
| RM-01 | publier une mission exige `missions:write` et un service autorisé (`missions.service.ts`) |
| RM-02 | poste maîtrisé, ville dans le rayon, disponibilités couvrant le créneau (`extras.service.ts`, `creneaux.ts`) |
| RM-03 | pas de confirmation sur deux missions qui se chevauchent (`missions.service.ts`) |
| RM-04 | mission « pourvue » quand les confirmés atteignent `nbPostes` (`missions.service.ts`) |
| RM-05 | mission « urgente » si publiée moins de 24 h avant le début (`regles-missions.ts`) |
| RM-06 | taux horaire supérieur ou égal au plancher du poste (`regles-missions.ts`) |
| RM-07 | création de l'établissement à la validation d'une demande (`admin-demandes.service.ts`) |

## Sécurité en bref

Argon2 pour les mots de passe, codes et jetons stockés en empreinte, JWT de 15 min avec refresh à rotation, OTP email, rate limiting sur l'authentification, autorisations relues en base à chaque requête, journal d'audit, téléphone des extras masqué avant confirmation. Détail dans [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Usage de l'IA

> **À relire et adapter avec ta propre version des faits avant de rendre le dépôt.**

Des outils d'IA ont été utilisés pendant ce projet. Assistant principal : **Claude (Anthropic)**, utilisé pour [compléter : par exemple l'aide à l'écriture de code, la relecture, la génération des tests, la rédaction de la documentation et des ADR, la préparation de la soutenance]. Toutes les décisions d'architecture ont été arbitrées par moi, le code a été relu, exécuté et testé, et je peux expliquer et modifier chaque partie en direct.

## Limites connues

Temps réel non implémenté (rafraîchissement toutes les 30 s côté mobile), pas d'export ni d'effacement RGPD, pas de purge planifiée, pas de CI ni de déploiement de préproduction, jetons web dans le `localStorage`. La liste complète est dans [`ARCHITECTURE.md`](ARCHITECTURE.md), section 8.
