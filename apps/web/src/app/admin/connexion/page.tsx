'use client';

// PAGE : connexion du back-office RENFORT (admin).
// Même principe que la connexion établissement : 1) email + mot de passe, 2) code reçu par email.
// Différence : seul un compte "admin_renfort" est accepté ici.
// Les appels API restent dans services/auth.service.ts (on réutilise les mêmes fonctions).

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { ApiError, enregistrerSession } from '../../../lib/api';
import { demanderCodeConnexion, verifierCodeConnexion } from '../../../services/auth.service';
import { Bouton, CarteCentree, Champ, Erreurs, Info } from '../../../components/ui';

export default function ConnexionAdmin() {
  const router = useRouter();
  const [etape, setEtape] = useState<'identifiants' | 'code'>('identifiants');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [code, setCode] = useState('');
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [chargement, setChargement] = useState(false);

  // Exécute une action en gérant le chargement et l'affichage des erreurs
  async function executer(action: () => Promise<void>) {
    setChargement(true);
    setErreurs([]);
    try {
      await action();
    } catch (e) {
      setErreurs([e instanceof ApiError ? e.message : 'Une erreur est survenue.']);
    } finally {
      setChargement(false);
    }
  }

  const demanderCode = () =>
    executer(async () => {
      await demanderCodeConnexion(email, motDePasse);
      setEtape('code');
    });

  const verifierCode = () =>
    executer(async () => {
      const jetons = await verifierCodeConnexion(email, code);
      // Seul un admin peut entrer ici : sinon on n'enregistre pas la session.
      if (jetons.user.role !== 'admin_renfort') {
        setEtape('identifiants');
        setCode('');
        setMotDePasse('');
        setErreurs(['Ce compte n\'est pas un compte administrateur. Utilisez la connexion établissement.']);
        return;
      }
      enregistrerSession(jetons);
      router.replace('/admin/demandes');
    });

  const soumettre = (action: () => void) => (e: FormEvent) => {
    e.preventDefault();
    action();
  };

  if (etape === 'code') {
    return (
      <CarteCentree titre="Vérification">
        <form onSubmit={soumettre(verifierCode)} className="space-y-4">
          <Info>Un code à 6 chiffres a été envoyé à {email}. Il est valable 10 minutes (5 essais).</Info>
          <Champ
            label="Code reçu par email"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            required
          />
          <Erreurs messages={erreurs} />
          <div className="flex gap-3">
            <Bouton type="submit" chargement={chargement}>
              {chargement ? 'Vérification…' : 'Valider'}
            </Bouton>
            <Bouton type="button" secondaire chargement={chargement} onClick={demanderCode}>
              Renvoyer le code
            </Bouton>
          </div>
        </form>
      </CarteCentree>
    );
  }

  return (
    <CarteCentree titre="Back-office RENFORT">
      <form onSubmit={soumettre(demanderCode)} className="space-y-4">
        <Champ label="Email administrateur" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <Champ
          label="Mot de passe"
          type="password"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          autoComplete="current-password"
          required
        />
        <Erreurs messages={erreurs} />
        <Bouton type="submit" chargement={chargement}>
          {chargement ? 'Connexion…' : 'Se connecter'}
        </Bouton>
      </form>
    </CarteCentree>
  );
}