// Mes candidatures (EX-05/06, maquette écran 6) : suivi + "notification" de confirmation.
// La liste se met à jour toute seule toutes les 30 secondes tant que l'onglet est affiché.
import { useCallback, useState } from 'react';
import { FlatList, Text } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { messagesErreur } from '../lib/erreurs';
import { heure, jourCourt, libellePoste, STATUT_CANDIDATURE } from '../lib/format';
import { useSession } from '../lib/session';
import { listerCandidatures } from '../services/extra.service';
import type { CandidatureExtra } from '../services/extra.service';
import { Erreurs, Info } from '../components/ui';
import { Carte, Etiquette } from '../components/elements';
import { couleurs } from '../theme';
import type { AppParams } from '../navigation/types';

const couleurStatut = (s: string) =>
  s === 'confirmee' ? couleurs.success : s === 'refusee' || s === 'annulee' ? couleurs.danger : couleurs.muted;

export default function Candidatures() {
  const { appeler } = useSession();
  const navigation = useNavigation<NativeStackNavigationProp<AppParams>>();
  const [liste, setListe] = useState<CandidatureExtra[]>([]);
  const [chargee, setChargee] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);

  const charger = useCallback(async () => {
    try {
      setListe(await listerCandidatures(appeler));
      setErreurs([]);
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setChargee(true);
    }
  }, [appeler]);

  useFocusEffect(
    useCallback(() => {
      charger();
      const minuteur = setInterval(charger, 30000);
      return () => clearInterval(minuteur);
    }, [charger]),
  );

  const confirmees = liste.filter((c) => c.statut === 'confirmee' && new Date(c.mission.startAt) > new Date());

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: couleurs.background }}
      contentContainerStyle={{ padding: 16 }}
      data={liste}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <>
          <Erreurs messages={erreurs} />
          {confirmees.map((c) => (
            <Carte key={`notif-${c.id}`}>
              <Text style={{ color: couleurs.success, fontWeight: '600' }}>
                🔔 Vous êtes confirmé·e pour {jourCourt(c.mission.startAt)} à {heure(c.mission.startAt)} ! ({c.mission.etablissement})
              </Text>
            </Carte>
          ))}
        </>
      }
      ListEmptyComponent={chargee ? <Info>Vous n&apos;avez pas encore postulé. Consultez l&apos;onglet Missions.</Info> : undefined}
      renderItem={({ item }) => (
        <Carte onPress={() => navigation.navigate('DetailMission', { id: item.mission.id })}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: couleurs.primary }}>
            {libellePoste(item.mission.poste)} · {item.mission.etablissement}
          </Text>
          <Text style={{ color: couleurs.text }}>
            {jourCourt(item.mission.startAt)} · {heure(item.mission.startAt)}–{heure(item.mission.endAt)}
          </Text>
          <Etiquette texte={STATUT_CANDIDATURE[item.statut] ?? item.statut} couleur={couleurStatut(item.statut)} />
          {item.adresse && <Text style={{ color: couleurs.text }}>📍 {item.adresse}</Text>}
        </Carte>
      )}
    />
  );
}