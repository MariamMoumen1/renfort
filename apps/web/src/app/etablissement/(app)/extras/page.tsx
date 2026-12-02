'use client';

// PAGE Rechercher des extras : barre de recherche en haut, cartes photo, favoris, fiche "Voir le profil".
// Photo = celle televersee par l'extra (champ photoUrl) sinon avatar par defaut.
// Le controle reel de la permission extras:search est fait par l'API (403 sinon).
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useApi } from '../../../../lib/use-api';
import { listerReferentiels, rechercherExtras } from '../../../../services/recherche-extras.service';
import type { ExtraTrouve, Filtres } from '../../../../services/recherche-extras.service';

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const VIDE: Filtres = { poste: '', ville: '', jour: '', debut: '', fin: '' };
const AVATAR = '/images/avatar-defaut.png';
const API = process.env.NEXT_PUBLIC_API_URL ?? '';
const CLE_FAVORIS = 'renfort-favoris-extras';

type Tri = 'pertinence' | 'distance' | 'experience';
type ExtraAvecPhoto = ExtraTrouve & { photoUrl?: string | null };

// Adresse complete de la photo (l'API renvoie un chemin du type /uploads/extras/xxx.jpg)
function urlPhoto(p?: string | null) {
  if (!p) return AVATAR;
  if (p.startsWith('http')) return p;
  try { return new URL(API).origin + p; } catch { return AVATAR; }
}

const Loupe = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.500-3.500" /></svg>
);
const Coeur = () => (
  <svg viewBox="0 0 24 24" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20.500s-8-4.700-8-11A4.500 4.500 0 0112 7a4.500 4.500 0 018 2.500c0 6.300-8 11-8 11z" /></svg>
);
const Fleche = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

// Couleurs des avatars a initiales (fond degrade, couleur des lettres)
const DEGRADES: [string, string][] = [
  ['linear-gradient(135deg,#f87914,#fbb26b)', '#c2550b'],
  ['linear-gradient(135deg,#2a2e41,#4a5072)', '#2a2e41'],
  ['linear-gradient(135deg,#fdd6c2,#fbb89a)', '#b8540b'],
  ['linear-gradient(135deg,#6b7090,#9aa0b8)', '#3a3f55'],
];

// Visuel d'un extra : sa photo si elle existe, sinon ses initiales sur une couleur (stable : calculee a partir de l'id)
function Visuel({ e }: { e: ExtraAvecPhoto }) {
  // On essaie d'abord la vraie photo de l'extra (envoyee depuis son profil mobile) ;
  // si elle n'existe pas (erreur 404), on affiche ses initiales.
  const [echec, setEchec] = useState(false);
  if (!echec) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`${API}/extras/photo/${e.id}`} alt={`${e.prenom} ${e.nom}`} onError={() => setEchec(true)} />;
  }
  let h = 0;
  for (const c of e.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [fond, encre] = DEGRADES[h % DEGRADES.length];
  const initiales = `${e.prenom[0] ?? ''}${e.nom[0] ?? ''}`.toUpperCase();
  return (
    <div className="ex-initiales" style={{ background: fond }} aria-label={`${e.prenom} ${e.nom}`}>
      <span style={{ color: encre }}>{initiales}</span>
    </div>
  );
}

