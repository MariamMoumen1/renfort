// ACCUEIL (tableau de bord de l'extra) : des compteurs calculés à partir des routes qui existent déjà.
// Aucune nouvelle route API : on réutilise les fonctions de services/extra.service.ts.
import { useCallback, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { messagesErreur } from '../lib/erreurs';
import { creneau, libellePoste } from '../lib/format';
import { useSession } from '../lib/session';
import { lireDisponibilites, lireProfil, listerCandidatures, listerMissions } from '../services/extra.service';
import type { CandidatureExtra, ProfilExtra } from '../services/extra.service';
import { Erreurs } from '../components/ui';
import { couleurs, ombre, rayon } from '../theme';

const POLICE_GRAS = 'PlusJakartaSans_700Bold';
const MARRON = '#b45309';
const HAUTEUR_BANDEAU = 230;

// Une carte compteur : icône + gros chiffre + libellé. "fort" = carte orange pleine.
function Compteur({
  valeur, titre, icone, fort, onPress,
}: { valeur: string; titre: string; icone: keyof typeof Ionicons.glyphMap; fort?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: '48%', marginBottom: 12, padding: 16, borderRadius: rayon.carte,
          backgroundColor: fort ? couleurs.primary : couleurs.surface,
          borderWidth: fort ? 0 : 1, borderColor: couleurs.border, boxShadow: ombre.carte,
        },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <View
        style={{
          width: 40, height: 40, borderRadius: 13, marginBottom: 12, alignItems: 'center', justifyContent: 'center',
          backgroundColor: fort ? 'rgba(255,255,255,0.22)' : '#ffeddc',
        }}
      >
        <Ionicons name={icone} size={21} color={fort ? '#fff' : MARRON} />
      </View>
      <Text style={{ fontFamily: POLICE_GRAS, fontWeight: '800', fontSize: 26, color: fort ? '#fff' : couleurs.accent }}>{valeur}</Text>
      <Text style={{ marginTop: 2, fontSize: 12.5, color: fort ? 'rgba(255,255,255,0.9)' : couleurs.muted }}>{titre}</Text>
    </Pressable>
  );
}

const heuresDe = (c: CandidatureExtra) =>
  (new Date(c.mission.endAt).getTime() - new Date(c.mission.startAt).getTime()) / 3600000;

