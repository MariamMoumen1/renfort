// Écran provisoire des onglets pas encore construits.
import { Text, View } from 'react-native';
import { couleurs } from '../theme';

export default function Bientot({ story, texte }: { story: string; texte: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: couleurs.background }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: couleurs.accent }}>{story}</Text>
      <Text style={{ marginTop: 6, textAlign: 'center', color: couleurs.muted }}>{texte}</Text>
    </View>
  );
}