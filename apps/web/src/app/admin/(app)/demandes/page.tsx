'use client';

// PAGE Demandes d'accès (AD-03, maquette E) : rapprochement avec le référentiel, validation, rejet.
// Après validation, le code d'accès s'affiche UNE SEULE FOIS (l'API n'en garde que l'empreinte).
import { useCallback, useState } from 'react';
import { Bouton, Erreurs, Info } from '../../../../components/ui';
import { messageErreur, useApi } from '../../../../lib/use-api';
import { listerDemandes, regenererCode, rejeterDemande, validerDemande } from '../../../../services/admin-demandes.service';
import type { CodeAcces, DemandeAdmin } from '../../../../services/admin-demandes.service';

const STATUT = { nouvelle: 'Nouvelle', rapprochee: 'Rapprochée', validee: 'Validée', rejetee: 'Rejetée' };
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR');
const select = 'mt-1 w-full rounded-md border border-border bg-surface px-2 py-1 text-sm';

// Couleur de la pastille de confiance : vert >= 85, orange >= 60, rouge sinon
const couleurConfiance = (n: number) =>
  n >= 85 ? { fond: '#e7f8f0', texte: '#0b7a49' } : n >= 60 ? { fond: '#fff6e5', texte: '#a15c00' } : { fond: '#fff5f5', texte: '#e5484d' };

