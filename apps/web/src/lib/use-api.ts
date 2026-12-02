'use client';

// Petit hook de chargement : appelle une fonction de src/services/ au chargement de la page
// et renvoie { donnees, erreur, chargement, recharger }.
// IMPORTANT : "chargeur" doit être une fonction définie hors du composant (ex. lister),
// sinon elle changerait à chaque affichage et relancerait la requête en boucle.
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

export function messageErreur(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Une erreur est survenue.';
}

export function useApi<T>(chargeur: () => Promise<T>) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // incrémenté pour recharger

  useEffect(() => {
    let annule = false;
    chargeur()
      .then((d) => {
        if (annule) return;
        setDonnees(d);
        setErreur(null);
      })
      .catch((e) => {
        if (!annule) setErreur(messageErreur(e));
      });
    return () => {
      annule = true;
    };
  }, [chargeur, version]);

  const recharger = useCallback(() => setVersion((v) => v + 1), []);
  return { donnees, erreur, chargement: donnees === null && erreur === null, recharger };
}