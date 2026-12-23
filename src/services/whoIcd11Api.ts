import { ICD11Entity, WHOApiCredentials } from '../types/icd11';

const WHO_TOKEN_ENDPOINT = 'https://icdaccessmanagement.who.int/connect/token';
const WHO_API_BASE = 'https://id.who.int';

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: CachedToken | null = null;

/**
 * Elimina etiquetas HTML devueltas por el buscador de la OMS (ej. <em class='found'>...</em>)
 */
export function stripWhoHtmlTags(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Infiere el capítulo CIE-11 a partir del prefijo del código MMS.
 */
export function inferChapterFromCode(code: string): string {
  const clean = code.trim().toUpperCase();
  if (!clean) return '01';
  if (clean.startsWith('V')) return 'V';
  if (clean.startsWith('X')) return 'X';
  const first = clean[0];
  const map: Record<string, string> = {
    '1': '01',
    '2': '02',
    '3': '03',
    '4': '04',
    '5': '05',
    '6': '06',
    '7': '07',
    '8': '08',
    '9': '09',
    A: '10',
    B: '11',
    C: '12',
    D: '13',
    E: '14',
    F: '15',
    G: '16',
    H: '17',
    J: '18',
    K: '19',
    L: '20',
    M: '21',
    N: '22',
    P: '23',
    Q: '24',
    R: '25',
    S: '26',
  };
  return map[first] ?? '01';
}

/**
 * Obtiene un token OAuth2 Client Credentials oficial desde icdaccessmanagement.who.int.
 * Nota: En navegadores web sin proxy backend, CORS puede requerir usar `proxyBaseUrl`.
 * En Android / iOS nativo con React Native, la petición directa HTTPS funciona nativamente.
 */
async function getWhoAccessToken(config: WHOApiCredentials): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 30_000) {
    return cachedToken.accessToken;
  }

  const body = new URLSearchParams({
    client_id: config.clientId.trim(),
    client_secret: config.clientSecret.trim(),
    scope: 'icdapi_access',
    grant_type: 'client_credentials',
  }).toString();

  const response = await fetch(WHO_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`Error de autenticación OMS ICD-11 (${response.status})`);
  }

  const data = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return cachedToken.accessToken;
}

export function isWhoApiConfigured(config: WHOApiCredentials): boolean {
  if (config.mode === 'offline') return false;
  const hasProxy = Boolean(config.proxyBaseUrl.trim());
  const hasDirectCreds = Boolean(config.clientId.trim() && config.clientSecret.trim());
  return hasProxy || hasDirectCreds;
}

