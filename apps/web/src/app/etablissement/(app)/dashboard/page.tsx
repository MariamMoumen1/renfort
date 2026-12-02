'use client';

// TABLEAU DE BORD : titre, droits, 3 compteurs calculés sur les vraies missions, puis le tableau des missions.
import Link from 'next/link';
import { useEffect } from 'react';
import { VueMissions } from '../../../../components/missions/VueMissions';
import { useMoi } from '../../../../lib/session';
import { useApi } from '../../../../lib/use-api';
import { listerMissions } from '../../../../services/missions.service';

const DROITS = ['missions:read', 'missions:write', 'candidatures:decide', 'extras:search'];
const deux = (n: number) => String(n).padStart(2, '0');

export default function PageDashboard() {
  const moi = useMoi();
  const perms = (moi as unknown as { permissions?: string[] }).permissions;
  const a = (p: string) => moi.role === 'gerant' || !perms || perms.includes(p);
  const role = moi.role === 'gerant' ? 'gérant' : 'manager';

  const { donnees: missions, recharger } = useApi(listerMissions);
  useEffect(() => {
    const minuteur = setInterval(recharger, 10000);
    return () => clearInterval(minuteur);
  }, [recharger]);

  const liste = missions ?? [];
  const ouvertes = liste.filter((m) => m.statut === 'ouverte');
  const postes = ouvertes.reduce((s, m) => s + Math.max(0, m.nbPostes - m.confirmes), 0);
  const nouvelles = liste.reduce((s, m) => s + m.nouvelles, 0);

  return (
    <div className="db-page">
      <div className="db-entete">
        <h1>Tableau de bord</h1>
        {a('missions:write') && (
          <Link href="/etablissement/missions" className="db-publier">
            <span aria-hidden="true">+</span> Publier une mission
          </Link>
        )}
      </div>
      <p className="db-sous">{moi.etablissement?.nom ?? 'Établissement'} · {role} · {moi.email}</p>

      <div className="db-puces">
        {DROITS.filter(a).map((d) => (
          <span key={d}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>
            {d}
          </span>
        ))}
      </div>

      <div className="db-cartes">
        <div className="db-carte">
          <p>Missions ouvertes</p>
          <strong>{deux(ouvertes.length)}</strong>
          <small>Services en cours de recrutement</small>
          <span className="db-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M3 13h18" /></svg></span>
        </div>
        <div className="db-carte">
          <p>Postes à pourvoir</p>
          <strong>{deux(postes)}</strong>
          <small>Sur vos missions ouvertes</small>
          <span className="db-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5" /><path d="M2 20v-1a6 6 0 0112 0v1M16 4.5a3.5 3.5 0 010 7M18 20v-1a6 6 0 00-3-5.2" /></svg></span>
        </div>
        <div className="db-carte">
          <p>Nouvelles candidatures</p>
          <strong>{deux(nouvelles)}</strong>
          <small>Profils à examiner</small>
          <span className="db-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 13l3-8h12l3 8v6a1 1 0 01-1 1H4a1 1 0 01-1-1zM3 13h5l1 3h6l1-3h5" /></svg></span>
        </div>
      </div>

      <VueMissions avecFormulaire={false} />
    </div>
  );
}