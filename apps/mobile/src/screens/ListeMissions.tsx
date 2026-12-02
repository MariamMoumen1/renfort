// Missions pour moi (EX-04, maquette écran 4) : missions compatibles (RM-02, calculées par l'API).
// Pagination par curseur : le bouton "Charger plus" demande la page suivante.
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { messagesErreur } from '../lib/erreurs';
import { creneau, libellePoste, STATUT_CANDIDATURE, tauxFr } from '../lib/format';
import { useSession } from '../lib/session';
import { listerMissions } from '../services/extra.service';
import type { MissionListe } from '../services/extra.service';
import { Bouton, Erreurs, Info } from '../components/ui';
import { Carte, Etiquette } from '../components/elements';
import { couleurs } from '../theme';
import type { AppParams } from '../navigation/types';

export default function ListeMissions() {
  const { appeler } = useSession();
  const navigation = useNavigation<NativeStackNavigationProp<AppParams>>();
  const [missions, setMissions] = useState<MissionListe[]>([]);
  const [suivant, setSuivant] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreurs, setErreurs] = useState<string[]>([]);

  const charger = useCallback(
    async (cursor?: string) => {
      setErreurs([]);
      setChargement(true);
      try {
        const page = await listerMissions(appeler, cursor);
        setMissions((avant) => (cursor ? [...avant, ...page.data] : page.data));
        setSuivant(page.nextCursor);
      } catch (e) {
        setErreurs(messagesErreur(e));
      } finally {
        setChargement(false);
      }
    },
    [appeler],
  );

  // Rechargé à chaque fois qu'on revient sur l'onglet (profil ou disponibilités modifiés)
  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger]),
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: couleurs.background }}
      contentContainerStyle={{ padding: 16 }}
      data={missions}
      keyExtractor={(m) => m.id}
      refreshing={chargement}
      onRefresh={() => charger()}
      ListHeaderComponent={<Erreurs messages={erreurs} />}
      ListEmptyComponent={
        chargement ? undefined : (
          <Info>Aucune mission compatible pour le moment. Vérifiez vos postes, votre ville, votre rayon et vos disponibilités.</Info>
        )
      }
      renderItem={({ item }) => (
        <Carte onPress={() => navigation.navigate('DetailMission', { id: item.id })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: couleurs.primary }}>{libellePoste(item.poste)}</Text>
            {item.urgente && <Etiquette texte="URGENT" couleur={couleurs.danger} />}
          </View>
          <Text style={{ color: couleurs.text }}>
            {item.etablissement} · {item.ville ?? '—'}
            {item.distanceKm !== null ? ` · ${item.distanceKm} km` : ''}
          </Text>
          <Text style={{ color: couleurs.text }}>
            {creneau(item.startAt, item.endAt)} · {tauxFr(item.tauxHoraire)}
          </Text>
          <Text style={{ color: couleurs.muted }}>{item.nbPostes} poste(s)</Text>
          {item.candidature && (
            <Etiquette texte={`Candidature : ${STATUT_CANDIDATURE[item.candidature] ?? item.candidature}`} couleur={couleurs.success} />
          )}
        </Carte>
      )}
      ListFooterComponent={suivant ? <Bouton titre="Charger plus…" secondaire onPress={() => charger(suivant)} chargement={chargement} /> : undefined}
    />
  );
}