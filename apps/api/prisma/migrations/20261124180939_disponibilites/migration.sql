-- CreateTable
CREATE TABLE "Disponibilite" (
    "id" TEXT NOT NULL,
    "extraId" TEXT NOT NULL,
    "jour" TEXT NOT NULL,
    "debut" TEXT NOT NULL,
    "fin" TEXT NOT NULL,

    CONSTRAINT "Disponibilite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Disponibilite_extraId_idx" ON "Disponibilite"("extraId");

-- AddForeignKey
ALTER TABLE "Disponibilite" ADD CONSTRAINT "Disponibilite_extraId_fkey" FOREIGN KEY ("extraId") REFERENCES "Extra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
