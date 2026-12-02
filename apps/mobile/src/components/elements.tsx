// Petits éléments d'interface : puce (choix), carte, étiquette de statut, libellé de section.
import { ReactNode } from 'react';
import { Pressable, Text, View, ViewStyle } from 'react-native';
import { couleurs, ombre, rayon } from '../theme';

export function Libelle({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 14, fontWeight: '600', color: couleurs.text, marginBottom: 8 }}>{children}</Text>;
}

export function GroupePuces({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>{children}</View>;
}

export function Puce({ titre, actif, onPress }: { titre: string; actif: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          borderWidth: 1,
          borderColor: actif ? couleurs.primary : couleurs.border,
          backgroundColor: actif ? couleurs.primary : couleurs.surface,
          borderRadius: 999,
          paddingHorizontal: 14,
          paddingVertical: 8,
          marginRight: 8,
          marginBottom: 8,
        },
        actif && { boxShadow: '0px 6px 14px rgba(248, 121, 20, 0.3)' },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <Text style={{ color: actif ? couleurs.primaryForeground : couleurs.text, fontSize: 14, fontWeight: '600' }}>
        {actif ? '✓ ' : ''}
        {titre}
      </Text>
    </Pressable>
  );
}

const styleCarte: ViewStyle = {
  borderWidth: 1,
  borderColor: couleurs.border,
  borderRadius: rayon.carte,
  backgroundColor: couleurs.surface,
  padding: 16,
  marginBottom: 12,
  gap: 4,
  boxShadow: ombre.carte,
};

export function Carte({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (!onPress) return <View style={styleCarte}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styleCarte, pressed && { transform: [{ scale: 0.985 }] }]}>
      {children}
    </Pressable>
  );
}

// Étiquette de statut : pastille sur fond clair de la couleur donnée (ex. couleurs.success -> vert clair)
export function Etiquette({ texte, couleur }: { texte: string; couleur: string }) {
  const fond = /^#[0-9a-fA-F]{6}$/.test(couleur) ? `${couleur}1A` : couleurs.primarySoft;
  return (
    <Text
      style={{
        alignSelf: 'flex-start',
        backgroundColor: fond,
        color: couleur,
        borderRadius: 999,
        overflow: 'hidden',
        paddingHorizontal: 10,
        paddingVertical: 3,
        fontSize: 11,
        fontWeight: '700',
      }}
    >
      {texte}
    </Text>
  );
}