async function fetchWhoJson<T>(path: string, config: WHOApiCredentials): Promise<T> {
  const proxy = config.proxyBaseUrl.trim().replace(/\/$/, '');
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': config.language || 'es',
    'API-Version': 'v2',
  };

  if (proxy) {
    const res = await fetch(`${proxy}${path}`, { headers });
    if (!res.ok) {
      throw new Error(`Proxy OMS respondió ${res.status}`);
    }
    return (await res.json()) as T;
  }

  const token = await getWhoAccessToken(config);
  headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${WHO_API_BASE}${path}`, { headers });
  if (!res.ok) {
    throw new Error(`OMS ICD-11 API respondió ${res.status}`);
  }
  return (await res.json()) as T;
}

interface WhoSearchResponse {
  destinationEntities?: Array<{
    id: string;
    theCode?: string;
    title?: string;
    chapter?: string;
    matchingPVs?: Array<{ label?: string }>;
  }>;
}

interface WhoMmsEntityResponse {
  '@id': string;
  code?: string;
  classKind?: 'chapter' | 'block' | 'category';
  title?: { '@value'?: string };
  definition?: { '@value'?: string };
  codingNote?: { '@value'?: string };
  inclusion?: Array<{ label?: { '@value'?: string } }>;
  exclusion?: Array<{
    label?: { '@value'?: string };
    foundationReference?: string;
  }>;
  indexTerm?: Array<{ label?: { '@value'?: string } }>;
  source?: string;
}

/**
 * Busca diagnósticos y categorías en todo el manual CIE-11 oficial de la OMS (MMS).
 */
export async function searchWhoIcd11Mms(
  query: string,
  config: WHOApiCredentials
): Promise<ICD11Entity[]> {
  if (!isWhoApiConfigured(config) || !query.trim()) {
    return [];
  }

  const release = encodeURIComponent(config.releaseId || '2024-01');
  const encodedQuery = encodeURIComponent(query.trim());
  const path = `/icd/release/11/${release}/mms/search?q=${encodedQuery}&useFlexisearch=true&flatResults=true`;

  const payload = await fetchWhoJson<WhoSearchResponse>(path, config);
  const entities = payload.destinationEntities ?? [];

  return entities
    .filter((item) => Boolean(item.theCode || item.title))
    .slice(0, 30)
    .map((item) => {
      const code = item.theCode || 'S/C';
      const chapterNumber = item.chapter
        ? item.chapter.padStart(2, '0')
        : inferChapterFromCode(code);
      const matchedTerms = (item.matchingPVs ?? [])
        .map((pv) => stripWhoHtmlTags(pv.label))
        .filter(Boolean);

      return {
        id: item.id,
        code,
        chapterNumber,
        level: code.includes('.') ? 'subcategory' : code.startsWith('X') ? 'extension' : 'category',
        title: stripWhoHtmlTags(item.title) || code,
        definition:
          matchedTerms.length > 0
            ? `Coincidencia en índice OMS CIE-11: ${matchedTerms.slice(0, 3).join(' · ')}. Abra la ficha para cargar la definición completa.`
            : 'Entidad oficial recuperada en vivo desde la API ICD-11 MMS de la Organización Mundial de la Salud.',
        inclusions: matchedTerms,
        exclusions: [],
        synonyms: matchedTerms,
        postcoordinationAxes: ['severity', 'diagnosisTiming'],
        foundationUri: item.id,
        source: 'who-api',
      };
    });
}

/**
 * Obtiene el detalle clínico completo de una entidad MMS de la OMS a partir de su URI o ID.
 */
export async function fetchWhoEntityDetails(
  entityUriOrId: string,
  config: WHOApiCredentials
): Promise<ICD11Entity | null> {
  if (!isWhoApiConfigured(config)) return null;

  let path = entityUriOrId;
  if (entityUriOrId.startsWith('http://id.who.int') || entityUriOrId.startsWith('https://id.who.int')) {
    path = new URL(entityUriOrId.replace('http://', 'https://')).pathname;
  } else if (/^\d+$/.test(entityUriOrId)) {
    const release = encodeURIComponent(config.releaseId || '2024-01');
    path = `/icd/release/11/${release}/mms/${entityUriOrId}`;
  }

  const detail = await fetchWhoJson<WhoMmsEntityResponse>(path, config);
  const code = detail.code || 'Bloque MMS';
  return {
    id: detail['@id'],
    code,
    chapterNumber: inferChapterFromCode(code),
    level:
      detail.classKind === 'block'
        ? 'block'
        : code.startsWith('X')
          ? 'extension'
          : code.includes('.')
            ? 'subcategory'
            : 'category',
    title: detail.title?.['@value'] || code,
    definition:
      detail.definition?.['@value'] ||
      'Categoría oficial de la Clasificación Internacional de Enfermedades (CIE-11 MMS) sin descripción textual adicional en este nodo.',
    inclusions: (detail.inclusion ?? [])
      .map((inc) => inc.label?.['@value'] || '')
      .filter(Boolean),
    exclusions: (detail.exclusion ?? [])
      .map((exc) => ({
        label: exc.label?.['@value'] || 'Exclusión CIE-11',
        targetCode: 'Ver referencia OMS',
      })),
    synonyms: (detail.indexTerm ?? [])
      .map((term) => term.label?.['@value'] || '')
      .filter(Boolean)
      .slice(0, 12),
    codingNote: detail.codingNote?.['@value'],
    postcoordinationAxes: ['severity', 'laterality', 'temporality', 'diagnosisTiming'],
    foundationUri: detail.source || detail['@id'],
    source: 'who-api',
  };
}
