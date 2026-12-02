'use client';

// PAGE Historique : missions terminées ou annulées, avec les extras confirmés.
// Un manager ne voit que les missions de ses services (filtre appliqué par l'API).
import { FormEvent, useCallback, useState } from 'react';
import { Bouton, Erreurs } from '../../../../components/ui';
import { useMoi } from '../../../../lib/session';
import { useApi } from '../../../../lib/use-api';
import { listerHistorique } from '../../../../services/historique.service';

const champ = 'mt-1 rounded-md border border-border bg-surface px-3 py-2';
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const heure = (d: string) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export default function PageHistorique() {
  const moi = useMoi();
  const [formulaire, setFormulaire] = useState({ du: '', au: '' });
  const [periode, setPeriode] = useState({ du: '', au: '' });

  const chargeur = useCallback(() => listerHistorique(periode.du, periode.au), [periode]);
  const { donnees: missions, erreur, chargement } = useApi(chargeur);

  function filtrer(e: FormEvent) {
    e.preventDefault();
    setPeriode(formulaire);
  }

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Historique</h1>
      {moi.role === 'manager' && (
        <p className="text-sm text-muted">Vous voyez uniquement les missions de vos services.</p>
      )}

      <form onSubmit={filtrer} className="flex flex-wrap items-end gap-3">
        <label className="block text-sm">Du
          <input type="date" value={formulaire.du} onChange={(e) => setFormulaire({ ...formulaire, du: e.target.value })} className={champ} />
        </label>
        <label className="block text-sm">Au
          <input type="date" value={formulaire.au} onChange={(e) => setFormulaire({ ...formulaire, au: e.target.value })} className={champ} />
        </label>
        <Bouton type="submit">Filtrer</Bouton>
        <Bouton
          type="button"
          secondaire
          onClick={() => {
            setFormulaire({ du: '', au: '' });
            setPeriode({ du: '', au: '' });
          }}
        >
          Réinitialiser
        </Bouton>
      </form>

      <Erreurs messages={erreur ? [erreur] : []} />
      {chargement && <p className="text-muted">Chargement…</p>}
      {missions && missions.length === 0 && <p className="text-muted">Aucune mission dans l&apos;historique.</p>}

      {missions && missions.length > 0 && (
        <table className="w-full rounded-lg border border-border bg-surface text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="p-3">Mission</th>
              <th className="p-3">Service</th>
              <th className="p-3">Date</th>
              <th className="p-3">Postes</th>
              <th className="p-3">Extras confirmés</th>
              <th className="p-3">Taux</th>
              <th className="p-3">Statut</th>
            </tr>
          </thead>
          <tbody>
            {missions.map((m) => (
              <tr key={m.id} className="border-b border-border align-top last:border-0">
                <td className="p-3 font-medium">{m.poste}</td>
                <td className="p-3">{m.service}</td>
                <td className="p-3">{jour(m.startAt)} {heure(m.startAt)}–{heure(m.endAt)}</td>
                <td className="p-3">{m.nbConfirmes}/{m.nbPostes}</td>
                <td className="p-3">{m.extras.length > 0 ? m.extras.join(', ') : '—'}</td>
                <td className="p-3">{m.tauxHoraire.toFixed(2)} €/h</td>
                <td className="p-3">
                  <span className="rounded-full border border-border px-2 py-0.5 text-xs">
                    {m.statut === 'annulee' ? 'Annulée' : 'Terminée'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}