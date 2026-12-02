'use client';

// PAGE : première connexion du gérant, en 3 étapes (maquette A).
//   1. code d'accès + email   2. code reçu par email   3. création du mot de passe
// Les appels API sont dans services/auth.service.ts.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { ApiError, enregistrerSession } from '../../../lib/api';
import {
  creerMotDePasse,
  demarrerPremiereConnexion,
  verifierCodePremiereConnexion,
} from '../../../services/auth.service';
import { Bouton, CarteCentree, Champ, Erreurs, Info } from '../../../components/ui';

export default function PremiereConnexion() {
  const router = useRouter();
  const [etape, setEtape] = useState<1 | 2 | 3>(1);
  const [codeAcces, setCodeAcces] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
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

  // Étape 1 : l'API vérifie le code d'accès puis envoie un code à 6 chiffres par email
  const etape1 = () =>
    executer(async () => {
      await demarrerPremiereConnexion(codeAcces, email);
      setEtape(2);
    });

  // Étape 2 : l'API vérifie le code reçu et renvoie un jeton valable 10 min pour l'étape 3
  const etape2 = () =>
    executer(async () => {
      const r = await verifierCodePremiereConnexion(email, code);
      setSetupToken(r.setupToken);
      setEtape(3);
    });

  // Étape 3 : l'API enregistre le mot de passe (haché) et ouvre la session
  const etape3 = () =>
    executer(async () => {
      if (motDePasse !== confirmation) throw new ApiError(0, 'Les deux mots de passe ne sont pas identiques.');
      const jetons = await creerMotDePasse(setupToken, motDePasse);
      enregistrerSession(jetons);
      router.replace('/etablissement/dashboard');
    });

  const soumettre = (action: () => void) => (e: FormEvent) => {
    e.preventDefault();
    action();
  };

  return (
    <CarteCentree titre={`Première connexion · étape ${etape}/3`}>
      {etape === 1 && (
        <form onSubmit={soumettre(etape1)} className="space-y-4">
          <Info>Saisissez le code d&apos;accès transmis par RENFORT et votre email.</Info>
          <Champ
            label="Code d'accès"
            value={codeAcces}
            onChange={(e) => setCodeAcces(e.target.value.toUpperCase())}
            placeholder="XXXX-XXXX-XXXX"
            maxLength={14}
            autoComplete="off"
            required
          />
          <Champ label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          <Erreurs messages={erreurs} />
          <Bouton type="submit" chargement={chargement}>
            {chargement ? 'Envoi…' : 'Continuer'}
          </Bouton>
        </form>
      )}

      {etape === 2 && (
        <form onSubmit={soumettre(etape2)} className="space-y-4">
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
            <Bouton type="button" secondaire chargement={chargement} onClick={etape1}>
              Renvoyer le code
            </Bouton>
          </div>
        </form>
      )}

      {etape === 3 && (
        <form onSubmit={soumettre(etape3)} className="space-y-4">
          <Info>Choisissez votre mot de passe : 10 caractères minimum, avec au moins une lettre et un chiffre.</Info>
          <Champ
            label="Mot de passe"
            type="password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            autoComplete="new-password"
            minLength={10}
            required
          />
          <Champ
            label="Confirmer le mot de passe"
            type="password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="new-password"
            required
          />
          <Erreurs messages={erreurs} />
          <div className="flex gap-3">
            <Bouton type="submit" chargement={chargement}>
              {chargement ? 'Création…' : 'Créer mon mot de passe'}
            </Bouton>
            <Bouton type="button" secondaire onClick={() => setEtape(1)}>
              Recommencer
            </Bouton>
          </div>
        </form>
      )}

      <p className="text-sm text-muted">
        Vous avez déjà un mot de passe ?{' '}
        <Link href="/etablissement/connexion" className="text-primary underline">
          Se connecter
        </Link>
      </p>
    </CarteCentree>
  );
}