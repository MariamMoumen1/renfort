-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin_renfort', 'gerant', 'manager');

-- CreateEnum
CREATE TYPE "DemandeStatut" AS ENUM ('nouvelle', 'rapprochee', 'validee', 'rejetee');

-- CreateEnum
CREATE TYPE "MissionStatut" AS ENUM ('ouverte', 'pourvue', 'annulee', 'terminee');

-- CreateEnum
CREATE TYPE "CandidatureStatut" AS ENUM ('envoyee', 'vue', 'shortlist', 'confirmee', 'refusee', 'annulee');

-- CreateTable
CREATE TABLE "EtablissementRef" (
    "id" TEXT NOT NULL,
    "siret" TEXT NOT NULL,
    "raisonSociale" TEXT NOT NULL,
    "enseigne" TEXT,
    "type" TEXT,
    "adresse" TEXT,
    "codePostal" TEXT,
    "ville" TEXT,
    "email" TEXT,
    "telephone" TEXT,
    "dateCreation" TIMESTAMP(3),

    CONSTRAINT "EtablissementRef_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemandeAcces" (
    "id" TEXT NOT NULL,
    "idFormulaire" TEXT,
    "horodatage" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nomContact" TEXT NOT NULL,
    "fonction" TEXT,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "etablissementSaisi" TEXT NOT NULL,
    "siretSaisi" TEXT,
    "ville" TEXT,
    "besoin" TEXT,
    "nbExtrasMois" INTEGER,
    "statut" "DemandeStatut" NOT NULL DEFAULT 'nouvelle',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DemandeAcces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Etablissement" (
    "id" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "formule" TEXT NOT NULL DEFAULT 'standard',
    "statut" TEXT NOT NULL DEFAULT 'actif',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Etablissement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "role" "Role" NOT NULL,
    "permissions" TEXT[],
    "etablissementId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccessCode" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),

    CONSTRAINT "AccessCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "OtpCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "etablissementId" TEXT NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserService" (
    "userId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,

    CONSTRAINT "UserService_pkey" PRIMARY KEY ("userId","serviceId")
);

-- CreateTable
CREATE TABLE "Extra" (
    "id" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "postes" TEXT[],
    "experience" INTEGER NOT NULL DEFAULT 0,
    "ville" TEXT,
    "rayonKm" INTEGER NOT NULL DEFAULT 10,

    CONSTRAINT "Extra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mission" (
    "id" TEXT NOT NULL,
    "etablissementId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "poste" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "tauxHoraire" DECIMAL(6,2) NOT NULL,
    "nbPostes" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT,
    "statut" "MissionStatut" NOT NULL DEFAULT 'ouverte',
    "urgente" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Candidature" (
    "id" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "extraId" TEXT NOT NULL,
    "statut" "CandidatureStatut" NOT NULL DEFAULT 'envoyee',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Candidature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EtablissementRef_siret_key" ON "EtablissementRef"("siret");

-- CreateIndex
CREATE UNIQUE INDEX "DemandeAcces_idFormulaire_key" ON "DemandeAcces"("idFormulaire");

-- CreateIndex
CREATE UNIQUE INDEX "Etablissement_refId_key" ON "Etablissement"("refId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_etablissementId_idx" ON "User"("etablissementId");

-- CreateIndex
CREATE UNIQUE INDEX "AccessCode_codeHash_key" ON "AccessCode"("codeHash");

-- CreateIndex
CREATE UNIQUE INDEX "Service_etablissementId_nom_key" ON "Service"("etablissementId", "nom");

-- CreateIndex
CREATE UNIQUE INDEX "Extra_email_key" ON "Extra"("email");

-- CreateIndex
CREATE INDEX "Mission_etablissementId_statut_idx" ON "Mission"("etablissementId", "statut");

-- CreateIndex
CREATE INDEX "Mission_startAt_idx" ON "Mission"("startAt");

-- CreateIndex
CREATE INDEX "Candidature_missionId_statut_idx" ON "Candidature"("missionId", "statut");

-- CreateIndex
CREATE UNIQUE INDEX "Candidature_missionId_extraId_key" ON "Candidature"("missionId", "extraId");

-- AddForeignKey
ALTER TABLE "Etablissement" ADD CONSTRAINT "Etablissement_refId_fkey" FOREIGN KEY ("refId") REFERENCES "EtablissementRef"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_etablissementId_fkey" FOREIGN KEY ("etablissementId") REFERENCES "Etablissement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessCode" ADD CONSTRAINT "AccessCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OtpCode" ADD CONSTRAINT "OtpCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_etablissementId_fkey" FOREIGN KEY ("etablissementId") REFERENCES "Etablissement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserService" ADD CONSTRAINT "UserService_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserService" ADD CONSTRAINT "UserService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mission" ADD CONSTRAINT "Mission_etablissementId_fkey" FOREIGN KEY ("etablissementId") REFERENCES "Etablissement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mission" ADD CONSTRAINT "Mission_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mission" ADD CONSTRAINT "Mission_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidature" ADD CONSTRAINT "Candidature_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "Mission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidature" ADD CONSTRAINT "Candidature_extraId_fkey" FOREIGN KEY ("extraId") REFERENCES "Extra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
