import { disponibilitesCouvrent } from './creneaux';

// Lundi 15 mars 2027, heure d'hiver : 11h00-15h00 à Paris = 10h00-14h00 UTC
const debut = new Date('2027-03-15T10:00:00Z');
const fin = new Date('2027-03-15T14:00:00Z');

describe('RM-02 : les disponibilités couvrent le créneau de la mission', () => {
  it('accepte si une plage couvre tout le créneau', () => {
    expect(disponibilitesCouvrent([{ jour: 'lundi', debut: '09:00', fin: '18:00' }], debut, fin)).toBe(true);
  });

  it('accepte si deux plages contiguës couvrent le créneau', () => {
    const dispos = [
      { jour: 'lundi', debut: '09:00', fin: '13:00' },
      { jour: 'lundi', debut: '13:00', fin: '18:00' },
    ];
    expect(disponibilitesCouvrent(dispos, debut, fin)).toBe(true);
  });

  it('refuse si la plage ne couvre qu\'une partie du créneau', () => {
    expect(disponibilitesCouvrent([{ jour: 'lundi', debut: '12:00', fin: '18:00' }], debut, fin)).toBe(false);
  });

  it('refuse si le jour ne correspond pas', () => {
    expect(disponibilitesCouvrent([{ jour: 'mardi', debut: '09:00', fin: '18:00' }], debut, fin)).toBe(false);
  });

  it('refuse si aucune disponibilité n\'est renseignée', () => {
    expect(disponibilitesCouvrent([], debut, fin)).toBe(false);
  });
});
