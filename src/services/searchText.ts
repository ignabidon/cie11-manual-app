export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const STOP_WORDS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'o', 'u', 'en', 'a', 'al', 'por', 'con']);

/** Siglas y nombres de uso clínico. Son ayuda de búsqueda de la app, no contenido de la OMS. */
const ALTERNATIVES: Record<string, string> = {
  acv: 'accidente cerebrovascular',
  ansiedad: 'trastorno ansiedad',
  depresion: 'trastorno depresivo',
  erc: 'enfermedad renal cronica',
  erge: 'reflujo gastroesofagico',
  gripe: 'influenza',
  hta: 'hipertension esencial',
  iam: 'infarto agudo miocardio',
  ictus: 'accidente cerebrovascular',
  itu: 'infeccion urinaria',
  'presion alta': 'hipertension esencial',
  tag: 'ansiedad generalizada',
  tdah: 'deficit atencion hiperactividad',
  tea: 'espectro autista',
  tept: 'estres postraumatico',
  toc: 'obsesivo compulsivo',
};

/** Búsquedas a realizar, en orden de prioridad: primero la equivalente, después la escrita. */
export function getQueries(query: string): string[] {
  const normalized = normalizeText(query);
  const alternative = ALTERNATIVES[normalized];
  return alternative ? [alternative, normalized] : [normalized];
}

/** Palabras que un resultado debe contener, cada una como comienzo de palabra. */
export function getSearchWords(normalizedQuery: string): string[] {
  const words = [...new Set(normalizedQuery.split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
  const relevant = words.filter((word) => !STOP_WORDS.has(word));
  return relevant.length > 0 ? relevant : words;
}

export function looksLikeCode(query: string): boolean {
  return /^(?=.*\d)[0-9A-Z]{2,7}(\.[0-9A-Z]{0,2})?$/i.test(query.trim());
}

interface Rankable {
  code: string | null;
  title: string;
  chapter: string;
  terms: string[];
}

/** Mayor es mejor. El orden de la consulta desempata. */
export function scoreMatch(item: Rankable, normalizedQuery: string): number {
  const title = normalizeText(item.title);
  const terms = item.terms.map(normalizeText);

  let score = 0;
  if (title === normalizedQuery) score = 100;
  else if (terms.includes(normalizedQuery)) score = 80;
  else if (title.startsWith(normalizedQuery)) score = 60;
  else if (title.includes(normalizedQuery)) score = 40;
  else if (terms.some((term) => term.startsWith(normalizedQuery))) score = 30;

  // Residuales («otra especificada», «sin especificación») después de su categoría.
  if (item.code && /[YZ]$/.test(item.code)) score -= 15;
  // Las extensiones no se usan solas y la medicina tradicional es un capítulo suplementario.
  if (item.chapter === 'X') score -= 70;
  if (item.chapter === '26') score -= 50;
  return score;
}
