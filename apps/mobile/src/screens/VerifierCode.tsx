// Saisie du code à 6 chiffres reçu par email (EX-01, maquette : "Écran suivant"). Ouvre la session si le code est bon.
import { useState } from 'react';
import { Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { messagesErreur } from '../lib/erreurs';
import { useSession } from '../lib/session';
import { renvoyer, verifier } from '../services/auth.service';
import { Bouton, Champ, Ecran, Erreurs, Info, Lien } from '../components/ui';
import { couleurs } from '../theme';
import type { AuthParams } from '../navigation/types';

export default function VerifierCode({ route }: NativeStackScreenProps<AuthParams, 'VerifierCode'>) {
  const { email } = route.params;
  const { ouvrirSession } = useSession();
  const [code, setCode] = useState('');
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  async function valider() {
    setErreurs([]);
    setMessage(null);
    if (!/^\d{6}$/.test(code)) return setErreurs(['Le code doit contenir 6 chiffres.']);
    setChargement(true);
    try {
      await ouvrirSession(await verifier(email, code));
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setChargement(false);
    }
  }

  async function renvoyerCode() {
    setErreurs([]);
    try {
      await renvoyer(email);
      setMessage('Un nouveau code vient de vous être envoyé.');
    } catch (e) {
      setErreurs(messagesErreur(e));
    }
  }

  return (
    <Ecran>
      <Text style={{ fontSize: 24, fontWeight: '700', color: couleurs.primary, marginBottom: 8 }}>Vérifiez votre email</Text>
      <Text style={{ color: couleurs.muted, marginBottom: 20 }}>Un code à 6 chiffres a été envoyé à {email}. Il est valable 10 minutes.</Text>
      <Champ label="Code à 6 chiffres" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
      {message && <Info>{message}</Info>}
      <Erreurs messages={erreurs} />
      <Bouton titre="Valider" onPress={valider} chargement={chargement} />
      <Lien titre="Renvoyer le code" onPress={renvoyerCode} />
    </Ecran>
  );
}