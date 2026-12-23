import AsyncStorage from '@react-native-async-storage/async-storage';
import { ICD11Entity, RecentConsultation, WHOApiCredentials } from '../types/icd11';

const KEYS = {
  BOOKMARKS: '@cie11/bookmarks_v1',
  RECENT: '@cie11/recent_v1',
  API_CONFIG: '@cie11/who_api_config_v1',
  CACHED_API_ENTITIES: '@cie11/cached_entities_v1',
};

export const DEFAULT_WHO_CONFIG: WHOApiCredentials = {
  proxyBaseUrl: '',
  clientId: '',
  clientSecret: '',
  releaseId: '2025-01',
  language: 'es',
  mode: 'hybrid',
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

export async function loadWhoApiConfig(): Promise<WHOApiCredentials> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.API_CONFIG);
    if (!raw) return DEFAULT_WHO_CONFIG;
    return { ...DEFAULT_WHO_CONFIG, ...(JSON.parse(raw) as Partial<WHOApiCredentials>) };
  } catch {
    return DEFAULT_WHO_CONFIG;
  }
}

export async function saveWhoApiConfig(config: WHOApiCredentials): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.API_CONFIG, JSON.stringify(config));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export async function loadCachedWhoEntities(): Promise<Record<string, ICD11Entity>> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.CACHED_API_ENTITIES);
    return raw ? (JSON.parse(raw) as Record<string, ICD11Entity>) : {};
  } catch {
    return {};
  }
}

export async function cacheWhoEntity(entity: ICD11Entity): Promise<void> {
  try {
    const current = await loadCachedWhoEntities();
    current[entity.code] = entity;
    await AsyncStorage.setItem(KEYS.CACHED_API_ENTITIES, JSON.stringify(current));
  } catch {
    // Ignorar fallos de caché
  }
}
