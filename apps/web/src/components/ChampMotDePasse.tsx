'use client';

// CHAMP MOT DE PASSE (web) : un champ normal + un bouton "œil" pour afficher/masquer ce qu'on tape.
// Utilisé automatiquement par Champ (components/ui.tsx) quand type="password".
import { InputHTMLAttributes, useState } from 'react';

export default function ChampMotDePasse({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="block text-sm">
      {label}
      <div className="relative">
        <input {...props} type={visible ? 'text' : 'password'} className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 pr-11" />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          title={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', lineHeight: 0 }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {visible ? (
              <>
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </>
            ) : (
              <>
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
    </label>
  );
}

// ----- Habillage de la page de connexion (nouveau design) : visible seulement sur les pages /connexion -----
import { usePathname as rfUsePathname } from 'next/navigation';
import RfLink from 'next/link';

export function AuthHabillage({ part }: { part: 'sous-titre' | 'onglets' | 'pied' }) {
  const chemin = rfUsePathname() ?? '';
  if (!chemin.endsWith('/connexion')) return null;
  const estAdmin = chemin.startsWith('/admin');

  if (part === 'sous-titre') {
    return <p className="lp-login-sous">Accédez à votre espace et profitez de nos services.</p>;
  }

  if (part === 'onglets') {
    return (
      <div className="lp-onglets">
        <RfLink href="/etablissement/connexion" className={!estAdmin ? 'actif' : ''}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4a1 1 0 011-1h8a1 1 0 011 1v17M15 9h3a1 1 0 011 1v11M3 21h18M9 7h2M9 11h2M9 15h2" /></svg>
          Établissement
        </RfLink>
        <span className="inactif" title="Les extras se connectent depuis l'application mobile">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.500-7 8-7s8 3 8 7" /></svg>
          Extra
        </span>
        <RfLink href="/admin/connexion" className={estAdmin ? 'actif' : ''}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z" /><path d="M8.500 12l2.500 2.500 4.500-5" /></svg>
          Administration
        </RfLink>
      </div>
    );
  }

  // part === 'pied'
  return (
    <>
      <div className="lp-ou">Ou continuer avec</div>
      <div className="lp-social">
        <button type="button" disabled>
          <svg viewBox="0 0 24 24" width="26" height="26"><path fill="#4285F4" d="M21.600 12.200c0-.7-.1-1.300-.2-1.900H12v3.700h5.400a4.600 4.600 0 01-2 3v2.500h3.200c1.900-1.700 3-4.300 3-7.300z" /><path fill="#34A853" d="M12 22c2.700 0 5-.9 6.600-2.500l-3.200-2.500c-.9.600-2 1-3.400 1-2.600 0-4.800-1.800-5.600-4.100H3.100v2.600A10 10 0 0012 22z" /><path fill="#FBBC05" d="M6.400 13.900a6 6 0 010-3.800V7.500H3.100a10 10 0 000 9z" /><path fill="#EA4335" d="M12 6c1.500 0 2.800.5 3.800 1.500l2.900-2.900A10 10 0 003.100 7.500l3.300 2.600C7.200 7.800 9.400 6 12 6z" /></svg>
          Google
        </button>
        <button type="button" disabled>
          <svg viewBox="0 0 24 24" width="26" height="26"><path fill="#f25022" d="M3 3h8.500v8.500H3z" /><path fill="#7fba00" d="M12.500 3H21v8.500h-8.500z" /><path fill="#00a4ef" d="M3 12.500h8.500V21H3z" /><path fill="#ffb900" d="M12.500 12.500H21V21h-8.500z" /></svg>
          Microsoft
        </button>
      </div>
      <p className="lp-social-note">Connexion sociale bientôt disponible.</p>
      {!estAdmin && (
        <p className="lp-inscription">
          Vous n&apos;avez pas de compte ? <RfLink href="/demande-acces">S&apos;inscrire →</RfLink>
        </p>
      )}
    </>
  );
}