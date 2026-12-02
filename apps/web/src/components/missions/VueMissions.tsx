'use client';

// Bloc réutilisé par le tableau de bord ET la page Missions : tableau des missions + candidatures
// de la mission sélectionnée. Avec avecFormulaire, on peut aussi publier / annuler une mission.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bouton, Info } from '../ui';
import { libellePoste } from '../../lib/postes';
import { useMoi } from '../../lib/session';
import { messageErreur, useApi } from '../../lib/use-api';
import { annulerMission, chargerDemo, listerMissions } from '../../services/missions.service';
import { Candidatures } from './Candidatures';
import { FormulaireMission } from './FormulaireMission';
import { libelleStatut } from './format';

// Affichage de la date sur 2 lignes : "28/11" puis "11:00–15:00"
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
const heure = (d: string) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function VueMissions({ avecFormulaire }: { avecFormulaire: boolean }) {
  const moi = useMoi();
  // Confort d'affichage seulement : l'API vérifie les droits à chaque requête (403 sinon)
  const perms = (moi as unknown as { permissions?: string[] }).permissions;
  const a = (p: string) => moi.role === 'gerant' || !perms || perms.includes(p);

  const { donnees: missions, erreur, chargement, recharger } = useApi(listerMissions);
  const [choix, setChoix] = useState<string | null>(null);
  const [formulaire, setFormulaire] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Les nouvelles candidatures apparaissent sans recharger la page (ET-07)
  useEffect(() => {
    const minuteur = setInterval(recharger, 10000);
    return () => clearInterval(minuteur);
  }, [recharger]);

  // Mémorise la mission affichée. Sans ça, la sélection automatique (première mission avec une nouvelle
  // candidature) change dès qu'on shortliste la dernière nouvelle, et le panneau passe à une autre mission.
  useEffect(() => {
    if (choix === null && missions && missions.length > 0) {
      setChoix((missions.find((m) => m.nouvelles > 0) ?? missions[0]).id);
    }
  }, [choix, missions]);
  async function annuler(id: string) {
    if (!window.confirm('Annuler cette mission ? Les candidatures seront annulées.')) return;
    try {
      await annulerMission(id);
      setMessage('Mission annulée.');
      recharger();
    } catch (e) {
      setMessage(messageErreur(e));
    }
  }

  async function demo() {
    try {
      await chargerDemo();
      recharger();
    } catch (e) {
      setMessage(messageErreur(e));
    }
  }

  if (erreur && !missions) return <Info>{erreur}</Info>;
  if (chargement || !missions) return <p className="text-muted">Chargement…</p>;

  const selection =
    missions.find((m) => m.id === choix) ?? missions.find((m) => m.nouvelles > 0) ?? missions[0] ?? null;

  return (
    <div className="vm">
      <div className="vm-titre">
        <h2>Missions <span className="vm-nb">{missions.length}</span></h2>
        {avecFormulaire ? (
          !formulaire && a('missions:write') && <Bouton onClick={() => setFormulaire(true)}>+ Publier une mission</Bouton>
        ) : (
          <Link href="/etablissement/missions" className="vm-lien">Publier / gérer les missions →</Link>
        )}
      </div>

      {message && <Info>{message}</Info>}

      {formulaire && (
        <FormulaireMission
          onAnnuler={() => setFormulaire(false)}
          onPublie={(urgente) => {
            setFormulaire(false);
            setMessage(urgente ? 'Mission publiée (marquée urgente : début dans moins de 24 h).' : 'Mission publiée.');
            recharger();
          }}
        />
      )}

      {missions.length === 0 ? (
        <div className="space-y-2">
          <p className="text-muted">Aucune mission pour le moment.</p>
          {moi.role === 'gerant' && (
            <Bouton secondaire onClick={demo}>Charger des données de démonstration</Bouton>
          )}
        </div>
      ) : (
        <div className="vm-carte">
          <table className="vm-table">
            <thead>
              <tr>
                <th>Mission</th>
                <th>Service</th>
                <th>Date</th>
                <th>Postes</th>
                <th>Candidatures</th>
                <th>Statut</th>
                {avecFormulaire && <th />}
              </tr>
            </thead>
            <tbody>
              {missions.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => setChoix(m.id)}
                  className={selection?.id === m.id ? 'vm-sel' : ''}
                >
                  <td className="vm-mission">
                    {libellePoste(m.poste).split(' / ')[0]}
                    {selection?.id === m.id && <span className="vm-chevron" aria-hidden="true">›</span>}
                  </td>
                  <td><span className="vm-puce">{m.service.nom}</span></td>
                  <td>
                    <span className="vm-date">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
                      {jour(m.startAt)}
                    </span>
                    <span className="vm-heures">{heure(m.startAt)}–{heure(m.endAt)}</span>
                  </td>
                  <td>
                    <span className="vm-ratio"><b>{m.confirmes}</b> / {m.nbPostes}</span>
                    <span className="vm-barre"><i style={{ width: `${m.nbPostes > 0 ? Math.min(100, (m.confirmes / m.nbPostes) * 100) : 0}%` }} /></span>
                  </td>
                  <td>
                    <b>{m.nbCandidatures}</b>
                    {m.nouvelles > 0 && <span className="vm-nouvelle">{m.nouvelles} nouvelle{m.nouvelles > 1 ? 's' : ''}</span>}
                  </td>
                  <td><span className={`vm-statut st-${m.statut}`}>{libelleStatut(m)}</span></td>
                  {avecFormulaire && (
                    <td style={{ textAlign: 'right' }}>
                      {(m.statut === 'ouverte' || m.statut === 'pourvue') && a('missions:write') && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            annuler(m.id);
                          }}
                          className="text-danger underline"
                        >
                          Annuler
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="vm-pied">
            <span>{missions.length} mission{missions.length > 1 ? 's' : ''} affichée{missions.length > 1 ? 's' : ''}</span>
            <span>› Sélectionnez une mission pour voir ses candidatures</span>
          </div>
        </div>
      )}

      {selection && (
        <Candidatures key={selection.id} missionId={selection.id} peutDecider={a('candidatures:decide')} onChange={recharger} />
      )}
    </div>
  );
}