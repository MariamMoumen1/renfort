// Fonctions pures sur les créneaux de disponibilité (faciles à tester, sans base de données).
//  - un créneau de nuit (18:00 -> 01:00) est stocké en deux lignes : ven 18:00-24:00 + sam 00:00-01:00
//  - une mission est comparée jour par jour, en heure de Paris (RM-02)
export const JOURS: string[] = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOUR_SUIVANT: Record<string, string> = {
  lundi: 'mardi', mardi: 'mercredi', mercredi: 'jeudi', jeudi: 'vendredi',
  vendredi: 'samedi', samedi: 'dimanche', dimanche: 'lundi',
};
const SEMAINE = 7 * 1440;
const FUSEAU = 'Europe/Paris';

export type Creneau = { jour: string; debut: string; fin: string };

export const enMinutes = (h: string): number => {
  const [a, b] = h.split(':').map(Number);
  return a * 60 + b;
};

// Position du créneau dans la semaine, en minutes depuis lundi 00:00 (la fin peut passer minuit)
function intervalle(c: Creneau): [number, number] {
  const base = JOURS.indexOf(c.jour) * 1440;
  const d = enMinutes(c.debut);
  const f = enMinutes(c.fin);
  return [base + d, base + (f > d ? f : f + 1440)];
}

function seChevauchent(a: Creneau, b: Creneau): boolean {
  const [d1, f1] = intervalle(a);
  const [d2, f2] = intervalle(b);
  // on teste aussi avec un décalage d'une semaine (dimanche soir -> lundi matin)
  return [-SEMAINE, 0, SEMAINE].some((s) => d1 < f2 + s && d2 + s < f1);
}

// Retourne un message d'erreur, ou null si la liste est valide
export function erreurCreneaux(cs: Creneau[]): string | null {
  for (const c of cs) {
    if (c.debut === c.fin) return `Le créneau du ${c.jour} a un début et une fin identiques`;
  }
  for (let i = 0; i < cs.length; i++) {
    for (let j = i + 1; j < cs.length; j++) {
      if (seChevauchent(cs[i], cs[j])) {
        return `Deux créneaux se chevauchent (${cs[i].jour} ${cs[i].debut}-${cs[i].fin} et ${cs[j].jour} ${cs[j].debut}-${cs[j].fin})`;
      }
    }
  }
  return null;
}

// Créneau saisi -> lignes à enregistrer (coupé à minuit si besoin)
export function decouper(c: Creneau): Creneau[] {
  if (enMinutes(c.fin) > enMinutes(c.debut)) return [c];
  const lignes: Creneau[] = [{ jour: c.jour, debut: c.debut, fin: '24:00' }];
  if (enMinutes(c.fin) > 0) lignes.push({ jour: JOUR_SUIVANT[c.jour], debut: '00:00', fin: c.fin });
  return lignes;
}

// Lignes enregistrées -> créneaux tels que l'extra les a saisis (recolle les créneaux de nuit)
export function recomposer(lignes: Creneau[]): Creneau[] {
  const suiteDe = new Map<number, number>();
  const prises = new Set<number>();
  lignes.forEach((r, i) => {
    if (r.fin !== '24:00' || r.debut === '00:00') return;
    const j = lignes.findIndex(
      (c, k) =>
        k !== i && !prises.has(k) && c.jour === JOUR_SUIVANT[r.jour] && c.debut === '00:00' &&
        enMinutes(c.fin) > 0 && enMinutes(c.fin) < enMinutes(r.debut),
    );
    if (j >= 0) {
      suiteDe.set(i, j);
      prises.add(j);
    }
  });

  const sortie: Creneau[] = [];
  lignes.forEach((r, i) => {
    if (prises.has(i)) return;
    if (suiteDe.has(i)) sortie.push({ jour: r.jour, debut: r.debut, fin: lignes[suiteDe.get(i) as number].fin });
    else if (r.fin === '24:00' && r.debut !== '00:00') sortie.push({ jour: r.jour, debut: r.debut, fin: '00:00' });
    else sortie.push({ jour: r.jour, debut: r.debut, fin: r.fin });
  });
  return sortie.sort((a, b) => JOURS.indexOf(a.jour) - JOURS.indexOf(b.jour) || a.debut.localeCompare(b.debut));
}

// ---------- Mission : découpage par jour, en heure de Paris ----------
const formateur = new Intl.DateTimeFormat('fr-FR', {
  timeZone: FUSEAU, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function heureLocale(d: Date): { jour: string; minutes: number } {
  const p = Object.fromEntries(formateur.formatToParts(d).map((x) => [x.type, x.value]));
  return { jour: p.weekday, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

type Segment = { jour: string; debut: number; fin: number };

export function segmentsMission(debut: Date, fin: Date): Segment[] {
  const segments: Segment[] = [];
  let courant = debut;
  for (let i = 0; i < 8 && courant < fin; i++) {
    const l = heureLocale(courant);
    const reste = Math.round((fin.getTime() - courant.getTime()) / 60000);
    const finJour = 1440 - l.minutes;
    if (reste <= finJour) {
      segments.push({ jour: l.jour, debut: l.minutes, fin: l.minutes + reste });
      break;
    }
    segments.push({ jour: l.jour, debut: l.minutes, fin: 1440 });
    courant = new Date(courant.getTime() + finJour * 60000);
  }
  return segments;
}

// Un segment est couvert si une plage du même jour (plages contiguës fusionnées) le contient entièrement
function segmentCouvert(lignes: Creneau[], seg: Segment): boolean {
  const plages = lignes
    .filter((l) => l.jour === seg.jour)
    .map((l) => [enMinutes(l.debut), enMinutes(l.fin)] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const fusion: [number, number][] = [];
  for (const [d, f] of plages) {
    const derniere = fusion[fusion.length - 1];
    if (derniere && d <= derniere[1]) derniere[1] = Math.max(derniere[1], f);
    else fusion.push([d, f]);
  }
  return fusion.some(([d, f]) => d <= seg.debut && f >= seg.fin);
}

// RM-02 (3e condition) : les disponibilités couvrent tout le créneau de la mission
export function disponibilitesCouvrent(lignes: Creneau[], debut: Date, fin: Date): boolean {
  return segmentsMission(debut, fin).every((s) => segmentCouvert(lignes, s));
}