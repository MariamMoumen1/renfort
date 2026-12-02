'use client';

// PAGE Référentiel établissements (AD-02, maquette E) : les établissements importés, avec recherche
// (nom, ville, SIRET) et filtre abonné / non abonné.
import { FormEvent, useCallback, useState } from 'react';
import { Bouton, Info } from '../../../../components/ui';
import { useApi } from '../../../../lib/use-api';
import { listerReferentiel } from '../../../../services/admin-backoffice.service';

const champ = 'mt-1 rounded-md border border-border bg-surface px-3 py-2';

export default function PageReferentiel() {
  const [page, setPage] = useState(1);
  const [saisie, setSaisie] = useState('');
  const [q, setQ] = useState('');
  const [abonne, setAbonne] = useState('');

  const chargeur = useCallback(() => listerReferentiel(page, q, abonne), [page, q, abonne]);
  const { donnees, erreur, chargement } = useApi(chargeur);

  function rechercher(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setQ(saisie.trim());
  }

  const nbPages = donnees ? Math.max(1, Math.ceil(donnees.total / donnees.taillePage)) : 1;

  return (
    <div className="max-w-6xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Référentiel établissements</h1>

      <form onSubmit={rechercher} className="flex flex-wrap items-end gap-4 text-sm">
        <label className="block">
          Recherche
          <input value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Nom, ville ou SIRET" className={`${champ} block w-64`} />
        </label>
        <label className="block">
          Abonnement
          <select
            value={abonne}
            onChange={(e) => {
              setPage(1);
              setAbonne(e.target.value);
            }}
            className={`${champ} block`}
          >
            <option value="">Tous</option>
            <option value="oui">Abonnés</option>
            <option value="non">Non abonnés</option>
          </select>
        </label>
        <Bouton type="submit">Rechercher</Bouton>
      </form>

      {erreur && <Info>{erreur}</Info>}
      {chargement && !erreur && <p className="text-muted">Chargement…</p>}

      {donnees && (
        <>
          <p className="text-sm text-muted">{donnees.total} établissement(s)</p>
          {donnees.lignes.length === 0 ? (
            <Info>Aucun établissement ne correspond.</Info>
          ) : (
            <table className="w-full rounded-lg border border-border bg-surface text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3">Établissement</th>
                  <th className="p-3">SIRET</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Ville</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Abonné</th>
                </tr>
              </thead>
              <tbody>
                {donnees.lignes.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <p className="font-medium">{r.nom}</p>
                      {r.nom !== r.raisonSociale && <p className="text-xs text-muted">{r.raisonSociale}</p>}
                    </td>
                    <td className="p-3 font-mono text-xs">{r.siret}</td>
                    <td className="p-3">{r.type ?? '—'}</td>
                    <td className="p-3">{r.ville ?? '—'} {r.codePostal}</td>
                    <td className="p-3 text-xs">
                      {r.email ?? '—'}
                      {r.telephone && <span className="block">{r.telephone}</span>}
                    </td>
                    <td className="p-3">{r.abonne ? <span className="text-success">✓ abonné</span> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="flex items-center gap-3 text-sm">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="underline disabled:opacity-40">Précédent</button>
            <span>Page {page} / {nbPages}</span>
            <button disabled={page >= nbPages} onClick={() => setPage(page + 1)} className="underline disabled:opacity-40">Suivant</button>
          </div>
        </>
      )}
    </div>
  );
}