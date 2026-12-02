// SESSION de l'extra : jetons gardés en stockage sécurisé, lus au démarrage.
// "appeler" = appel de l'API AVEC le jeton ; si l'API répond 401 (jeton expiré), on renouvelle la session
// une seule fois puis on rejoue la requête. Si le renouvellement échoue, l'extra est déconnecté.
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from './api';
import { effacer, ecrire, lire } from './stockage';
import type { Session } from '../services/auth.service';

const CLE = 'renfort_session';
type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown };

type Ctx = {
  etat: 'chargement' | 'deconnecte' | 'connecte';
  ouvrirSession: (s: Session) => Promise<void>;
  fermerSession: () => Promise<void>;
  appeler: <T>(chemin: string, options?: Options) => Promise<T>;
};

const Contexte = createContext<Ctx | null>(null);

export function useSession(): Ctx {
  const c = useContext(Contexte);
  if (!c) throw new Error('useSession doit être utilisé dans un SessionProvider');
  return c;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Ctx['etat']>('chargement');
  const session = useRef<Session | null>(null);
  const renouvellement = useRef<Promise<Session | null> | null>(null);

  useEffect(() => {
    lire(CLE)
      .catch(() => null)
      .then((texte) => {
        try {
          session.current = texte ? (JSON.parse(texte) as Session) : null;
        } catch {
          session.current = null;
        }
        setEtat(session.current ? 'connecte' : 'deconnecte');
      });
  }, []);

  const ouvrirSession = useCallback(async (s: Session) => {
    session.current = { accessToken: s.accessToken, refreshToken: s.refreshToken };
    await ecrire(CLE, JSON.stringify(session.current));
    setEtat('connecte');
  }, []);

  const fermerSession = useCallback(async () => {
    const s = session.current;
    session.current = null;
    await effacer(CLE);
    setEtat('deconnecte');
    // Révocation côté serveur (si elle échoue, la session locale est quand même supprimée)
    if (s) {
      api('/auth/logout', { method: 'POST', body: { refreshToken: s.refreshToken }, jeton: s.accessToken }).catch(() => undefined);
    }
  }, []);

  // Une seule demande de renouvellement à la fois (les jetons de renouvellement ne servent qu'une fois)
  const renouveler = useCallback((): Promise<Session | null> => {
    if (!renouvellement.current) {
      const ancien = session.current;
      const p = (async (): Promise<Session | null> => {
        if (!ancien) return null;
        try {
          const r = await api<Partial<Session>>('/auth/refresh', { method: 'POST', body: { refreshToken: ancien.refreshToken } });
          if (!r?.accessToken) return null;
          const nouveau = { accessToken: r.accessToken, refreshToken: r.refreshToken ?? ancien.refreshToken };
          await ouvrirSession(nouveau);
          return nouveau;
        } catch {
          return null;
        }
      })();
      renouvellement.current = p;
      p.finally(() => {
        renouvellement.current = null;
      });
    }
    return renouvellement.current;
  }, [ouvrirSession]);

  const appeler = useCallback(
    async <T,>(chemin: string, options: Options = {}): Promise<T> => {
      const courant = session.current;
      try {
        return await api<T>(chemin, { ...options, jeton: courant?.accessToken });
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 401 || !courant) throw e;
        const nouveau = await renouveler();
        if (!nouveau) {
          await fermerSession();
          throw e;
        }
        return api<T>(chemin, { ...options, jeton: nouveau.accessToken });
      }
    },
    [renouveler, fermerSession],
  );

  const valeur = useMemo(() => ({ etat, ouvrirSession, fermerSession, appeler }), [etat, ouvrirSession, fermerSession, appeler]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}