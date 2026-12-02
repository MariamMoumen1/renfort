// Couleurs : mêmes valeurs que le thème de la plateforme web (apps/web/src/app/renfort-design.css).
// Toute l'app lit ses couleurs, arrondis et ombres à cet endroit.
export const couleurs = {
  primary: '#f87914',
  primaryDark: '#e0650a',
  primarySoft: '#fff1e5',
  primaryForeground: '#ffffff',
  accent: '#2a2e41',
  accentSoft: '#e9edf7',
  background: '#fff7f0',
  surface: '#ffffff',
  border: '#f2e3d6',
  text: '#1c2340',
  muted: '#6b7090',
  danger: '#e5484d',
  dangerSoft: '#fff5f5',
  success: '#12b76a',
  successSoft: '#e7f8f0',
};

export const degrade = ['#fb8b2a', '#f26a0a'] as const;
export const rayon = { carte: 20, champ: 14 };
export const ombre = {
  carte: '0px 6px 24px rgba(42, 46, 65, 0.08)',
  bouton: '0px 10px 24px rgba(248, 121, 20, 0.35)',
  halo: '0px 0px 0px 4px rgba(248, 121, 20, 0.18)',
};