// COMPOSANTS réutilisables (écran, champ, bouton, erreurs, lien). Les couleurs viennent de src/theme.ts.
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  TextInputProps, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { couleurs, degrade, ombre, rayon } from '../theme';

// Entrée douce du contenu d'un écran (fondu + léger glissement vers le haut)
function Apparition({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v]);
  return (
    <Animated.View
      style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}
    >
      {children}
    </Animated.View>
  );
}

export function Ecran({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1, backgroundColor: couleurs.background }}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Apparition>{children}</Apparition>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Grand titre bleu avec une petite barre dessous (comme sur le web)
export function Titre({ children }: { children: ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: couleurs.primary, letterSpacing: -0.5 }}>{children}</Text>
      <View style={{ width: 52, height: 5, borderRadius: 99, backgroundColor: couleurs.primary, marginTop: 8 }} />
    </View>
  );
}

const sansContourWeb = Platform.OS === 'web' ? ({ outlineWidth: 0 } as object) : {};

export function Champ({
  label, aide, onFocus, onBlur, ...props
}: { label: string; aide?: string } & TextInputProps) {
  const [focus, setFocus] = useState(false);
  // Pour un mot de passe (secureTextEntry), on ajoute un oeil qui affiche/masque le texte
  const [visible, setVisible] = useState(false);
  const estMotDePasse = !!props.secureTextEntry;
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View>
        <TextInput
          {...props}
          secureTextEntry={estMotDePasse && !visible}
          onFocus={(e) => {
            setFocus(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            onBlur?.(e);
          }}
          style={[s.champ, sansContourWeb, focus && s.champFocus, estMotDePasse && { paddingRight: 48 }, props.style]}
          placeholderTextColor={couleurs.muted}
        />
        {estMotDePasse && (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            hitSlop={10}
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            style={{ position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' }}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={couleurs.muted} />
          </Pressable>
        )}
      </View>
      {aide ? <Text style={s.aide}>{aide}</Text> : null}
    </View>
  );
}

export function Bouton({
  titre, onPress, chargement, secondaire, disabled,
}: { titre: string; onPress: () => void; chargement?: boolean; secondaire?: boolean; disabled?: boolean }) {
  const inactif = !!(chargement || disabled);
  const contenu = chargement ? (
    <ActivityIndicator color={secondaire ? couleurs.primary : couleurs.primaryForeground} />
  ) : (
    <Text style={[s.boutonTexte, secondaire && { color: couleurs.primaryDark }]}>{titre}</Text>
  );
  return (
    <Pressable
      onPress={onPress}
      disabled={inactif}
      style={({ pressed }) => [
        s.boutonBase,
        !secondaire && s.boutonOmbre,
        pressed && { transform: [{ scale: 0.98 }] },
        inactif && { opacity: 0.5 },
      ]}
    >
      {secondaire ? (
        <View style={[s.boutonInterne, s.boutonSecondaire]}>{contenu}</View>
      ) : (
        <LinearGradient colors={degrade} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.boutonInterne}>
          {contenu}
        </LinearGradient>
      )}
    </Pressable>
  );
}

export function Erreurs({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <View style={s.erreurs}>
      {messages.map((m) => (
        <Text key={m} style={{ color: couleurs.danger, fontSize: 14 }}>
          {m}
        </Text>
      ))}
    </View>
  );
}

export function Info({ children }: { children: ReactNode }) {
  return (
    <View style={s.info}>
      <Text style={{ color: '#3b5b9a', fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Lien({ titre, onPress }: { titre: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ paddingVertical: 10, alignItems: 'center' }}>
      <Text style={{ color: couleurs.primary, fontWeight: '600' }}>{titre}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '500', color: couleurs.text },
  champ: {
    marginTop: 4, borderWidth: 1, borderColor: couleurs.border, borderRadius: rayon.champ,
    backgroundColor: couleurs.surface, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: couleurs.text,
  },
  champFocus: { borderColor: couleurs.primary, boxShadow: ombre.halo },
  aide: { marginTop: 4, fontSize: 12, color: couleurs.muted },
  boutonBase: { borderRadius: rayon.champ, marginTop: 4 },
  boutonOmbre: { boxShadow: ombre.bouton },
  boutonInterne: { borderRadius: rayon.champ, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  boutonSecondaire: { backgroundColor: couleurs.surface, borderWidth: 1, borderColor: couleurs.border },
  boutonTexte: { color: couleurs.primaryForeground, fontWeight: '700', fontSize: 16 },
  erreurs: { borderWidth: 1, borderColor: '#f7c1c3', backgroundColor: couleurs.dangerSoft, borderRadius: rayon.champ, padding: 12, marginBottom: 14, gap: 4 },
  info: { borderWidth: 1, borderColor: '#d6e4ff', backgroundColor: '#eef4ff', borderRadius: rayon.champ, padding: 12, marginBottom: 14 },
});