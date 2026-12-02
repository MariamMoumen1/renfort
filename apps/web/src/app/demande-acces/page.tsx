'use client';

import { FormEvent, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL;

const VILLES = [
  'Lyon', 'Villeurbanne', 'Caluire-et-Cuire', 'Vénissieux', 'Bron', 'Écully', 'Oullins',
  'Saint-Priest', 'Tassin-la-Demi-Lune', 'Vaulx-en-Velin', 'Givors',
  'Villefranche-sur-Saône', 'Neuville-sur-Saône', 'Meyzieu',
];
const BESOINS = ['Renforts week-end', 'Remplacement absences', 'Banquets ponctuels', 'Autre'];

const champ = 'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2';

export default function DemandeAcces() {
  const [chargement, setChargement] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [envoye, setEnvoye] = useState(false);

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChargement(true);
    setErreurs([]);

    // On ne garde que les champs remplis
    const donnees: Record<string, unknown> = {};
    new FormData(e.currentTarget).forEach((valeur, cle) => {
      const texte = String(valeur).trim();
      if (texte !== '') donnees[cle] = texte;
    });
    if (donnees.nbExtrasMois) donnees.nbExtrasMois = Number(donnees.nbExtrasMois);

    try {
      const res = await fetch(`${API}/public/demandes-acces`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donnees),
      });
      if (res.ok) {
        setEnvoye(true);
      } else if (res.status === 429) {
        setErreurs(['Trop de tentatives. Réessayez dans une minute.']);
      } else {
        const corps = await res.json().catch(() => null);
        const msg = corps?.message;
        setErreurs(Array.isArray(msg) ? msg : [msg ?? 'Une erreur est survenue.']);
      }
    } catch {
      setErreurs(["Impossible de joindre le serveur. L'API est-elle lancée ?"]);
    } finally {
      setChargement(false);
    }
  }

  if (envoye) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-2xl font-bold text-success">Demande envoyée</h1>
        <p className="mt-3">Merci ! L'équipe RENFORT étudie votre demande et vous recontactera.</p>
      </main>
    );
  }

  return (
    <main className="rf-split">
    <div className="rf-split-form">
      <p className="rf-marque rf-marque-grand"><span className="rf-logo">R</span>RENFORT</p>
      <h1 className="mt-6 text-2xl font-bold text-primary">Demande d'accès établissement</h1>
      <p className="mt-2 text-sm text-muted">
        Chaque établissement est validé par notre équipe avant l'ouverture du compte.
      </p>

      <form onSubmit={envoyer} className="mt-6 space-y-4 rounded-lg border border-border bg-surface p-6">
        <label className="block text-sm">Nom du contact *
          <input name="nomContact" required className={champ} />
        </label>
        <label className="block text-sm">Fonction
          <input name="fonction" placeholder="Gérant, responsable de salle…" className={champ} />
        </label>
        <label className="block text-sm">Email *
          <input name="email" type="email" required className={champ} />
        </label>
        <label className="block text-sm">Téléphone
          <input name="telephone" className={champ} />
        </label>
        <label className="block text-sm">Nom de l'établissement *
          <input name="etablissementSaisi" required className={champ} />
        </label>
        <label className="block text-sm">SIRET (14 chiffres)
          <input name="siretSaisi" inputMode="numeric" className={champ} />
        </label>
        <label className="block text-sm">Ville
          <select name="ville" defaultValue="" className={champ}>
            <option value="">— Choisir —</option>
            {VILLES.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
        <label className="block text-sm">Votre besoin
          <select name="besoin" defaultValue="" className={champ}>
            <option value="">— Choisir —</option>
            {BESOINS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className="block text-sm">Nombre d'extras par mois (estimation)
          <input name="nbExtrasMois" type="number" min={0} className={champ} />
        </label>

        {erreurs.length > 0 && (
          <ul className="rounded-md border border-danger p-3 text-sm text-danger">
            {erreurs.map((er) => <li key={er}>{er}</li>)}
          </ul>
        )}

        <button
          type="submit"
          disabled={chargement}
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
        >
          {chargement ? 'Envoi…' : 'Envoyer ma demande'}
        </button>
      </form>
    </div>
    <div className="rf-split-photo" role="img" aria-label="Restaurant" />
    </main>
  );
}