export default function PageExtras() {
  const referentiels = useApi(listerReferentiels);
  const [formulaire, setFormulaire] = useState<Filtres>(VIDE);
  const [appliques, setAppliques] = useState<Filtres>(VIDE);
  const [horaires, setHoraires] = useState(false);
  const [texte, setTexte] = useState('');
  const [tri, setTri] = useState<Tri>('pertinence');
  const [favoris, setFavoris] = useState<string[]>([]);
  const [seulementFavoris, setSeulementFavoris] = useState(false);
  const [profil, setProfil] = useState<ExtraAvecPhoto | null>(null);

  // La recherche (serveur) est relancee seulement quand on clique sur "Rechercher"
  const chargeur = useCallback(() => rechercherExtras(appliques), [appliques]);
  const { donnees, erreur, chargement } = useApi(chargeur);

  // Favoris : gardes dans le navigateur
  useEffect(() => {
    try {
      const v = localStorage.getItem(CLE_FAVORIS);
      if (v) setFavoris(JSON.parse(v));
    } catch { /* stockage indisponible : on continue sans */ }
  }, []);
  function basculerFavori(id: string) {
    setFavoris((f) => {
      const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
      try { localStorage.setItem(CLE_FAVORIS, JSON.stringify(n)); } catch { /* ignore */ }
      return n;
    });
  }

  const maj = (cle: keyof Filtres, valeur: string) => setFormulaire((f) => ({ ...f, [cle]: valeur }));
  const libelle = (code: string) => referentiels.donnees?.postes.find((p) => p.code === code)?.libelle ?? code;

  function rechercher(e: FormEvent) {
    e.preventDefault();
    setAppliques(formulaire);
  }
  function reinitialiser() {
    setFormulaire(VIDE);
    setAppliques(VIDE);
    setTexte('');
  }

  // Liste affichee : recherche texte + favoris + tri (la pertinence = ordre de l'API : score puis distance)
  const t = texte.trim().toLowerCase();
  let liste: ExtraAvecPhoto[] = [...(donnees?.extras ?? [])];
  if (t) liste = liste.filter((e) => `${e.prenom} ${e.nom} ${e.postes.map(libelle).join(' ')}`.toLowerCase().includes(t));
  if (seulementFavoris) liste = liste.filter((e) => favoris.includes(e.id));
  if (tri === 'distance') liste.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
  if (tri === 'experience') liste.sort((a, b) => b.experience - a.experience);

  return (
    <div className="ex-page">
      <p className="ex-devise">Des rencontres professionnelles, en toute simplicité.</p>

      {/* ----- Barre de recherche (en haut) ----- */}
      <form onSubmit={rechercher} className="ex-barre">
        <div className="ex-barre-ligne">
          <div className="ex-champ-recherche">
            <Loupe />
            <input type="search" placeholder="Rechercher un extra, un métier…" value={texte} onChange={(e) => setTexte(e.target.value)} />
          </div>
          <select aria-label="Poste" value={formulaire.poste} onChange={(e) => maj('poste', e.target.value)}>
            <option value="">Tous les métiers</option>
            {referentiels.donnees?.postes.map((p) => <option key={p.code} value={p.code}>{p.libelle}</option>)}
          </select>
          <select aria-label="Ville" value={formulaire.ville} onChange={(e) => maj('ville', e.target.value)}>
            <option value="">Toutes les villes</option>
            {referentiels.donnees?.villes.map((v) => <option key={v}>{v}</option>)}
          </select>
          <select aria-label="Disponibilité" value={formulaire.jour} onChange={(e) => maj('jour', e.target.value)}>
            <option value="">Disponibilité</option>
            {JOURS.map((j) => <option key={j} value={j}>{j}</option>)}
          </select>
          <button type="submit" className="bg-primary"><Loupe /> Rechercher</button>
        </div>

        {horaires && (
          <div className="ex-barre-horaires">
            <label>De <input type="time" value={formulaire.debut} onChange={(e) => maj('debut', e.target.value)} /></label>
            <label>À <input type="time" value={formulaire.fin} onChange={(e) => maj('fin', e.target.value)} /></label>
          </div>
        )}
        <div className="ex-barre-liens">
          <button type="button" onClick={() => setHoraires((h) => !h)}>{horaires ? 'Masquer les horaires' : 'Affiner par horaires'}</button>
          <button type="button" onClick={reinitialiser}>Réinitialiser</button>
        </div>
      </form>

      {chargement && <p className="ex-sous">Recherche en cours…</p>}
      {erreur && <p className="text-danger">{String(erreur)}</p>}

      {donnees && (
        <>
          <div className="ex-resume">
            <div>
              <h2>{liste.length} Extra{liste.length > 1 ? 's' : ''} trouvé{liste.length > 1 ? 's' : ''}</h2>
              <p className="ex-sous">Découvrez notre sélection de profils. Le score (0 à 100) estime les chances que l&apos;extra vienne et travaille bien.</p>
            </div>
            <label className="ex-tri">Trier par
              <select value={tri} onChange={(e) => setTri(e.target.value as Tri)}>
                <option value="pertinence">Pertinence</option>
                <option value="distance">Distance</option>
                <option value="experience">Expérience</option>
              </select>
            </label>
          </div>

          <button type="button" className={`ex-favoris ${seulementFavoris ? 'actif' : ''}`} onClick={() => setSeulementFavoris((s) => !s)}>
            <Coeur /> Mes favoris ({favoris.length})
          </button>

          {liste.length === 0 ? (
            <p className="ex-sous">Aucun extra ne correspond. Essaie d&apos;enlever un filtre.</p>
          ) : (
            <div className="ex-grille">
              {liste.map((e) => {
                const jours = Array.from(new Set(e.disponibilites.map((d) => d.jour)));
                const autres = e.postes.slice(1).map(libelle);
                const aime = favoris.includes(e.id);
                return (
                  <article key={e.id} className="ex-carte">
                    <div className="ex-photo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <Visuel e={e} />
                      <span className={`ex-badge ${jours.length > 0 ? 'ok' : 'non'}`}>
                        {jours.length > 0 ? 'Disponible' : 'Dispos non renseignées'}
                      </span>
                      <button type="button" className={`ex-coeur ${aime ? 'actif' : ''}`} aria-label={aime ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => basculerFavori(e.id)}>
                        <Coeur />
                      </button>
                    </div>
                    <div className="ex-corps">
                      <h3>{e.prenom} {e.nom}</h3>
                      <p className="ex-poste">{e.postes.length > 0 ? libelle(e.postes[0]) : 'Poste non renseigné'}</p>
                      <p className="ex-ligne">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.200 7-12a7 7 0 10-14 0c0 5.800 7 12 7 12z" /><circle cx="12" cy="9" r="2.500" /></svg>
                        {e.ville ?? 'Ville non renseignée'}{e.distanceKm !== null && ` · ${e.distanceKm} km`}
                      </p>
                      <div className="ex-separe">
                        <span>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18" /></svg>
                          {e.experience} an{e.experience > 1 ? 's' : ''} d&apos;expérience
                        </span>
                        {typeof e.score === 'number' && (
                          <strong title="Score de compatibilité (0 à 100)"><i>★</i> {Math.round(e.score)}<small>/100</small></strong>
                        )}
                      </div>
                      <p className="ex-langues">{jours.length > 0 ? `Dispo : ${jours.map((j) => j.slice(0, 3)).join(' · ')}` : 'Aucune disponibilité renseignée'}</p>
                      <div className="ex-puces">
                        {autres.slice(0, 2).map((p) => <span key={p} className="orange">{p}</span>)}
                        {autres.length > 2 && <span className="gris">+{autres.length - 2}</span>}
                        <span className="gris">Rayon {e.rayonKm} km</span>
                      </div>
                      <button type="button" className="ex-voir" onClick={() => setProfil(e)}>Voir le profil <Fleche /></button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <p className="ex-fin">{liste.length} sur {donnees.total} profil{donnees.total > 1 ? 's' : ''} affiché{liste.length > 1 ? 's' : ''}</p>
        </>
      )}

      {/* ----- Fiche "Voir le profil" ----- */}
      {profil && (
        <div className="ex-fond" onClick={() => setProfil(null)} role="presentation">
          <div className="ex-modal" role="dialog" aria-modal="true" aria-label={`Profil de ${profil.prenom} ${profil.nom}`} onClick={(e) => e.stopPropagation()}>
            <div className="ex-modal-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <Visuel e={profil} />
            </div>
            <div className="ex-modal-corps">
              <button type="button" className="ex-fermer" aria-label="Fermer" onClick={() => setProfil(null)}>×</button>
              <h3>{profil.prenom} {profil.nom}</h3>
              <p className="ex-poste">{profil.postes.map(libelle).join(' · ') || 'Poste non renseigné'}</p>
              <p className="ex-ligne">{profil.ville ?? 'Ville non renseignée'}{profil.distanceKm !== null && ` · à ${profil.distanceKm} km`}</p>
              <div className="ex-infos">
                <div><small>Expérience</small><strong>{profil.experience} an{profil.experience > 1 ? 's' : ''}</strong></div>
                <div><small>Rayon de déplacement</small><strong>{profil.rayonKm} km</strong></div>
                <div><small>Score</small><strong>{typeof profil.score === 'number' ? `${Math.round(profil.score)} / 100` : '—'}</strong></div>
              </div>
              <h4>Disponibilités</h4>
              {profil.disponibilites.length === 0 ? (
                <p className="ex-sous">Aucune disponibilité renseignée.</p>
              ) : (
                <ul className="ex-dispos">
                  {profil.disponibilites.map((d, i) => (
                    <li key={i}><span>{d.jour}</span><span>{d.debut} – {d.fin}</span></li>
                  ))}
                </ul>
              )}
              <p className="ex-sous">Les coordonnées de l&apos;extra sont visibles après sa confirmation sur une de vos missions.</p>
              <button type="button" className={`ex-coeur-texte ${favoris.includes(profil.id) ? 'actif' : ''}`} onClick={() => basculerFavori(profil.id)}>
                <Coeur /> {favoris.includes(profil.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}