// Inscription de l'extra (EX-01, maquette écran 1) : identité, email, mot de passe, consentement CGU.
// Les contrôles réels (majorité, mot de passe, email unique) sont refaits côté API.
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { messagesErreur } from '../lib/erreurs';
import { inscrire } from '../services/auth.service';
import { Bouton, Champ, Ecran, Erreurs, Lien } from '../components/ui';
import { couleurs } from '../theme';
import type { AuthParams } from '../navigation/types';

// "24/11/1995" -> "1995-11-24" (l'API attend AAAA-MM-JJ)
function versIso(texte: string): string | null {
  const t = texte.trim();
  const fr = t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (fr) return `${fr[3]}-${fr[2]}-${fr[1]}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

export default function Inscription({ navigation }: NativeStackScreenProps<AuthParams, 'Inscription'>) {
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [naissance, setNaissance] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [cgu, setCgu] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [chargement, setChargement] = useState(false);

  async function envoyer() {
    setErreurs([]);
    const dateNaissance = versIso(naissance);
    if (!prenom.trim() || !nom.trim() || !email.trim() || !motDePasse) return setErreurs(['Remplissez tous les champs.']);
    if (!dateNaissance) return setErreurs(['Date de naissance invalide (format JJ/MM/AAAA).']);
    if (!cgu) return setErreurs(['Vous devez accepter les CGU et la politique de confidentialité.']);

    setChargement(true);
    try {
      await inscrire({
        prenom: prenom.trim(),
        nom: nom.trim(),
        dateNaissance,
        email: email.trim(),
        password: motDePasse,
        consentementCgu: true,
      });
      navigation.navigate('VerifierCode', { email: email.trim().toLowerCase() });
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setChargement(false);
    }
  }

  return (
    <Ecran>
      <Text style={{ fontSize: 24, fontWeight: '700', color: couleurs.primary, marginBottom: 20 }}>Créer mon compte</Text>
      <Champ label="Prénom" value={prenom} onChangeText={setPrenom} autoCapitalize="words" />
      <Champ label="Nom" value={nom} onChangeText={setNom} autoCapitalize="words" />
      <Champ
        label="Date de naissance"
        aide="Format JJ/MM/AAAA. Il faut être majeur(e)."
        value={naissance}
        onChangeText={setNaissance}
        placeholder="24/11/1995"
        keyboardType="numbers-and-punctuation"
      />
      <Champ label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
      <Champ
        label="Mot de passe"
        aide="10 caractères minimum, avec au moins une lettre et un chiffre."
        value={motDePasse}
        onChangeText={setMotDePasse}
        secureTextEntry
        autoCapitalize="none"
      />
      <Pressable onPress={() => setCgu(!cgu)} style={{ marginBottom: 14 }}>
        <Text style={{ color: couleurs.text }}>{cgu ? '☑' : '☐'} J&apos;accepte les CGU et la politique de confidentialité</Text>
      </Pressable>
      <Erreurs messages={erreurs} />
      <Bouton titre="Créer mon compte" onPress={envoyer} chargement={chargement} />
      <Lien titre="Déjà un compte ? Se connecter" onPress={() => navigation.navigate('Connexion')} />
    </Ecran>
  );
}