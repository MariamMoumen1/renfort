'use client';

// Formulaire réutilisé pour INVITER un manager (avec email) et MODIFIER ses droits (sans email).
// Il choisit les services et les permissions, puis appelle "onValider" fourni par la page.
import { FormEvent, useState } from 'react';
import { Bouton, Champ, Erreurs } from '../ui';
import { PERMISSIONS } from '../../lib/permissions';
import { messageErreur } from '../../lib/use-api';
import type { DroitsManager } from '../../services/equipe.service';

type Props = {
  services: { id: string; nom: string }[];
  avecEmail?: boolean;
  initial?: DroitsManager;
  libelleBouton: string;
  onValider: (droits: DroitsManager, email: string) => Promise<void>;
  onAnnuler?: () => void;
};

export function FormulaireManager({ services, avecEmail, initial, libelleBouton, onValider, onAnnuler }: Props) {
  const [email, setEmail] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>(initial?.serviceIds ?? []);
  const [permissions, setPermissions] = useState<string[]>(initial?.permissions ?? []);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  // Ajoute la valeur si absente, la retire si présente
  const basculer = (liste: string[], valeur: string) =>
    liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur];

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (serviceIds.length === 0) return setErreur('Choisissez au moins un service.');
    setChargement(true);
    try {
      await onValider({ serviceIds, permissions }, email);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setChargement(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4">
      {avecEmail && (
        <Champ label="Email du manager" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      )}

      <fieldset>
        <legend className="text-sm font-medium">Services accessibles</legend>
        {services.length === 0 && <p className="text-sm text-muted">Créez d&apos;abord un service (menu Services).</p>}
        <div className="mt-1 flex flex-wrap gap-3">
          {services.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={serviceIds.includes(s.id)} onChange={() => setServiceIds(basculer(serviceIds, s.id))} />
              {s.nom}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium">Permissions</legend>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {PERMISSIONS.map((p) => (
            <label key={p.cle} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={permissions.includes(p.cle)} onChange={() => setPermissions(basculer(permissions, p.cle))} />
              {p.libelle}
            </label>
          ))}
        </div>
      </fieldset>

      <Erreurs messages={erreur ? [erreur] : []} />
      <div className="flex gap-2">
        <Bouton type="submit" chargement={chargement}>{libelleBouton}</Bouton>
        {onAnnuler && <Bouton type="button" secondaire onClick={onAnnuler}>Annuler</Bouton>}
      </div>
    </form>
  );
}