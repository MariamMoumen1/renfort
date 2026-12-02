'use client';

// SESSION : charge "qui est connecté" (GET /auth/me) une fois, puis le met à disposition
// de toutes les pages via useMoi(). Si personne n'est connecté (ou mauvais rôle),
// on renvoie vers la page de connexion.
// Attention : ce contrôle ne sert qu'à l'affichage. La vraie sécurité est dans l'API (guards).

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, aUneSession, effacerSession } from './api';

export type Moi = {
  id: string;
  email: string;
  role: 'admin_renfort' | 'gerant' | 'manager';
  permissions: string[];
  etablissement: { id: string; nom: string } | null;
  services: { id: string; nom: string }[];
};

const Contexte = createContext<Moi | null>(null);

export function useMoi(): Moi {
  const moi = useContext(Contexte);
  if (!moi) throw new Error('useMoi doit être utilisé dans un SessionProvider');
  return moi;
}

export function SessionProvider({
  children,
  roles,
  redirection,
}: {
  children: ReactNode;
  roles: Moi['role'][];
  redirection: string;
}) {
  const router = useRouter();
  const [moi, setMoi] = useState<Moi | null>(null);
  const rolesAutorises = roles.join(',');

  useEffect(() => {
    let annule = false;
    if (!aUneSession()) {
      router.replace(redirection);
      return;
    }
    api<Moi>('/auth/me')
      .then((m) => {
        if (annule) return;
        if (!rolesAutorises.split(',').includes(m.role)) router.replace(redirection);
        else setMoi(m);
      })
      .catch(() => {
        if (annule) return;
        effacerSession();
        router.replace(redirection);
      });
    return () => {
      annule = true;
    };
  }, [router, redirection, rolesAutorises]);

  if (!moi) return <p className="p-8 text-muted">Chargement…</p>;
  return <Contexte.Provider value={moi}>{children}</Contexte.Provider>;
}