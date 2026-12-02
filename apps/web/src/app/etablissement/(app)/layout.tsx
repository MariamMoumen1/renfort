'use client';

// LAYOUT de l'espace établissement : menu latéral + barre du haut + protection d'accès.
// Tout ce qui est dans le dossier (app) est entouré par ce layout et réservé aux gérants/managers.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode } from 'react';
import { deconnexion } from '../../../lib/api';
import { SessionProvider, useMoi } from '../../../lib/session';

type Icone = 'dash' | 'missions' | 'extras' | 'equipe' | 'services' | 'historique';

// Menu. Passez "actif" à true au fur et à mesure que les pages existent.
const MENU: { href: string; libelle: string; icone: Icone; actif: boolean; gerantSeul?: boolean }[] = [
  { href: '/etablissement/dashboard', libelle: 'Tableau de bord', icone: 'dash', actif: true },
  { href: '/etablissement/missions', libelle: 'Missions', icone: 'missions', actif: true },
  { href: '/etablissement/extras', libelle: 'Rechercher des extras', icone: 'extras', actif: true },
  { href: '/etablissement/equipe', libelle: 'Équipe & accès', icone: 'equipe', actif: true, gerantSeul: true },
  { href: '/etablissement/services', libelle: 'Services', icone: 'services', actif: true },
  { href: '/etablissement/historique', libelle: 'Historique', icone: 'historique', actif: true },
];

// Dessins des icônes (SVG, aucune librairie)
const CHEMINS: Record<Icone, string> = {
  dash: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  missions: 'M3 8a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M3 13h18',
  extras: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M16 15.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM20 19l2 2',
  equipe: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  services: 'M3 18h18M5 18a7 7 0 0114 0M12 8V6M10 6h4',
  historique: 'M3 12a9 9 0 109-9 9 9 0 00-6.7 3M3 4v4h4M12 7v5l3 2',
};

function Ico({ nom }: { nom: Icone }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={CHEMINS[nom]} />
    </svg>
  );
}

// "Le Platane" -> "LP"
const initiales = (t: string) =>
  t.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]).join('').toUpperCase() || '?';

function Coque({ children }: { children: ReactNode }) {
  const moi = useMoi();
  const chemin = usePathname();
  const router = useRouter();

  const nomEtab = moi.etablissement?.nom ?? 'Établissement';
  const role = moi.role === 'gerant' ? 'gérant' : 'manager';
  const services =
    moi.role === 'manager' && moi.services.length > 0
      ? ` · ${moi.services.map((s) => s.nom).join(', ')}`
      : '';
  const page = MENU.find((m) => chemin.startsWith(m.href))?.libelle ?? '';

  async function sortir() {
    await deconnexion();
    router.replace('/etablissement/connexion');
  }

  return (
    <div className="app-coque">
      <aside className="app-aside">
        <div className="app-etab">
          <div>
            <small>Votre établissement</small>
            <strong>{nomEtab}</strong>
          </div>
          <Ico nom="services" />
        </div>

        <nav className="app-menu">
          {MENU.filter((m) => !m.gerantSeul || moi.role === 'gerant').map((m) =>
            m.actif ? (
              <Link key={m.href} href={m.href} className={chemin.startsWith(m.href) ? 'actif' : ''}>
                <Ico nom={m.icone} />
                {m.libelle}
              </Link>
            ) : (
              <span key={m.href} title="Bientôt disponible" className="off">
                <Ico nom={m.icone} />
                {m.libelle}
              </span>
            ),
          )}
        </nav>

        <div className="app-pied">
          <div className="app-user">
            <span className="app-avatar">{initiales(nomEtab)}</span>
            <div>
              <strong>{nomEtab}</strong>
              <small>Espace établissement</small>
            </div>
          </div>
          <p>
            Connecté : {moi.email} ({role}
            {services})
          </p>
          <button onClick={sortir}>Se déconnecter</button>
        </div>
      </aside>

      <div className="app-contenu">
        <header className="app-haut">
          <nav className="app-fil" aria-label="Fil d'Ariane">
            <span>{nomEtab}</span>
            <span aria-hidden="true">›</span>
            <strong>{page}</strong>
          </nav>
          <span className="app-avatar" title={moi.email}>{initiales(nomEtab)}</span>
        </header>
        <div className="app-page">{children}</div>
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider roles={['gerant', 'manager']} redirection="/etablissement/connexion">
      <Coque>{children}</Coque>
    </SessionProvider>
  );
}