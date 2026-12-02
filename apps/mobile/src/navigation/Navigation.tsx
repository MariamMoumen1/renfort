// NAVIGATION : pas connecté -> écrans d'authentification ; connecté -> les 4 onglets de la maquette
// (Missions, Dispos, Candid., Profil) + l'écran Détail mission qui s'ouvre par-dessus.
import { ActivityIndicator, View } from 'react-native';
import { BriefcaseBusiness, CalendarDays, FileText, House, UserRound } from 'lucide-react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../lib/session';
import Accueil from '../screens/Accueil';
import Candidatures from '../screens/Candidatures';
import Connexion from '../screens/Connexion';
import DetailMission from '../screens/DetailMission';
import Dispos from '../screens/Dispos';
import Inscription from '../screens/Inscription';
import ListeMissions from '../screens/ListeMissions';
import Profil from '../screens/Profil';
import VerifierCode from '../screens/VerifierCode';
import { couleurs } from '../theme';
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import type { AppParams, AuthParams } from './types';

const PileAuth = createNativeStackNavigator<AuthParams>();
const PileApp = createNativeStackNavigator<AppParams>();
const Onglet = createBottomTabNavigator();

const POLICE_GRAS = 'PlusJakartaSans_700Bold';

// En-tête blanc sans ligne, titre en gras
const optionsEntete = {
  headerTintColor: couleurs.primary,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: couleurs.surface },
  headerTitleStyle: { fontFamily: POLICE_GRAS, color: couleurs.text, fontSize: 18 },
};
const optionsPile = { ...optionsEntete, contentStyle: { backgroundColor: couleurs.background } };

// Icône d'onglet : Lucide à trait épais (2,5) dans un carré arrondi 38x38.
// Actif = fond pêche + fin liseré orange + icône orange ; inactif = fond beige léger + icône gris-bleu. Transition douce.
const ICONES: Record<string, any> = {
  'home-outline': House,
  'briefcase-outline': BriefcaseBusiness,
  'calendar-outline': CalendarDays,
  'document-text-outline': FileText,
  'person-outline': UserRound,
};
function IconeOnglet({ nom, color, focused }: { nom: string; color: string; focused: boolean }) {
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: focused ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  }, [focused, v]);
  const Icone = ICONES[nom];
  return (
    <Animated.View
      style={{
        width: 38,
        height: 38,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ['#F7F2EC', '#FFF0E2'] }),
        borderColor: v.interpolate({ inputRange: [0, 1], outputRange: ['rgba(248,121,20,0)', 'rgba(248,121,20,0.35)'] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
      }}
    >
      <Icone size={23} color={color} strokeWidth={2.5} />
    </Animated.View>
  );
}

// Fabrique l'icône d'un onglet à partir de son nom
const icone =
  (nom: string) =>
  ({ color, focused }: { color: string; focused: boolean }) => <IconeOnglet nom={nom} color={color} focused={focused} />;

function Authentification() {
  return (
    <PileAuth.Navigator screenOptions={optionsPile}>
      <PileAuth.Screen name="Connexion" component={Connexion} options={{ title: 'RENFORT' }} />
      <PileAuth.Screen name="Inscription" component={Inscription} options={{ title: 'Inscription' }} />
      <PileAuth.Screen name="VerifierCode" component={VerifierCode} options={{ title: 'Code de vérification' }} />
    </PileAuth.Navigator>
  );
}

function Onglets() {
  const insets = useSafeAreaInsets();
  return (
    <Onglet.Navigator
      screenOptions={{
        ...optionsEntete,
        headerTitleAlign: 'center',
        tabBarActiveTintColor: '#e0650a',
        tabBarInactiveTintColor: '#737D99',
        // Pastille bleu clair derrière l'onglet actif (icône + texte)
        tabBarActiveBackgroundColor: 'transparent',
        tabBarItemStyle: { marginVertical: 4, paddingVertical: 2 },
        tabBarLabelStyle: { fontFamily: POLICE_GRAS, fontSize: 11, marginTop: 2 },
        tabBarStyle: {
          height: 70 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom,
          paddingHorizontal: 8,
          backgroundColor: couleurs.surface,
          borderTopWidth: 1,
          borderTopColor: couleurs.border,
        },
      }}
    >
      <Onglet.Screen name="Accueil" component={Accueil} options={{ headerTitle: 'Tableau de bord', tabBarIcon: icone('home-outline') }} />
      <Onglet.Screen name="Missions" component={ListeMissions} options={{ headerTitle: 'Missions pour moi', tabBarIcon: icone('briefcase-outline') }} />
      <Onglet.Screen name="Dispos" component={Dispos} options={{ headerTitle: 'Mes disponibilités', tabBarIcon: icone('calendar-outline') }} />
      <Onglet.Screen name="Candid." component={Candidatures} options={{ headerTitle: 'Mes candidatures', tabBarIcon: icone('document-text-outline') }} />
      <Onglet.Screen name="Profil" component={Profil} options={{ headerTitle: 'Mon profil', tabBarIcon: icone('person-outline') }} />
    </Onglet.Navigator>
  );
}

function Application() {
  return (
    <PileApp.Navigator screenOptions={optionsPile}>
      <PileApp.Screen name="Onglets" component={Onglets} options={{ headerShown: false }} />
      <PileApp.Screen name="DetailMission" component={DetailMission} options={{ title: 'Détail mission' }} />
    </PileApp.Navigator>
  );
}

// ECRAN DE DEMARRAGE : le logo RENFORT apparait au milieu avec une petite animation, puis l'app s'ouvre.
function Splash() {
  const echelle = useRef(new Animated.Value(0.55)).current;
  const opacite = useRef(new Animated.Value(0)).current;
  const texte = useRef(new Animated.Value(0)).current;
  const monte = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(opacite, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(echelle, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(texte, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(monte, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();
  }, [echelle, opacite, texte, monte]);

  return (
    <LinearGradient colors={['#fff4ea', '#ffffff', '#fde3d2']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ opacity: opacite, transform: [{ scale: echelle }] }}>
        <Svg width={96} height={104} viewBox="0 0 44 48">
          <Path
            fill="#f87914"
            fillRule="evenodd"
            d="M3 3h21c9.5 0 15.5 5 15.5 13 0 6-3.5 10.5-9.5 12.5L41 45H29.5L20 30.5h-6.5V45H3zM13.5 12v11h9.5c4 0 6.5-2 6.5-5.5S27 12 23 12z"
          />
        </Svg>
      </Animated.View>
      <Animated.Text
        style={{
          opacity: texte,
          transform: [{ translateY: monte }],
          marginTop: 18,
          fontSize: 30,
          letterSpacing: 2,
          fontFamily: 'PlusJakartaSans_700Bold',
          color: '#23263a',
        }}
      >
        RENFORT<Animated.Text style={{ color: '#f87914' }}>.</Animated.Text>
      </Animated.Text>
    </LinearGradient>
  );
}

export function Navigation() {
  const { etat } = useSession();
  const [splashFini, setSplashFini] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSplashFini(true), 2600);
    return () => clearTimeout(t);
  }, []);
  if (etat === 'chargement' || !splashFini) {
    return <Splash />;
  }
  return etat === 'connecte' ? <Application /> : <Authentification />;
}