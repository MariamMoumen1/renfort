// Stockage de la session : coffre sécurisé du téléphone (SecureStore) ;
// dans le navigateur (démo web), localStorage car SecureStore n'y existe pas.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

type StockageWeb = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
const web = (): StockageWeb | null => (globalThis as { localStorage?: StockageWeb }).localStorage ?? null;

export async function lire(cle: string): Promise<string | null> {
  if (Platform.OS === 'web') return web()?.getItem(cle) ?? null;
  return SecureStore.getItemAsync(cle);
}

export async function ecrire(cle: string, valeur: string): Promise<void> {
  if (Platform.OS === 'web') return web()?.setItem(cle, valeur);
  await SecureStore.setItemAsync(cle, valeur);
}

export async function effacer(cle: string): Promise<void> {
  if (Platform.OS === 'web') return web()?.removeItem(cle);
  await SecureStore.deleteItemAsync(cle);
}