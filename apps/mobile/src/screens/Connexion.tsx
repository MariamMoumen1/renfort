// Connexion de l'extra : email + mot de passe (pas de 2FA côté app, cf. cahier des charges).
// Design identique à la plateforme : photo en fond, logo et carte blanche au milieu.
import { useLayoutEffect, useState } from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ApiError } from '../lib/api';
import { messagesErreur } from '../lib/erreurs';
import { useSession } from '../lib/session';
import { connecter } from '../services/auth.service';
import { Bouton, Champ, Erreurs, Lien } from '../components/ui';
import { couleurs } from '../theme';
import type { AuthParams } from '../navigation/types';

export default function Connexion({ navigation }: NativeStackScreenProps<AuthParams, 'Connexion'>) {
  const { ouvrirSession } = useSession();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [chargement, setChargement] = useState(false);

  // Pas de barre de titre : la photo prend tout l'écran
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  async function envoyer() {
    setErreurs([]);
    if (!email.trim() || !motDePasse) return setErreurs(['Saisissez votre email et votre mot de passe.']);
    setChargement(true);
    try {
      await ouvrirSession(await connecter(email.trim(), motDePasse));
    } catch (e) {
      // Compte créé mais email jamais vérifié : l'API vient d'envoyer un nouveau code
      if (e instanceof ApiError && e.status === 403 && e.message.startsWith('Email non vérifié')) {
        navigation.navigate('VerifierCode', { email: email.trim().toLowerCase() });
      } else {
        setErreurs(messagesErreur(e));
      }
    } finally {
      setChargement(false);
    }
  }

  return (
    <ImageBackground source={require('../../assets/fond-connexion.jpg')} resizeMode="cover" style={{ flex: 1 }}>
      {/* Voile sombre léger pour que la carte ressorte */}
      <View style={{ flex: 1, backgroundColor: 'rgba(42, 46, 65, 0.38)' }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Carte au milieu */}
            <View
              style={{
                width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.97)',
                borderRadius: 28, padding: 24, boxShadow: '0px 20px 50px rgba(0, 0, 0, 0.25)',
              }}
            >
              {/* Logo */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <Svg width={34} height={37} viewBox="0 0 44 48">
                  <Path
                    d="M3 3h21c9.5 0 15.5 5 15.5 13 0 6-3.5 10.5-9.5 12.5L41 45H29.5L20 30.5h-6.5V45H3zM13.5 12v11h9.5c4 0 6.5-2 6.5-5.5S27 12 23 12z"
                    fill={couleurs.primary}
                    fillRule="evenodd"
                  />
                </Svg>
                <Text style={{ fontSize: 20, fontWeight: '800', color: couleurs.accent, letterSpacing: 1 }}>
                  RENFORT<Text style={{ color: couleurs.primary }}>.</Text>
                </Text>
              </View>

              <Text style={{ fontSize: 26, fontWeight: '800', color: couleurs.accent, letterSpacing: -0.5 }}>Connexion</Text>
              <Text style={{ color: couleurs.muted, fontSize: 14, marginTop: 4, marginBottom: 20 }}>
                Retrouvez vos missions et vos disponibilités.
              </Text>

              <Champ label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
              <Champ label="Mot de passe" value={motDePasse} onChangeText={setMotDePasse} secureTextEntry autoCapitalize="none" />
              <Erreurs messages={erreurs} />
              <Bouton titre="Se connecter" onPress={envoyer} chargement={chargement} />
              <Lien titre="Pas de compte ? Créer mon compte" onPress={() => navigation.navigate('Inscription')} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </ImageBackground>
  );
}