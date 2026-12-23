import { CIE11_CHAPTERS, POSTCOORDINATION_OPTIONS } from '../data/cie11Chapters';
import { CIE11_LOCAL_ENTITIES } from '../data/cie11Catalog';
import { cacheWhoEntity, loadCachedWhoEntities } from '../storage/localStore';
import {
  ClusterSelection,
  ICD11Chapter,
  ICD11Entity,
  PostcoordinationOption,
  SearchMatchInfo,
  WHOApiCredentials,
} from '../types/icd11';
import {
  fetchWhoEntityDetails,
  isWhoApiConfigured,
  searchWhoIcd11Mms,
} from './whoIcd11Api';

export function normalizeSpanishText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getAllChapters(): ICD11Chapter[] {
  return CIE11_CHAPTERS;
}

export function getChapterByNumber(chapterNumber: string): ICD11Chapter | undefined {
  return CIE11_CHAPTERS.find((ch) => ch.number === chapterNumber);
}

export function getLocalEntitiesByChapter(chapterNumber: string): ICD11Entity[] {
  return CIE11_LOCAL_ENTITIES.filter((entity) => entity.chapterNumber === chapterNumber);
}

export function getChildEntities(parentCode: string): ICD11Entity[] {
  return CIE11_LOCAL_ENTITIES.filter((entity) => entity.parentCode === parentCode);
}

export async function getEntityByCode(
  code: string,
  config?: WHOApiCredentials
): Promise<ICD11Entity | undefined> {
  const normalizedCode = code.trim().toUpperCase();
  const local = CIE11_LOCAL_ENTITIES.find(
    (item) => item.code.toUpperCase() === normalizedCode
  );
  if (local) return local;

  const cached = await loadCachedWhoEntities();
  if (cached[normalizedCode]) {
    return cached[normalizedCode];
  }

  if (config && isWhoApiConfigured(config)) {
    const apiMatches = await searchWhoIcd11Mms(normalizedCode, config);
    // Nunca sustituir por otro resultado: abriría un diagnóstico distinto al solicitado.
    const exact = apiMatches.find((m) => m.code.toUpperCase() === normalizedCode);
    if (exact) {
      const full = (await fetchWhoEntityDetails(exact.id, config)) ?? exact;
      await cacheWhoEntity(full);
      return full;
    }
  }

  return undefined;
}

export function searchLocalCatalog(
  query: string,
  chapterFilter?: string | null
): SearchMatchInfo[] {
  const pool = chapterFilter
    ? CIE11_LOCAL_ENTITIES.filter((e) => e.chapterNumber === chapterFilter)
    : CIE11_LOCAL_ENTITIES;

  const clean = normalizeSpanishText(query);
  if (!clean) {
    return pool.map((entity) => ({
      entity,
      score: entity.level === 'block' ? 60 : 50,
      matchedField: 'title',
    }));
  }

  const tokens = clean.split(/\s+/).filter(Boolean);
  const results: SearchMatchInfo[] = [];

  for (const entity of pool) {
    const normCode = normalizeSpanishText(entity.code);
    const normTitle = normalizeSpanishText(entity.title);
    const normDef = normalizeSpanishText(entity.definition);
    const normSynonyms = entity.synonyms.map(normalizeSpanishText);
    const normInclusions = entity.inclusions.map(normalizeSpanishText);

    const searchableBlob = [
      normCode,
      normTitle,
      normDef,
      ...normSynonyms,
      ...normInclusions,
    ].join(' ');

    const allTokensMatch = tokens.every((tok) => searchableBlob.includes(tok));
    if (!allTokensMatch) continue;

    let score = 10;
    let matchedField: SearchMatchInfo['matchedField'] = 'definition';

    if (normCode === clean) {
      score = 120;
      matchedField = 'code';
    } else if (normCode.startsWith(clean)) {
      score = 105;
      matchedField = 'code';
    } else if (normTitle.startsWith(clean)) {
      score = 95;
      matchedField = 'title';
    } else if (normTitle.includes(clean)) {
      score = 85;
      matchedField = 'title';
    } else if (normSynonyms.some((s) => s.includes(clean))) {
      score = 75;
      matchedField = 'synonym';
    } else if (normInclusions.some((inc) => inc.includes(clean))) {
      score = 65;
      matchedField = 'inclusion';
    }

    results.push({ entity, score, matchedField });
  }

  return results.sort((a, b) => b.score - a.score || a.entity.code.localeCompare(b.entity.code));
}

/**
 * Búsqueda híbrida CIE-11: combina instantáneamente los resultados del catálogo offline en español
 * con la consulta remota a la API oficial de la OMS cuando está configurada.
 */
export async function searchHybridCatalog(
  query: string,
  config: WHOApiCredentials,
  chapterFilter?: string | null
): Promise<{
  results: SearchMatchInfo[];
  usedWhoApi: boolean;
  apiWarning?: string;
}> {
  const localMatches = config.mode === 'who-api' ? [] : searchLocalCatalog(query, chapterFilter);

  if (!query.trim() || !isWhoApiConfigured(config)) {
    return {
      results: localMatches,
      usedWhoApi: false,
    };
  }

  try {
    const remoteEntities = await searchWhoIcd11Mms(query, config);
    const filteredRemote = chapterFilter
      ? remoteEntities.filter((e) => e.chapterNumber === chapterFilter)
      : remoteEntities;

    const seenCodes = new Set(localMatches.map((item) => item.entity.code.toUpperCase()));
    const merged = [...localMatches];

    for (const remote of filteredRemote) {
      await cacheWhoEntity(remote);
      const upper = remote.code.toUpperCase();
      if (!seenCodes.has(upper)) {
        seenCodes.add(upper);
        merged.push({
          entity: remote,
          score: 72,
          matchedField: 'title',
        });
      }
    }

    return {
      results: merged.sort((a, b) => b.score - a.score),
      usedWhoApi: true,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error de red consultando API OMS';
    return {
      results: localMatches.length > 0 ? localMatches : searchLocalCatalog(query, chapterFilter),
      usedWhoApi: false,
      apiWarning: `Mostrando catálogo offline (${message})`,
    };
  }
}

export function getPostcoordinationOptionsForEntity(
  entity: ICD11Entity
): Record<string, PostcoordinationOption[]> {
  const allowedAxes = entity.postcoordinationAxes ?? [];
  const grouped: Record<string, PostcoordinationOption[]> = {};
  for (const axis of allowedAxes) {
    grouped[axis] = POSTCOORDINATION_OPTIONS.filter((opt) => opt.axis === axis);
  }
  return grouped;
}

/**
 * Construye la expresión oficial de clúster CIE-11 siguiendo la sintaxis OMS:
 * - '&' concatena códigos de extensión al código de tallo
 * - '/' concatena múltiples códigos de tallo (ej. etiología/manifestación o lesión/causa externa)
 */
export function formatClusterCode(cluster: ClusterSelection): string {
  const extPart = cluster.extensions.map((ext) => `&${ext.code}`).join('');
  const linkedStems = cluster.linkedStemCodes.map((st) => `/${st.code}`).join('');
  return `${cluster.stemCode}${extPart}${linkedStems}`;
}
