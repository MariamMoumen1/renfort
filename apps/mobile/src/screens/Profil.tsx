// Mon profil (EX-02, maquette écran 2) : postes, expérience, ville, rayon de mobilité, téléphone.
// Le téléphone n'est visible par un établissement qu'après confirmation d'une mission (RGPD).
import { useCallback, useState } from 'react';
import { Image, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { API_URL } from '../lib/config';
import { useFocusEffect } from '@react-navigation/native';
import { messagesErreur } from '../lib/erreurs';
import { useSession } from '../lib/session';
import {
  lireProfil, lireReferentiels, majProfil, envoyerPhoto, retirerPhoto,
} from '../services/extra.service';
import type { ProfilExtra, Referentiels } from '../services/extra.service';
import { Bouton, Champ, Ecran, Erreurs, Info, Lien } from '../components/ui';
import { GroupePuces, Libelle, Puce } from '../components/elements';
import { couleurs } from '../theme';

const RAYONS = [5, 10, 15, 20, 30, 50];

export default function Profil() {
  const { appeler, fermerSession } = useSession();
  const [referentiels, setReferentiels] = useState<Referentiels | null>(null);
  const [profil, setProfil] = useState<ProfilExtra | null>(null);
  const [postes, setPostes] = useState<string[]>([]);
  const [experience, setExperience] = useState('0');
  const [ville, setVille] = useState('');
  const [rayon, setRayon] = useState(10);
  const [telephone, setTelephone] = useState('');
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  // --- Photo de profil ---
  const [version, setVersion] = useState(0);         // change à chaque nouvelle photo (force le rechargement)
  const [sansPhoto, setSansPhoto] = useState(false);  // vrai si pas de photo -> on affiche les initiales
  const [photoOcc, setPhotoOcc] = useState(false);

  async function choisirPhoto() {
    setErreurs([]);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
      if (r.canceled || !r.assets?.[0]) return;
      setPhotoOcc(true);
      await envoyerPhoto(appeler, r.assets[0].uri, r.assets[0].mimeType);
      setSansPhoto(false);
      setVersion(Date.now());
      setMessage('Photo enregistrée ✓');
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setPhotoOcc(false);
    }
  }

  async function supprimerPhoto() {
    setErreurs([]);
    try {
      await retirerPhoto(appeler);
      setSansPhoto(true);
      setMessage('Photo retirée');
    } catch (e) {
      setErreurs(messagesErreur(e));
    }
  }

  function appliquer(p: ProfilExtra) {
    setProfil(p);
    setPostes(p.postes);
    setExperience(String(p.experience));
    setVille(p.ville ?? '');
    setRayon(p.rayonKm);
    setTelephone(p.telephone ?? '');
  }

  useFocusEffect(
    useCallback(() => {
      Promise.all([lireReferentiels(appeler), lireProfil(appeler)])
        .then(([r, p]) => {
          setReferentiels(r);
          appliquer(p);
        })
        .catch((e) => setErreurs(messagesErreur(e)));
    }, [appeler]),
  );

  const basculerPoste = (code: string) =>
    setPostes(postes.includes(code) ? postes.filter((p) => p !== code) : [...postes, code]);

  async function enregistrer() {
    setErreurs([]);
    setMessage(null);
    const exp = Number(experience);
    if (!Number.isInteger(exp) || exp < 0 || exp > 50) return setErreurs(["Les années d'expérience doivent être un nombre entre 0 et 50."]);
    if (postes.length === 0) return setErreurs(['Choisissez au moins un poste.']);
    if (!ville) return setErreurs(['Choisissez votre ville.']);

    setChargement(true);
    try {
      appliquer(await majProfil(appeler, { postes, experience: exp, ville, rayonKm: rayon, telephone: telephone.trim() }));
      setMessage('Profil enregistré ✓');
    } catch (e) {
      setErreurs(messagesErreur(e));
    } finally {
      setChargement(false);
    }
  }

  const rayons = Array.from(new Set([...RAYONS, rayon])).sort((a, b) => a - b);

  return (
    <Ecran>
      {profil && (
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <View
            style={{
              width: 108, height: 108, borderRadius: 54, overflow: 'hidden', borderWidth: 3, borderColor: couleurs.primary,
              backgroundColor: couleurs.primarySoft, alignItems: 'center', justifyContent: 'center',
            }}
          >
            {/* Initiales dessous ; la photo, si elle existe, se pose par-dessus */}
            <Text style={{ fontSize: 36, fontWeight: '800', color: '#b45309' }}>
              {((profil.prenom[0] ?? '') + (profil.nom[0] ?? '')).toUpperCase()}
            </Text>
            {!sansPhoto && (
              <Image
                key={version}
                source={{ uri: `${API_URL}/extras/photo/${profil.id}?v=${version}` }}
                onError={() => setSansPhoto(true)}
                style={{ position: 'absolute', top: 0, left: 0, width: 108, height: 108 }}
                resizeMode="cover"
              />
            )}
          </View>
          <View style={{ width: '100%', marginTop: 12 }}>
            <Bouton titre="Changer ma photo" secondaire onPress={choisirPhoto} chargement={photoOcc} />
            {!sansPhoto && <Lien titre="Retirer la photo" onPress={supprimerPhoto} />}
          </View>
        </View>
      )}

      {profil && (
        <>
          <Text style={{ fontSize: 22, fontWeight: '700', color: couleurs.primary }}>
            {profil.prenom} {profil.nom}
          </Text>
          <Text style={{ color: couleurs.muted, marginBottom: 4 }}>{profil.email}</Text>
          <Text style={{ color: couleurs.muted, marginBottom: 16 }}>
            Note moyenne : {profil.noteMoyenne !== null ? `${profil.noteMoyenne} / 5` : 'pas encore de note'}
          </Text>
        </>
      )}

      {profil && !profil.profilComplet && <Info>Complétez vos postes et votre ville pour recevoir des missions.</Info>}

      <Libelle>Postes maîtrisés</Libelle>
      <GroupePuces>
        {referentiels?.postes.map((p) => (
          <Puce key={p.code} titre={p.libelle} actif={postes.includes(p.code)} onPress={() => basculerPoste(p.code)} />
        ))}
      </GroupePuces>

      <Champ label="Années d'expérience" value={experience} onChangeText={setExperience} keyboardType="number-pad" maxLength={2} />

      <Libelle>Ville</Libelle>
      <GroupePuces>
        {referentiels?.villes.map((v) => (
          <Puce key={v} titre={v} actif={ville === v} onPress={() => setVille(v)} />
        ))}
      </GroupePuces>

      <Libelle>Rayon de mobilité : {rayon} km</Libelle>
      <GroupePuces>
        {rayons.map((r) => (
          <Puce key={r} titre={`${r} km`} actif={rayon === r} onPress={() => setRayon(r)} />
        ))}
      </GroupePuces>

      <Champ
        label="Téléphone (facultatif)"
        aide="Visible par l'établissement seulement après confirmation d'une mission."
        value={telephone}
        onChangeText={setTelephone}
        keyboardType="phone-pad"
      />

      {message && <Info>{message}</Info>}
      <Erreurs messages={erreurs} />
      <Bouton titre="Enregistrer" onPress={enregistrer} chargement={chargement} />
      <Bouton titre="Se déconnecter" secondaire onPress={fermerSession} />
    </Ecran>
  );
}