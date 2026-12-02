'use client';

// Formulaire "Publier une mission" (maquette C) : service autorisé, poste, créneau, taux ≥ plancher,
// nombre de postes, description, aperçu des extras compatibles.
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Bouton, Erreurs, Info } from '../ui';
import { POSTES } from '../../lib/postes';
import { messageErreur, useApi } from '../../lib/use-api';
import { apercuExtras, publierMission } from '../../services/missions.service';
import { listerServices } from '../../services/services-etab.service';

const CLASSE = 'mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm';

function Etiquette({ texte, children }: { texte: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {texte}
      {children}
    </label>
  );
}

type Props = { onPublie: (urgente: boolean) => void; onAnnuler: () => void };

export function FormulaireMission({ onPublie, onAnnuler }: Props) {
  const { donnees: services } = useApi(listerServices);
  const [serviceId, setServiceId] = useState('');
  const [poste, setPoste] = useState(POSTES[0].code as string);
  const [debut, setDebut] = useState('');
  const [fin, setFin] = useState('');
  const [taux, setTaux] = useState('');
  const [nbPostes, setNbPostes] = useState('1');
  const [description, setDescription] = useState('');
  const [apercu, setApercu] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const plancher = POSTES.find((p) => p.code === poste)?.plancher ?? 0;

  // Aperçu des extras compatibles : recalculé quand le poste change
  useEffect(() => {
    let annule = false;
    setApercu(null);
    apercuExtras(poste)
      .then((r) => {
        if (!annule) setApercu(r.nb);
      })
      .catch(() => {
        if (!annule) setApercu(null);
      });
    return () => {
      annule = true;
    };
  }, [poste]);

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    const id = serviceId || services?.[0]?.id;
    if (!id) return setErreur("Créez d'abord un service (menu Services).");
    const d = new Date(debut);
    const f = new Date(fin);
    if (Number.isNaN(d.getTime()) || Number.isNaN(f.getTime())) return setErreur('Renseignez le début et la fin.');
    setChargement(true);
    try {
      const r = await publierMission({
        serviceId: id,
        poste,
        debut: d.toISOString(),
        fin: f.toISOString(),
        tauxHoraire: Number(taux),
        nbPostes: Number(nbPostes),
        description: description.trim() || undefined,
      });
      onPublie(r.urgente);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setChargement(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <h2 className="font-semibold">Publier une mission</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Etiquette texte="Service">
          <select className={CLASSE} value={serviceId || services?.[0]?.id || ''} onChange={(e) => setServiceId(e.target.value)}>
            {services?.map((s) => (
              <option key={s.id} value={s.id}>{s.nom}</option>
            ))}
          </select>
        </Etiquette>
        <Etiquette texte="Poste">
          <select className={CLASSE} value={poste} onChange={(e) => setPoste(e.target.value)}>
            {POSTES.map((p) => (
              <option key={p.code} value={p.code}>{p.libelle}</option>
            ))}
          </select>
        </Etiquette>
        <Etiquette texte="Début">
          <input className={CLASSE} type="datetime-local" required value={debut} onChange={(e) => setDebut(e.target.value)} />
        </Etiquette>
        <Etiquette texte="Fin">
          <input className={CLASSE} type="datetime-local" required value={fin} onChange={(e) => setFin(e.target.value)} />
        </Etiquette>
        <Etiquette texte={`Taux horaire (€) — minimum ${plancher.toFixed(2)} €`}>
          <input className={CLASSE} type="number" step="0.01" min={plancher} required value={taux} onChange={(e) => setTaux(e.target.value)} />
        </Etiquette>
        <Etiquette texte="Nombre de postes">
          <input className={CLASSE} type="number" min={1} required value={nbPostes} onChange={(e) => setNbPostes(e.target.value)} />
        </Etiquette>
      </div>
      <Etiquette texte="Description">
        <textarea className={CLASSE} rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Etiquette>

      {apercu !== null && (
        <Info>
          Aperçu : <b>{apercu} extra(s) compatible(s)</b> seront notifiés (poste + zone).
        </Info>
      )}

      <Erreurs messages={erreur ? [erreur] : []} />
      <div className="flex gap-2">
        <Bouton type="submit" chargement={chargement}>Publier</Bouton>
        <Bouton type="button" secondaire onClick={onAnnuler}>Annuler</Bouton>
      </div>
    </form>
  );
}