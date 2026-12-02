// Client de l'API : une seule fonction "api" utilisée par tous les écrans.
// L'app ne parle JAMAIS à la base : tout passe par l'API (même API que la plateforme web).
// Le jeton de session sera ajouté à l'étape suivante (connexion de l'extra).
import { API_URL } from './config';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  jeton?: string | null;
};

export async function api<T>(chemin: string, { method, body, jeton }: Options = {}): Promise<T> {
  const estFormData = typeof FormData !== 'undefined' && body instanceof FormData; // envoi de fichier
  let res: Response;
  try {
    res = await fetch(`${API_URL}${chemin}`, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      headers: {
        ...(estFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
      },
      body: body === undefined ? undefined : estFormData ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur. L'API est-elle lancée ?");
  }

  const texte = await res.text();
  let corps: unknown = texte;
  try {
    corps = texte ? JSON.parse(texte) : null;
  } catch {
    // réponse en texte brut : on la garde telle quelle
  }

  if (!res.ok) {
    const msg = (corps as { message?: string | string[] } | null)?.message;
    throw new ApiError(res.status, Array.isArray(msg) ? msg.join(' · ') : (msg ?? 'Une erreur est survenue.'));
  }
  return corps as T;
}