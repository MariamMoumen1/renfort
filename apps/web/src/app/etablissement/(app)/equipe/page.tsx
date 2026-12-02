'use client';

// PAGE Équipe & accès (ET-03, maquette D) : réservée au gérant.
// Tableau des membres avec leurs services et permissions, invitation d'un manager,
// modification de ses droits, renvoi d'invitation.
import { useState } from 'react';
import { Bouton, Info } from '../../../../components/ui';
import { FormulaireManager } from '../../../../components/equipe/FormulaireManager';
import { PERMISSIONS } from '../../../../lib/permissions';
import { useMoi } from '../../../../lib/session';
import { messageErreur, useApi } from '../../../../lib/use-api';
import { inviterManager, listerEquipe, modifierManager, renvoyerInvitation } from '../../../../services/equipe.service';
import { listerServices } from '../../../../services/services-etab.service';

// Chargement des deux listes en parallèle (fonction hors composant, voir use-api.ts)
const chargerTout = () => Promise.all([listerEquipe(), listerServices()]);

export default function PageEquipe() {
  const moi = useMoi();
  // Contrôle d'affichage seulement : l'API refuse de toute façon un manager (403)
  if (moi.role !== 'gerant') return <Info>Cette page est réservée au gérant.</Info>;
  return <Equipe />;
}

function Equipe() {
  const { donnees, erreur, chargement, recharger } = useApi(chargerTout);
  const [invitation, setInvitation] = useState(false);
  const [enEdition, setEnEdition] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (erreur) return <Info>{erreur}</Info>;
  if (chargement || !donnees) return <p className="text-muted">Chargement…</p>;
  const [membres, services] = donnees;

  async function renvoyer(id: string) {
    try {
      await renvoyerInvitation(id);
      setMessage('Invitation renvoyée par email.');
    } catch (e) {
      setMessage(messageErreur(e));
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-primary">Équipe &amp; accès</h1>
        {!invitation && <Bouton onClick={() => setInvitation(true)}>Inviter un manager</Bouton>}
      </div>

      {message && <Info>{message}</Info>}

      {invitation && (
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="mb-3 font-semibold">Inviter un manager</h2>
          <FormulaireManager
            avecEmail
            services={services}
            libelleBouton="Envoyer l'invitation"
            onAnnuler={() => setInvitation(false)}
            onValider={async (droits, email) => {
              const r = await inviterManager(email, droits);
              setMessage(
                r.emailEnvoye
                  ? `Invitation envoyée à ${r.email}.`
                  : `Manager créé, mais l'email n'a pas pu partir : utilisez « Renvoyer l'invitation ».`,
              );
              setInvitation(false);
              recharger();
            }}
          />
        </div>
      )}

      <table className="w-full rounded-lg border border-border bg-surface text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="p-3">Membre</th>
            <th className="p-3">Services</th>
            {PERMISSIONS.map((p) => (
              <th key={p.cle} className="p-3 text-center text-xs">{p.libelle}</th>
            ))}
            <th className="p-3" />
          </tr>
        </thead>
        <tbody>
          {membres.map((m) => (
            <tr key={m.id} className="border-b border-border align-top last:border-0">
              <td className="p-3">
                <p className="font-medium">{m.email}</p>
                <p className="text-xs text-muted">
                  {m.role === 'gerant' ? 'Gérant' : m.actif ? 'Manager' : 'Manager · invitation en attente'}
                </p>
              </td>
              <td className="p-3">{m.tousLesServices ? 'Tous' : m.services.map((s) => s.nom).join(', ') || '—'}</td>
              {PERMISSIONS.map((p) => (
                <td key={p.cle} className="p-3 text-center">
                  {m.role === 'gerant' || m.permissions.includes(p.cle) ? '✓' : '☐'}
                </td>
              ))}
              <td className="space-y-1 p-3 text-right">
                {m.role === 'manager' && (
                  <>
                    <button onClick={() => setEnEdition(enEdition === m.id ? null : m.id)} className="block w-full text-primary underline">
                      Modifier
                    </button>
                    {!m.actif && (
                      <button onClick={() => renvoyer(m.id)} className="block w-full text-primary underline">
                        Renvoyer l&apos;invitation
                      </button>
                    )}
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {membres
        .filter((m) => m.id === enEdition)
        .map((m) => (
          <div key={m.id} className="rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 font-semibold">Droits de {m.email}</h2>
            <FormulaireManager
              services={services}
              initial={{ serviceIds: m.services.map((s) => s.id), permissions: m.permissions }}
              libelleBouton="Enregistrer"
              onAnnuler={() => setEnEdition(null)}
              onValider={async (droits) => {
                await modifierManager(m.id, droits);
                setMessage('Droits mis à jour.');
                setEnEdition(null);
                recharger();
              }}
            />
          </div>
        ))}
    </div>
  );
}