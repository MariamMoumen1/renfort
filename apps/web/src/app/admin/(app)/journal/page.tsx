'use client';

// PAGE Journal d'audit (AD-05, maquette E) : actions sensibles, la plus récente en premier.
import { useCallback, useState } from 'react';
import { Info } from '../../../../components/ui';
import { useApi } from '../../../../lib/use-api';
import { listerJournal } from '../../../../services/admin-backoffice.service';

// Libellés lisibles ; une action inconnue s'affiche telle quelle
const LIBELLES: Record<string, string> = {
  DEMANDE_VALIDEE: "Demande d'accès validée",
  DEMANDE_REJETEE: "Demande d'accès rejetée",
  CODE_ACCES_REGENERE: "Code d'accès régénéré",
  SERVICE_CREE: 'Service créé',
  SERVICE_SUPPRIME: 'Service supprimé',
  MANAGER_INVITE: 'Manager invité',
  MANAGER_MODIFIE: 'Droits du manager modifiés',
  MANAGER_INVITATION_RENVOYEE: 'Invitation renvoyée',
};

const champ = 'mt-1 rounded-md border border-border bg-surface px-3 py-2';

export default function PageJournal() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const chargeur = useCallback(() => listerJournal(page, action), [page, action]);
  const { donnees, erreur, chargement } = useApi(chargeur);

  const nbPages = donnees ? Math.max(1, Math.ceil(donnees.total / donnees.taillePage)) : 1;

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Journal d&apos;audit</h1>

      <label className="block text-sm">
        Action
        <select
          value={action}
          onChange={(e) => {
            setPage(1);
            setAction(e.target.value);
          }}
          className={`${champ} block`}
        >
          <option value="">Toutes</option>
          {(donnees?.actions ?? []).map((a) => (
            <option key={a} value={a}>{LIBELLES[a] ?? a}</option>
          ))}
        </select>
      </label>

      {erreur && <Info>{erreur}</Info>}
      {chargement && !erreur && <p className="text-muted">Chargement…</p>}

      {donnees && (
        <>
          <p className="text-sm text-muted">{donnees.total} entrée(s)</p>
          {donnees.lignes.length === 0 ? (
            <Info>Aucune entrée dans le journal.</Info>
          ) : (
            <table className="w-full rounded-lg border border-border bg-surface text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3">Date</th>
                  <th className="p-3">Utilisateur</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Ressource</th>
                </tr>
              </thead>
              <tbody>
                {donnees.lignes.map((l) => (
                  <tr key={l.id} className="border-b border-border last:border-0">
                    <td className="p-3 whitespace-nowrap">{new Date(l.date).toLocaleString('fr-FR')}</td>
                    <td className="p-3">{l.utilisateur ?? '—'}</td>
                    <td className="p-3">{LIBELLES[l.action] ?? l.action}</td>
                    <td className="p-3 font-mono text-xs">{l.ressource ?? '—'}</td>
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