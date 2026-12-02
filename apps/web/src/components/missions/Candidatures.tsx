'use client';

// Candidatures d'une mission (maquette B) en 4 colonnes : Reçues / Shortlist / Confirmés / Refusées.
// Chaque carte a des boutons pour la déplacer, y compris en arrière (annuler une erreur de clic).
// Mise à jour sans recharger la page : l'écran interroge l'API toutes les 10 secondes (ET-07).
import { useCallback, useEffect, useState } from 'react';
import { Info } from '../ui';
import { messageErreur, useApi } from '../../lib/use-api';
import { libellePoste } from '../../lib/postes';
import { deciderCandidature, listerCandidatures } from '../../services/missions.service';
import type { CandidatureLigne } from '../../services/missions.service';
import { jourMois } from './format';

type Decision = 'envoyee' | 'shortlist' | 'confirmee' | 'refusee';
type Genre = 'succes' | 'principal' | 'danger' | 'retour';
type Action = { libelle: string; statut: Decision; genre: Genre };
type Props = { missionId: string; peutDecider: boolean; onChange: () => void };

// Petites icônes des colonnes vides
const PICTOS: Record<string, string> = {
  recues: 'M3 13l3-8h12l3 8v6a1 1 0 01-1 1H4a1 1 0 01-1-1zM3 13h5l1 3h6l1-3h5',
  shortlist: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.200 6.500 20.200l1-6.200L3 9.600l6.200-.9z',
  confirmes: 'M5 12.500l4.500 4.500L19 7',
  refusees: 'M6 6l12 12M18 6L6 18',
};

const initiales = (prenom: string, nom: string) => `${prenom[0] ?? ''}${nom[0] ?? ''}`.toUpperCase();

export function Candidatures({ missionId, peutDecider, onChange }: Props) {
  const chargeur = useCallback(() => listerCandidatures(missionId), [missionId]);
  const { donnees, erreur, recharger } = useApi(chargeur);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const minuteur = setInterval(recharger, 10000);
    return () => clearInterval(minuteur);
  }, [recharger]);

  if (!donnees) return erreur ? <Info>{erreur}</Info> : <p className="text-muted">Chargement…</p>;

  async function decider(id: string, statut: Decision) {
    setMessage(null);
    try {
      await deciderCandidature(id, statut);
      recharger();
      onChange();
    } catch (e) {
      setMessage(messageErreur(e));
    }
  }

  const liste = donnees.candidatures;
  const recues = liste.filter((c) => c.statut === 'envoyee' || c.statut === 'vue');
  const shortlist = liste.filter((c) => c.statut === 'shortlist');
  const confirmes = liste.filter((c) => c.statut === 'confirmee');
  const refusees = liste.filter((c) => c.statut === 'refusee');
  const titre = libellePoste(donnees.mission.poste).split(' / ')[0];

  const carte = (c: CandidatureLigne, actions: Action[]) => (
    <div key={c.id} className="cd-carte">
      <div className="cd-qui">
        <span className="cd-avatar">{initiales(c.extra.prenom, c.extra.nom)}</span>
        <strong>{c.extra.prenom} {c.extra.nom}</strong>
      </div>
      <p className="cd-lieu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
        {c.extra.experience === 0 ? 'nouveau' : `${c.extra.experience} an(s)`}
        {c.extra.ville ? ` · ${c.extra.ville}` : ''}
      </p>
      {c.extra.telephone && <p className="cd-tel">{c.extra.telephone}</p>}
      <p className="cd-cand">Candidature · {titre}</p>
      {peutDecider && actions.length > 0 && (
        <div className="cd-actions">
          {actions.map((a) => (
            <button key={a.libelle} onClick={() => decider(c.id, a.statut)} className={`cd-btn cd-${a.genre}`}>
              {a.libelle}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const colonne = (cle: string, nom: string, vide: { titre: string; texte: string }, elements: React.ReactNode[]) => (
    <div className={`cd-col cd-col-${cle}`}>
      <div className="cd-col-tete">
        <span className="cd-col-nom"><i className="cd-point" />{nom}</span>
        <span className="cd-compte">{elements.length}</span>
      </div>
      {elements.length === 0 ? (
        <div className="cd-vide">
          <span className="cd-vide-rond">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={PICTOS[cle]} /></svg>
          </span>
          <p className="cd-vide-titre">{vide.titre}</p>
          <p className="cd-vide-texte">{vide.texte}</p>
        </div>
      ) : (
        <div className="cd-liste">{elements}</div>
      )}
    </div>
  );

  return (
    <div className="cd">
      <div className="cd-entete">
        <h2>
          Candidatures — {titre} {jourMois(donnees.mission.startAt)}
          <span className="cd-nb">{liste.length} profil{liste.length > 1 ? 's' : ''}</span>
        </h2>
        <span className="cd-auto"><i />Mise à jour automatique</span>
      </div>
      {message && <Info>{message}</Info>}
      <div className="cd-colonnes">
        {colonne('recues', 'Reçues', { titre: 'Aucune nouvelle candidature', texte: 'Les nouvelles candidatures apparaîtront ici.' }, recues.map((c) => carte(c, [
          { libelle: '★ Shortlister', statut: 'shortlist', genre: 'principal' },
          { libelle: '✕ Refuser', statut: 'refusee', genre: 'danger' },
        ])))}
        {colonne('shortlist', 'Shortlist', { titre: 'Votre sélection se prépare', texte: 'Retrouvez ici les profils que vous souhaitez retenir.' }, shortlist.map((c) => carte(c, [
          { libelle: '✓ Confirmer', statut: 'confirmee', genre: 'succes' },
          { libelle: '✕ Refuser', statut: 'refusee', genre: 'danger' },
          { libelle: '↩ Remettre en reçues', statut: 'envoyee', genre: 'retour' },
        ])))}
        {colonne('confirmes', 'Confirmés', { titre: 'Aucun extra confirmé', texte: 'Les candidats validés pour ce service apparaîtront ici.' }, confirmes.map((c) => carte(c, [
          { libelle: '↩ Annuler la confirmation', statut: 'shortlist', genre: 'retour' },
        ])))}
        {colonne('refusees', 'Refusées', { titre: 'Aucune candidature refusée', texte: 'Les candidats non retenus seront regroupés ici.' }, refusees.map((c) => carte(c, [
          { libelle: '↩ Récupérer', statut: 'envoyee', genre: 'retour' },
        ])))}
      </div>
    </div>
  );
}