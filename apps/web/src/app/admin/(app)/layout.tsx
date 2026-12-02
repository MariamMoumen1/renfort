'use client';

// LAYOUT du back-office RENFORT : menu latéral de la maquette E + protection d'accès (admin_renfort).
// Passez "actif" à true au fur et à mesure que les pages existent.
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode } from 'react';
import { deconnexion } from '../../../lib/api';
import { SessionProvider, useMoi } from '../../../lib/session';

const MENU: { href: string; libelle: string; actif: boolean }[] = [
  { href: '/admin/demandes', libelle: "Demandes d'accès", actif: true },
  { href: '/admin/referentiel', libelle: 'Référentiel établissements', actif: true },
  { href: '/admin/import', libelle: 'Import CSV', actif: true },
  { href: '/admin/extras', libelle: 'Extras', actif: true },
  { href: '/admin/journal', libelle: "Journal d'audit", actif: true },
];

function Coque({ children }: { children: ReactNode }) {
  const moi = useMoi();
  const chemin = usePathname();
  const router = useRouter();

  async function sortir() {
    await deconnexion();
    router.replace('/admin/connexion');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-surface p-4">
        <p className="mb-4 font-bold text-primary">Admin RENFORT</p>
        <nav className="flex flex-1 flex-col gap-1 text-sm">
          {MENU.map((m) =>
            m.actif ? (
              <Link
                key={m.href}
                href={m.href}
                className={`rounded-md px-3 py-2 ${
                  chemin.startsWith(m.href) ? 'bg-primary text-primary-foreground' : 'hover:bg-background'
                }`}
              >
                {m.libelle}
              </Link>
            ) : (
              <span key={m.href} title="Bientôt disponible" className="cursor-not-allowed rounded-md px-3 py-2 text-muted opacity-60">
                {m.libelle}
              </span>
            ),
          )}
        </nav>
        <div className="mt-6 border-t border-border pt-3 text-xs text-muted">
          <p>Connecté : {moi.email} (admin)</p>
          <button onClick={sortir} className="mt-2 text-primary underline">
            Se déconnecter
          </button>
        </div>
      </aside>
      <div className="flex-1 p-6">{children}</div>
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider roles={['admin_renfort']} redirection="/admin/connexion">
      <Coque>{children}</Coque>
    </SessionProvider>
  );
}