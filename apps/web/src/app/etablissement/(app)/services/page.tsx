'use client';

// PAGE Services (ET-02) : liste des services ; le gérant peut en ajouter/supprimer,
// le manager voit seulement les siens (l'API filtre, ce n'est pas qu'un affichage).
import { FormEvent, useState } from 'react';
import { Bouton, Champ, Erreurs } from '../../../../components/ui';
import { useMoi } from '../../../../lib/session';
import { messageErreur, useApi } from '../../../../lib/use-api';
import { creerService, listerServices, supprimerService } from '../../../../services/services-etab.service';

export default function PageServices() {
  const moi = useMoi();
  const estGerant = moi.role === 'gerant';
  const { donnees: services, erreur, chargement, recharger } = useApi(listerServices);
  const [nom, setNom] = useState('');
  const [erreurAction, setErreurAction] = useState<string | null>(null);

  async function ajouter(e: FormEvent) {
    e.preventDefault();
    setErreurAction(null);
    try {
      await creerService(nom);
      setNom('');
      recharger();
    } catch (err) {
      setErreurAction(messageErreur(err));
    }
  }

  async function retirer(id: string, nomService: string) {
    if (!window.confirm(`Supprimer le service « ${nomService} » ?`)) return;
    setErreurAction(null);
    try {
      await supprimerService(id);
      recharger();
    } catch (err) {
      setErreurAction(messageErreur(err));
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Services</h1>

      {estGerant && (
        <form onSubmit={ajouter} className="flex items-end gap-2">
          <div className="flex-1">
            <Champ label="Nouveau service" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Salle, Cuisine, Bar…" required />
          </div>
          <Bouton type="submit">Ajouter</Bouton>
        </form>
      )}

      <Erreurs messages={[erreur, erreurAction].filter((m): m is string => !!m)} />
      {chargement && <p className="text-muted">Chargement…</p>}
      {services && services.length === 0 && <p className="text-muted">Aucun service pour le moment.</p>}

      {services && services.length > 0 && (
        <table className="w-full rounded-lg border border-border bg-surface text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="p-3">Service</th>
              <th className="p-3">Missions</th>
              <th className="p-3">Managers</th>
              {estGerant && <th className="p-3" />}
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-0">
                <td className="p-3 font-medium">{s.nom}</td>
                <td className="p-3">{s.nbMissions}</td>
                <td className="p-3">{s.nbManagers}</td>
                {estGerant && (
                  <td className="p-3 text-right">
                    <button onClick={() => retirer(s.id, s.nom)} className="text-danger underline">Supprimer</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}