export default function Accueil() {
  const { appeler } = useSession();
  const navigation = useNavigation<any>();
  const [profil, setProfil] = useState<ProfilExtra | null>(null);
  const [nbMissions, setNbMissions] = useState('–');
  const [candidatures, setCandidatures] = useState<CandidatureExtra[]>([]);
  const [aDesDispos, setADesDispos] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [rafraichit, setRafraichit] = useState(false);

  const charger = useCallback(async () => {
    try {
      const [p, m, c, d] = await Promise.all([
        lireProfil(appeler),
        listerMissions(appeler),
        listerCandidatures(appeler),
        lireDisponibilites(appeler),
      ]);
      setProfil(p);
      setNbMissions(`${m.data.length}${m.nextCursor ? '+' : ''}`);
      setCandidatures(c);
      setADesDispos(d.creneaux.length > 0);
      setErreurs([]);
    } catch (e) {
      setErreurs(messagesErreur(e));
    }
  }, [appeler]);

  // Recharge à chaque fois que l'onglet est affiché
  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger]),
  );

  async function tirerPourRafraichir() {
    setRafraichit(true);
    await charger();
    setRafraichit(false);
  }

  // --- Calculs des compteurs ---
  const maintenant = new Date();
  const enAttente = candidatures.filter((c) => ['envoyee', 'vue', 'shortlist'].includes(c.statut)).length;
  const confirmees = candidatures
    .filter((c) => c.statut === 'confirmee' && new Date(c.mission.startAt) > maintenant)
    .sort((a, b) => new Date(a.mission.startAt).getTime() - new Date(b.mission.startAt).getTime());
  const gains = confirmees.reduce((somme, c) => somme + heuresDe(c) * c.mission.tauxHoraire, 0);
  const prochaine = confirmees[0];

  // Complétion du profil : 5 critères, 20 % chacun
  const criteres = profil
    ? [!!profil.telephone, profil.postes.length > 0, !!profil.ville, profil.rayonKm > 0, aDesDispos]
    : [];
  const pourcent = criteres.length ? Math.round((criteres.filter(Boolean).length / criteres.length) * 100) : 0;

  const titreSection = { fontFamily: POLICE_GRAS, fontWeight: '800' as const, fontSize: 17, color: couleurs.accent, marginTop: 6, marginBottom: 10 };
  const carteBlanche = {
    backgroundColor: couleurs.surface, borderRadius: rayon.carte, borderWidth: 1, borderColor: couleurs.border,
    padding: 16, marginBottom: 14, boxShadow: ombre.carte,
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: couleurs.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={rafraichit} onRefresh={tirerPourRafraichir} tintColor={couleurs.primary} />}
    >
      {/* Bandeau : photo de la serveuse à droite, texte sur fond clair à gauche */}
      <View style={{ height: HAUTEUR_BANDEAU, borderRadius: 26, overflow: 'hidden', backgroundColor: '#fff4ea', marginBottom: 18 }}>
        <Image
          source={require('../../assets/hero-serveuse.jpg')}
          resizeMode="cover"
          style={{ position: 'absolute', right: 0, top: 0, height: HAUTEUR_BANDEAU, width: HAUTEUR_BANDEAU * 1.78 }}
        />
        <LinearGradient
          colors={['rgba(255,247,240,0.98)', 'rgba(255,247,240,0.92)', 'rgba(255,247,240,0)']}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '78%' }}
        />
        <View style={{ flex: 1, justifyContent: 'center', padding: 20, maxWidth: '62%' }}>
          <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: MARRON }}>VOTRE ESPACE</Text>
          <Text style={{ fontFamily: POLICE_GRAS, fontWeight: '800', fontSize: 24, color: couleurs.accent, marginTop: 4, lineHeight: 29 }}>
            Bonjour {profil?.prenom ?? ''} 👋
          </Text>
          <Text style={{ color: couleurs.muted, fontSize: 13, marginTop: 4, marginBottom: 12 }}>
            Voici où vous en êtes aujourd&apos;hui.
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Missions')}
            style={{ alignSelf: 'flex-start', backgroundColor: couleurs.primary, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, boxShadow: ombre.bouton }}
          >
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13.5 }}>Voir les missions</Text>
          </Pressable>
        </View>
      </View>

      <Erreurs messages={erreurs} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Compteur fort icone="briefcase-outline" valeur={nbMissions} titre="Missions pour moi" onPress={() => navigation.navigate('Missions')} />
        <Compteur icone="time-outline" valeur={String(enAttente)} titre="Candidatures en attente" onPress={() => navigation.navigate('Candid.')} />
        <Compteur icone="checkmark-circle-outline" valeur={String(confirmees.length)} titre="Missions confirmées à venir" onPress={() => navigation.navigate('Candid.')} />
        <Compteur icone="cash-outline" valeur={`${Math.round(gains)} €`} titre="Gains prévus" />
      </View>

      <Text style={titreSection}>Prochaine mission</Text>
      <View style={carteBlanche}>
        {prochaine ? (
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: '#ffeddc', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="calendar-outline" size={24} color={MARRON} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: couleurs.accent }}>
                {libellePoste(prochaine.mission.poste)} · {prochaine.mission.etablissement}
              </Text>
              <Text style={{ color: couleurs.muted, marginTop: 2 }}>{creneau(prochaine.mission.startAt, prochaine.mission.endAt)}</Text>
              {prochaine.adresse && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                  <Ionicons name="location-outline" size={15} color={MARRON} />
                  <Text style={{ color: couleurs.text, flex: 1 }}>{prochaine.adresse}</Text>
                </View>
              )}
            </View>
          </View>
        ) : (
          <Text style={{ color: couleurs.muted }}>Aucune mission confirmée pour le moment. Consultez l&apos;onglet Missions.</Text>
        )}
      </View>

      <Text style={titreSection}>Mon profil</Text>
      <Pressable onPress={() => navigation.navigate('Profil')} style={({ pressed }) => [carteBlanche, pressed && { transform: [{ scale: 0.985 }] }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <Text style={{ color: couleurs.text, fontWeight: '600' }}>Profil complété</Text>
          <Text style={{ fontWeight: '800', fontSize: 16, color: pourcent === 100 ? couleurs.success : couleurs.primary }}>{pourcent} %</Text>
        </View>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: couleurs.primarySoft, overflow: 'hidden' }}>
          <View style={{ width: `${pourcent}%`, height: 10, borderRadius: 5, backgroundColor: pourcent === 100 ? couleurs.success : couleurs.primary }} />
        </View>
        {profil?.noteMoyenne != null && (
          <Text style={{ color: couleurs.muted, marginTop: 8, fontSize: 13 }}>Note {profil.noteMoyenne.toFixed(1)}/5</Text>
        )}
        {pourcent < 100 && (
          <Text style={{ color: couleurs.muted, marginTop: 8, fontSize: 13 }}>
            Complétez téléphone, postes, ville, rayon et disponibilités pour voir plus de missions.
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}