import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecentConsultation } from '../types/icd11';

const KEYS = {
  BOOKMARKS: '@cie11/bookmarks_v1',
  RECENT: '@cie11/recent_v1',
};

export async function loadBookmarkCodes(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.BOOKMARKS);
    return raw ? (JSON.parse(raw) as string[]) : ['5A11', '6A70.1', 'BA00', 'MG30'];
  } catch {
    return ['5A11', '6A70.1', 'BA00', 'MG30'];
  }
}

export async function saveBookmarkCodes(codes: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(codes));
  } catch {
    // Ignorar fallos de cuota de almacenamiento
  }
}

export async function loadRecentConsultations(): Promise<RecentConsultation[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.RECENT);
    return raw ? (JSON.parse(raw) as RecentConsultation[]) : [];
  } catch {
    return [];
  }
}

export async function recordRecentConsultation(entry: Omit<RecentConsultation, 'timestamp'>): Promise<RecentConsultation[]> {
  const existing = await loadRecentConsultations();
  const next: RecentConsultation[] = [
    { ...entry, timestamp: new Date().toISOString() },
    ...existing.filter((item) => item.code !== entry.code),
  ].slice(0, 20);

  try {
    await AsyncStorage.setItem(KEYS.RECENT, JSON.stringify(next));
  } catch {
    // Ignorar errores de escritura en dispositivos sin espacio
  }
  return next;
}

export async function clearRecentConsultations(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.RECENT);
}

/** Borra lo que guardaban versiones previas: la clave de la API de la OMS, sin cifrar, y su caché. */
export async function removeLegacyApiData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove(['@cie11/who_api_config_v1', '@cie11/cached_entities_v1']);
  } catch {
    // Se reintenta en el próximo inicio
  }
}
