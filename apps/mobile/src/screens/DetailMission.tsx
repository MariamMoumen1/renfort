// Détail d'une mission + bouton Postuler (EX-05, maquette écran 5).
// L'adresse exacte n'est donnée par l'API qu'après confirmation (RGPD). Le bouton n'apparaît que si la mission
// est compatible (RM-02) et ouverte (RM-04) : l'API refait ces contrôles à la candidature.
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { messagesErreur } from '../lib/erreurs';
import { creneau, libellePoste, STATUT_CANDIDATURE, tauxFr } from '../lib/format';
import { useSession } from '../lib/session';
import { lireMission, postuler } from '../services/extra.service';
import type { MissionDetail } from '../services/extra.service';
import { Bouton, Ecran, Erreurs, Info } from '../components/ui';
import { Etiquette } from '../components/elements';
import { couleurs } from '../theme';
import type { AppParams } from '../navigation/types';

export default function DetailMissionEcran({ route }: NativeStackScreenProps<AppParams, 'DetailMission'>) {
  const { id } = route.params;
  const { appeler } = useSession();
  const [mission, setMission] = useState<MissionDetail | null>(null);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(
    () =>
      lireMission(appeler, id)
        .then(setMission)
        .catch((e) => setErreurs(messagesErreur(e))),
    [appeler, id],
  );

  useEffect(() => {
    charger();
  }, [charger]);

  async function candidater() {
    setErreurs([]);
    setEnvoi(true);
    try {
      await postuler(appeler, id);
      setMessage("Candidature envoyée. L'établissement va l'étudier.");
      await charger();
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Ecran>
      <Erreurs messages={erreurs} />
      {mission && (
        <>
          <View style={{ borderWidth: 1, borderColor: couleurs.border, borderStyle: 'dashed', borderRadius: 14, padding: 16, marginBottom: 16, backgroundColor: couleurs.surface }}>
            <Text style={{ color: couleurs.muted }}>
              {mission.adresse ?? `Adresse exacte visible après confirmation (${mission.ville ?? 'ville inconnue'})`}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: couleurs.primary }}>
              {libellePoste(mission.poste)} · {mission.etablissement}
            </Text>
          </View>
          {mission.urgente && <Etiquette texte="URGENT" couleur={couleurs.danger} />}

          <Text style={{ marginTop: 10, color: couleurs.text }}>{creneau(mission.startAt, mission.endAt)}</Text>
          <Text style={{ color: couleurs.text }}>
            {tauxFr(mission.tauxHoraire)} brut · {mission.nbPostes} poste(s)
            {mission.distanceKm !== null ? ` · ${mission.distanceKm} km` : ''}
          </Text>
          {mission.description ? <Text style={{ marginTop: 10, color: couleurs.text }}>{mission.description}</Text> : null}

          <View style={{ marginTop: 20 }}>
            {mission.candidature && (
              <Info>Votre candidature : {STATUT_CANDIDATURE[mission.candidature.statut] ?? mission.candidature.statut}</Info>
            )}
            {message && <Info>{message}</Info>}
            {mission.raison && <Info>{mission.raison}</Info>}
            {mission.peutPostuler && <Bouton titre="Postuler" onPress={candidater} chargement={envoi} />}
          </View>
        </>
      )}
    </Ecran>
  );
}