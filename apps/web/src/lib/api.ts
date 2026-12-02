// CLIENT HTTP : le seul endroit du front qui parle à l'API (apps/api).
//  - ajoute le jeton de connexion à chaque requête ;
//  - si la session a expiré (401), la renouvelle automatiquement puis rejoue la requête ;
//  - transforme les erreurs de l'API en ApiError avec un message lisible.
// Les pages n'appellent jamais fetch directement : elles passent par src/services/.

const API = process.env.NEXT_PUBLIC_API_URL;
const CLE_ACCES = 'renfort_access';
const CLE_REFRESH = 'renfort_refresh';

function lire(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

function ecrire(cle: string, valeur: string | null) {
  try {
    if (valeur === null) localStorage.removeItem(cle);
    else localStorage.setItem(cle, valeur);
  } catch {
    // stockage indisponible : on ignore
  }
}

export function enregistrerSession(s: { accessToken: string; refreshToken: string }) {
  ecrire(CLE_ACCES, s.accessToken);
  ecrire(CLE_REFRESH, s.refreshToken);
}

export function effacerSession() {
  ecrire(CLE_ACCES, null);
  ecrire(CLE_REFRESH, null);
}

export function aUneSession(): boolean {
  return lire(CLE_REFRESH) !== null;
}

export async function deconnexion() {
  const refreshToken = lire(CLE_REFRESH);
  if (refreshToken) {
    try {
      await fetch(`${API}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // même si le serveur ne répond pas, on efface la session locale
    }
  }
  effacerSession();
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Une seule demande de renouvellement à la fois (évite de casser la session avec 2 requêtes en parallèle)
let renouvellement: Promise<boolean> | null = null;

async function renouveler(): Promise<boolean> {
  if (!renouvellement) {
    renouvellement = (async () => {
      const refreshToken = lire(CLE_REFRESH);
      if (!refreshToken) return false;
      try {
        const res = await fetch(`${API}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          effacerSession();
          return false;
        }
        enregistrerSession(await res.json());
        return true;
      } catch {
        return false;
      }
    })().finally(() => {
      renouvellement = null;
    });
  }
  return renouvellement;
}

type Options = { body?: unknown; method?: string; auth?: boolean };

export async function api<T>(chemin: string, options: Options = {}): Promise<T> {
  const { body, method = body !== undefined ? 'POST' : 'GET', auth = true } = options;

  const appeler = () => {
    const token = auth ? lire(CLE_ACCES) : null;
    return fetch(`${API}${chemin}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let res: Response;
  try {
    res = await appeler();
    if (res.status === 401 && auth && (await renouveler())) res = await appeler();
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur. L'API est-elle lancée ?");
  }

  if (!res.ok) {
    const corps = await res.json().catch(() => null);
    const msg = corps?.message;
    throw new ApiError(
      res.status,
      Array.isArray(msg) ? msg.join(' · ') : (msg ?? 'Une erreur est survenue.'),
    );
  }
  return res.json() as Promise<T>;
}