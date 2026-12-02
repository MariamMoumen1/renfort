// Mes disponibilités (version simple) : même logique, affichage épuré.
import { useCallback, useState } from 'react';
import { Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { messagesErreur } from '../lib/erreurs';
import { useSession } from '../lib/session';
import { lireDisponibilites, remplacerDisponibilites } from '../services/extra.service';
import type { Creneau } from '../services/extra.service';
import { Bouton, Ecran, Erreurs, Info } from '../components/ui';
import { couleurs } from '../theme';

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MARRON = '#b45309';

// "9:00", "9h00" ou "09:00" -> "09:00" ; null si invalide
function normaliser(texte: string): string | null {
  const m = texte.trim().match(/^(\d{1,2})[:h](\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  if (h > 23 || Number(m[2]) > 59) return null;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

const sansContourWeb = Platform.OS === 'web' ? ({ outlineWidth: 0 } as object) : {};
const saisie = {
  flex: 1, height: 46, borderWidth: 1, borderColor: couleurs.border, borderRadius: 12, backgroundColor: '#fbf8f4',
  paddingHorizontal: 12, fontSize: 16, fontWeight: '700' as const, color: couleurs.text, textAlign: 'center' as const,
};

export default function Dispos() {
  const { appeler } = useSession();
  const [lignes, setLignes] = useState<Creneau[]>([]);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  useFocusEffect(
    useCallback(() => {
      lireDisponibilites(appeler)
        .then((r) => setLignes(r.creneaux))
        .catch((e) => setErreurs(messagesErreur(e)));
    }, [appeler]),
  );

  const modifier = (index: number, champ: 'debut' | 'fin', valeur: string) =>
    setLignes(lignes.map((l, i) => (i === index ? { ...l, [champ]: valeur } : l)));
  const ajouter = (jour: string) => setLignes([...lignes, { jour, debut: '09:00', fin: '23:00' }]);
  const retirer = (index: number) => setLignes(lignes.filter((_, i) => i !== index));
  const basculer = (jour: string, actif: boolean) =>
    actif ? ajouter(jour) : setLignes(lignes.filter((l) => l.jour !== jour));

  async function enregistrer() {
    setErreurs([]);
    setMessage(null);
    const propres: Creneau[] = [];
    for (const l of lignes) {
      const debut = normaliser(l.debut);
      const fin = normaliser(l.fin);
      if (!debut || !fin) return setErreurs([`Heure invalide pour ${l.jour} (format HH:MM).`]);
      propres.push({ jour: l.jour, debut, fin });
    }
    setChargement(true);
    try {
      const r = await remplacerDisponibilites(appeler, propres);
      setLignes(r.creneaux);
      setMessage('Disponibilités enregistrées ✓');
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setChargement(false);
    }
  }

  return (
    <Ecran>
      {/* Titre */}
      <Text style={{ fontSize: 28, fontWeight: '800', color: couleurs.accent, letterSpacing: -0.5, lineHeight: 34 }}>Votre temps.</Text>
      <Text style={{ fontSize: 28, fontWeight: '800', color: MARRON, letterSpacing: -0.5, lineHeight: 34 }}>Vos opportunités.</Text>
      <Text style={{ color: couleurs.muted, fontSize: 14, marginTop: 8, marginBottom: 16 }}>
        Dites-nous quand vous êtes disponible. Les créneaux de nuit sont possibles (18:00 → 01:00).
      </Text>

      {/* Une carte par jour */}
      {JOURS.map((jour) => {
        const duJour = lignes.map((l, i) => ({ l, i })).filter((x) => x.l.jour === jour);
        const actif = duJour.length > 0;
        return (
          <View
            key={jour}
            style={{
              backgroundColor: couleurs.surface, borderRadius: 20, borderWidth: 1, borderColor: couleurs.border,
              padding: 14, marginBottom: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#ffeddc', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: MARRON, fontWeight: '800', fontSize: 13 }}>{jour.slice(0, 3).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: couleurs.accent, textTransform: 'capitalize' }}>{jour}</Text>
                <Text style={{ color: couleurs.muted, fontSize: 13 }}>
                  {actif ? `${duJour.length} créneau${duJour.length > 1 ? 'x' : ''}` : 'Indisponible'}
                </Text>
              </View>
              <Switch
                value={actif}
                onValueChange={(v) => basculer(jour, v)}
                trackColor={{ false: '#e8e2dc', true: couleurs.primary }}
                thumbColor="#ffffff"
              />
            </View>

            {actif && (
              <View style={{ marginTop: 12 }}>
                {duJour.map(({ l, i }) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <TextInput value={l.debut} onChangeText={(t) => modifier(i, 'debut', t)} style={[saisie, sansContourWeb]} />
                    <View style={{ width: 28, alignItems: 'center' }}>
                      <Ionicons name="arrow-forward" size={16} color={couleurs.muted} />
                    </View>
                    <TextInput value={l.fin} onChangeText={(t) => modifier(i, 'fin', t)} style={[saisie, sansContourWeb]} />
                    <Pressable onPress={() => retirer(i)} hitSlop={8} style={{ width: 36, alignItems: 'center' }}>
                      <Ionicons name="close" size={20} color={couleurs.danger} />
                    </Pressable>
                  </View>
                ))}
                <Pressable onPress={() => ajouter(jour)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name="add" size={18} color={MARRON} />
                  <Text style={{ color: MARRON, fontWeight: '700', fontSize: 14 }}>Ajouter un créneau</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}

      {message && <Info>{message}</Info>}
      <Erreurs messages={erreurs} />
      <Bouton titre="Enregistrer mes disponibilités" onPress={enregistrer} chargement={chargement} />
    </Ecran>
  );
}