export default function PageDemandes() {
  const [vue, setVue] = useState<'a_traiter' | 'traitees'>('a_traiter');
  const chargeur = useCallback(() => listerDemandes(vue), [vue]);
  const { donnees: demandes, erreur, chargement, recharger } = useApi(chargeur);

  const [choix, setChoix] = useState<Record<string, string>>({}); // demande -> établissement choisi
  const [code, setCode] = useState<CodeAcces | null>(null);
  const [erreurAction, setErreurAction] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);

  async function agir(id: string, action: () => Promise<void>) {
    setErreurAction(null);
    setEnCours(id);
    try {
      await action();
      recharger();
    } catch (e) {
      setErreurAction(messageErreur(e));
    } finally {
      setEnCours(null);
    }
  }

  // Établissement à utiliser pour valider : le seul candidat si correspondance exacte, sinon le choix de l'admin
  const refChoisi = (d: DemandeAdmin) => (d.correspondance === 'exacte' ? d.candidats[0]?.refId : choix[d.id]);

  function valider(d: DemandeAdmin) {
    const refId = refChoisi(d);
    if (!refId) return;
    return agir(d.id, async () => setCode(await validerDemande(d.id, refId)));
  }

  function rejeter(d: DemandeAdmin) {
    if (!window.confirm(`Rejeter la demande de « ${d.etablissementSaisi} » ?`)) return;
    return agir(d.id, async () => {
      await rejeterDemande(d.id);
    });
  }

  function regenerer(d: DemandeAdmin) {
    if (!window.confirm("Générer un nouveau code ? L'ancien ne fonctionnera plus.")) return;
    return agir(d.id, async () => setCode(await regenererCode(d.id)));
  }

  const onglet = (v: 'a_traiter' | 'traitees', libelle: string) => (
    <button
      onClick={() => setVue(v)}
      className={`rounded-md px-3 py-1.5 text-sm ${vue === v ? 'bg-primary text-primary-foreground' : 'border border-border bg-surface'}`}
    >
      {libelle}
    </button>
  );

  return (
    <div className="max-w-6xl space-y-6">
      <h1 className="text-2xl font-bold text-primary">Demandes d&apos;accès</h1>

      {code && (
        <div className="rounded-lg border border-success bg-surface p-4">
          <p className="font-semibold text-success">Code d&apos;accès pour {code.etablissement}</p>
          <p className="mt-2">
            Code : <span className="font-mono text-xl font-bold">{code.code}</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            Affiché une seule fois, à transmettre au gérant ({code.email}). Expire le{' '}
            {new Date(code.expiresAt).toLocaleDateString('fr-FR')} (7 jours).
          </p>
          <div className="mt-3 flex gap-2">
            <Bouton type="button" secondaire onClick={() => navigator.clipboard.writeText(code.code)}>Copier</Bouton>
            <Bouton type="button" onClick={() => setCode(null)}>J&apos;ai noté le code</Bouton>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        {onglet('a_traiter', 'À traiter')}
        {onglet('traitees', 'Traitées')}
      </div>

      <Erreurs messages={[erreur, erreurAction].filter((m): m is string => !!m)} />
      {chargement && <p className="text-muted">Chargement…</p>}
      {demandes && demandes.length === 0 && <Info>Aucune demande dans cette liste.</Info>}

      {demandes && demandes.length > 0 && (
        <table className="w-full rounded-lg border border-border bg-surface text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="p-3">Demande</th>
              <th className="p-3">Établissement saisi</th>
              <th className="p-3">SIRET saisi</th>
              <th className="p-3">{vue === 'a_traiter' ? 'Correspondance référentiel' : 'Statut'}</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {demandes.map((d) => {
              const occupe = enCours === d.id;
              const choisi = d.candidats.find((c) => c.refId === refChoisi(d));
              return (
                <tr key={d.id} className="border-b border-border align-top last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{d.idFormulaire ?? '—'}</p>
                    <p className="text-xs text-muted">{jour(d.horodatage)} · {d.nomContact}</p>
                    <p className="text-xs text-muted">{d.email}</p>
                  </td>
                  <td className="p-3">
                    {d.etablissementSaisi}
                    {d.ville && <span className="block text-xs text-muted">{d.ville}</span>}
                  </td>
                  <td className="p-3 font-mono text-xs">{d.siretSaisi ?? '—'}</td>

                  <td className="p-3">
                    {vue === 'traitees' && <span className="rounded-full border border-border px-2 py-0.5 text-xs">{STATUT[d.statut]}</span>}
                    {vue === 'a_traiter' && d.suggestion && (
                      <div className="mb-2 rounded-md border border-border bg-background p-2 text-xs">
                        <p>
                          Suggestion : <span className="font-semibold">{d.suggestion.nom}</span> · {d.suggestion.ville ?? '—'}{' '}
                          <span
                            style={{
                              background: couleurConfiance(d.suggestion.confiance).fond,
                              color: couleurConfiance(d.suggestion.confiance).texte,
                              borderRadius: 999,
                              padding: '2px 8px',
                              fontWeight: 700,
                            }}
                          >
                            confiance {d.suggestion.confiance} %
                          </span>
                        </p>
                        {d.correspondance === 'candidats' && (
                          <button type="button" onClick={() => setChoix({ ...choix, [d.id]: d.suggestion?.refId ?? '' })} className="mt-1 text-primary underline">
                            Utiliser cette suggestion
                          </button>
                        )}
                      </div>
                    )}
                    {vue === 'a_traiter' && d.alertes.length > 0 && (
                      <div className="mb-2 space-y-0.5 text-xs" style={{ color: '#a15c00' }}>
                        {d.alertes.map((a) => (
                          <p key={a}>⚠ {a}</p>
                        ))}
                      </div>
                    )}
                    {d.correspondance === 'exacte' && (
                      <p className="text-success">
                        ✓ correspondance exacte
                        <span className="block text-xs text-muted">
                          {d.candidats[0].nom} · {d.candidats[0].ville ?? '—'}
                          {d.candidats[0].dejaAbonne && ' · déjà abonné'}
                        </span>
                      </p>
                    )}
                    {d.correspondance === 'candidats' && (
                      <div>
                        <p className="text-accent">⚠ {d.candidats.length} candidat(s) possible(s)</p>
                        {d.noteSiret && <p className="text-xs text-muted">{d.noteSiret}</p>}
                        <select
                          value={choix[d.id] ?? ''}
                          onChange={(e) => setChoix({ ...choix, [d.id]: e.target.value })}
                          className={select}
                        >
                          <option value="">Choisir…</option>
                          {d.candidats.map((c) => (
                            <option key={c.refId} value={c.refId} disabled={c.dejaAbonne}>
                              {c.nom} · {c.ville ?? '—'} · {c.siret}{c.dejaAbonne ? ' (déjà abonné)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {d.correspondance === 'introuvable' && (
                      <p className="text-danger">
                        ✗ introuvable
                        {d.noteSiret && <span className="block text-xs text-muted">{d.noteSiret}</span>}
                      </p>
                    )}
                  </td>

                  <td className="space-y-1 p-3">
                    {vue === 'a_traiter' && (
                      <>
                        {d.correspondance !== 'introuvable' && (
                          <Bouton
                            type="button"
                            chargement={occupe}
                            disabled={!choisi || choisi.dejaAbonne}
                            onClick={() => valider(d)}
                          >
                            Valider
                          </Bouton>
                        )}
                        {d.correspondance === 'introuvable' && (
                          <a href={`mailto:${d.email}`} className="block text-primary underline">Contacter</a>
                        )}
                        <button disabled={occupe} onClick={() => rejeter(d)} className="block text-danger underline disabled:opacity-50">
                          Rejeter
                        </button>
                      </>
                    )}
                    {vue === 'traitees' && d.statut === 'validee' && (
                      <button disabled={occupe} onClick={() => regenerer(d)} className="text-primary underline disabled:opacity-50">
                        Régénérer le code
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}