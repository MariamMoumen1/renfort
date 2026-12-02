'use client';

// PAGE Extras du back-office (AD-04, maquette E) : liste des extras, recherche, suspension / réactivation.
// Un extra suspendu ne peut plus se connecter ni postuler : l'API le vérifie à chaque requête.
import { FormEvent, useCallback, useState } from 'react';
import { Bouton, Erreurs, Info } from '../../../../components/ui';
import { libellePoste } from '../../../../lib/postes';
import { messageErreur, useApi } from '../../../../lib/use-api';
import { listerExtras, reactiverExtra, suspendreExtra } from '../../../../services/admin-extras.service';
import type { ExtraAdmin } from '../../../../services/admin-extras.service';

const champ = 'mt-1 rounded-md border border-border bg-surface px-3 py-2';

export default function PageExtrasAdmin() {
  const [formulaire, setFormulaire] = useState({ q: '', statut: '' });
  const [appliques, setAppliques] = useState({ q: '', statut: '' });
  const chargeur = useCallback(() => listerExtras(appliques.q, appliques.statut), [appliques]);
  const { donnees, erreur, chargement, recharger } = useApi(chargeur);

  const [erreurAction, setErreurAction] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);

  function filtrer(e: FormEvent) {
    e.preventDefault();
    setAppliques(formulaire);
  }

  async function changer(extra: ExtraAdmin) {
    const suspendre = extra.statut === 'actif';
    if (suspendre && !window.confirm(`Suspendre ${extra.prenom} ${extra.nom} ? Cet extra ne pourra plus se connecter ni postuler.`)) return;
    setErreurAction(null);
    setEnCours(extra.id);
    try {
      await (suspendre ? suspendreExtra(extra.id) : reactiverExtra(extra.id));
      recharger();
    } catch (e) {
      setErreurAction(messageErreur(e));
    } finally {
      setEnCours(null);
    }
  }

  return (
    <div className="max-w-6xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Extras</h1>

      <form onSubmit={filtrer} className="flex flex-wrap items-end gap-3">
        <label className="block text-sm">Recherche
          <input
            value={formulaire.q}
            onChange={(e) => setFormulaire({ ...formulaire, q: e.target.value })}
            placeholder="Nom, prénom ou email"
            className={`${champ} w-64`}
          />
        </label>
        <label className="block text-sm">Statut
          <select value={formulaire.statut} onChange={(e) => setFormulaire({ ...formulaire, statut: e.target.value })} className={champ}>
            <option value="">Tous</option>
            <option value="actif">Actifs</option>
            <option value="suspendu">Suspendus</option>
          </select>
        </label>
        <Bouton type="submit">Rechercher</Bouton>
      </form>

      <Erreurs messages={[erreur, erreurAction].filter((m): m is string => !!m)} />
      {chargement && <p className="text-muted">Chargement…</p>}

      {donnees && (
        <>
          <p className="text-sm text-muted">
            {donnees.total} extra(s){donnees.total > donnees.extras.length ? ` (200 premiers affichés)` : ''}
          </p>
          {donnees.extras.length === 0 ? (
            <Info>Aucun extra ne correspond.</Info>
          ) : (
            <table className="w-full rounded-lg border border-border bg-surface text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3">Extra</th>
                  <th className="p-3">Ville</th>
                  <th className="p-3">Postes</th>
                  <th className="p-3">Compte</th>
                  <th className="p-3">Candidatures</th>
                  <th className="p-3">Statut</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {donnees.extras.map((x) => (
                  <tr key={x.id} className="border-b border-border align-top last:border-0">
                    <td className="p-3">
                      <p className="font-medium">{x.prenom} {x.nom}</p>
                      <p className="text-xs text-muted">{x.email}</p>
                      {x.telephone && <p className="text-xs text-muted">{x.telephone}</p>}
                    </td>
                    <td className="p-3">{x.ville ?? '—'}</td>
                    <td className="p-3 text-xs">
                      {x.postes.length ? x.postes.map((p) => libellePoste(p).split(' / ')[0]).join(', ') : '—'}
                      <span className="block text-muted">{x.experience} an(s)</span>
                    </td>
                    <td className="p-3 text-xs">
                      {x.aUnCompte ? (x.emailVerifie ? 'App ✓' : 'App · email non vérifié') : 'Démo (sans compte)'}
                    </td>
                    <td className="p-3">{x.nbConfirmees} confirmée(s) / {x.nbCandidatures}</td>
                    <td className="p-3">
                      <span className={`rounded-full border px-2 py-0.5 text-xs ${x.statut === 'actif' ? 'border-border' : 'border-danger text-danger'}`}>
                        {x.statut === 'actif' ? 'Actif' : 'Suspendu'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        disabled={enCours === x.id}
                        onClick={() => changer(x)}
                        className={`underline disabled:opacity-50 ${x.statut === 'actif' ? 'text-danger' : 'text-primary'}`}
                      >
                        {x.statut === 'actif' ? 'Suspendre' : 'Réactiver'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}