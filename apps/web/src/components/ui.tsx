// COMPOSANTS D'INTERFACE réutilisables (champ, bouton, messages d'erreur, carte de connexion).
// Les couleurs viennent du thème défini dans globals.css (bg-primary, text-danger...).
import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import ChampMotDePasse from './ChampMotDePasse';

export const classeChamp = 'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2';

export function Champ({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  // Mot de passe : même champ, avec l'œil pour afficher/masquer
  if (props.type === 'password') return <ChampMotDePasse label={label} {...props} />;
  return (
    <label className="block text-sm">
      {label}
      <input {...props} className={classeChamp} />
    </label>
  );
}

export function Bouton({
  chargement,
  secondaire,
  children,
  ...props
}: { chargement?: boolean; secondaire?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const style = secondaire
    ? 'border border-border bg-surface text-text'
    : 'bg-primary text-primary-foreground';
  return (
    <button {...props} disabled={chargement || props.disabled} className={`rounded-md px-4 py-2 disabled:opacity-50 ${style}`}>
      {children}
    </button>
  );
}

export function Erreurs({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <ul role="alert" className="rounded-md border border-danger p-3 text-sm text-danger">
      {messages.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  );
}

export function Info({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-border bg-background p-3 text-sm text-muted">{children}</p>;
}

import { AuthHabillage } from './ChampMotDePasse';

// Cadre des pages de connexion / creation de compte :
// formulaire a gauche, photo et message a droite (styles .lp-login* dans renfort-design.css)
export function CarteCentree({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <main className="lp-login">
      <section className="lp-login-gauche">
        <div className="lp-login-haut">
          <a href="/" className="lp-marque" aria-label="RENFORT - accueil">
            <svg viewBox="0 0 44 48" aria-hidden="true">
              <path fill="#f47a1f" fillRule="evenodd" d="M3 3h21c9.500 0 15.500 5 15.500 13 0 6-3.500 10.500-9.500 12.500L41 45H29.500L20 30.500h-6.500V45H3zM13.500 12v11h9.500c4 0 6.500-2 6.500-5.500S27 12 23 12z" />
            </svg>
            RENFORT<i>.</i>
          </a>
          <a href="/" className="lp-retour">← Accueil</a>
        </div>

        <div className="lp-login-cadre">
          <div className="lp-login-pastille">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" /></svg>
          </div>
          <p className="lp-eyebrow">Bienvenue chez RENFORT</p>
          <h1>{titre}</h1>
          <AuthHabillage part="sous-titre" />
          <AuthHabillage part="onglets" />
          <div className="lp-login-form">{children}</div>
          <AuthHabillage part="pied" />
        </div>

        <div className="lp-login-bas">
          <span>© 2026 RENFORT</span>
          <a href="/">← Retour à l&apos;accueil</a>
        </div>
      </section>

      <section className="lp-login-droite">
        <span className="lp-badge">L&apos;humain au cœur du service</span>
        <h2>Ensemble,<br />allons plus loin <em>!</em></h2>
        <p className="lp-accroche">Les bonnes rencontres font les grandes équipes.</p>
        <div className="lp-prochain">
          <p className="lp-eyebrow">Votre prochain renfort commence ici</p>
          <div className="lp-prochain-liste">
            <div>
              <span className="lp-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></span>
              Réponse sous 48h
            </div>
            <div>
              <span className="lp-ico"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z" /><path d="M8.500 12l2.500 2.500 4.500-5" /></svg></span>
              Talents vérifiés
            </div>
            <div>
              <span className="lp-ico"><svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg></span>
              Une solution flexible
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}