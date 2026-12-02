// Règles métier d'une mission, isolées dans des fonctions simples (faciles à tester).
//   RM-05 : publiée moins de 24 h avant son début -> "urgente"
//   RM-06 : taux horaire >= plancher du poste
import { BadRequestException } from '@nestjs/common';
import { plancherDe } from '../common/postes';

const VINGT_QUATRE_HEURES = 24 * 3600 * 1000;

export function estUrgente(debut: Date, maintenant: Date = new Date()): boolean {
  return debut.getTime() - maintenant.getTime() < VINGT_QUATRE_HEURES;
}

export function verifierMission(poste: string, tauxHoraire: number, debut: Date, fin: Date) {
  const plancher = plancherDe(poste);
  if (plancher === undefined) throw new BadRequestException('Poste inconnu');
  if (tauxHoraire < plancher) {
    throw new BadRequestException(`Le taux horaire minimum pour ce poste est de ${plancher.toFixed(2)} €`);
  }
  if (Number.isNaN(debut.getTime()) || Number.isNaN(fin.getTime())) throw new BadRequestException('Dates invalides');
  if (debut.getTime() <= Date.now()) throw new BadRequestException('Le début de la mission doit être dans le futur');
  if (fin.getTime() <= debut.getTime()) throw new BadRequestException('La fin doit être après le début');
}