export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const STOP_WORDS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'o', 'u', 'en', 'a', 'al', 'por', 'con']);

/**
 * Siglas y nombres de uso clínico, con lo que conviene buscar en su lugar, por prioridad.
 * Son ayuda de búsqueda de la app, no contenido de la OMS.
 */
const LIMITE = ['patron limite', 'trastorno de personalidad'];
const VIH = ['enfermedad por virus de la inmunodeficiencia humana'];
const JUEGO = ['trastorno por juego de apuestas'];
const DESGASTE = ['desgaste ocupacional'];
const ALTERNATIVES: Record<string, string[]> = {
  acv: ['accidente cerebrovascular'],
  ansiedad: ['trastorno ansiedad'],
  borderline: LIMITE,
  burnout: DESGASTE,
  'burn out': DESGASTE,
  ciclotimia: ['trastorno ciclotimico'],
  dbt: ['diabetes mellitus'],
  dbt1: ['diabetes mellitus tipo 1'],
  dbt2: ['diabetes mellitus tipo 2'],
  depresion: ['trastorno depresivo'],
  distimia: ['trastorno distimico'],
  erc: ['enfermedad renal cronica'],
  erge: ['reflujo gastroesofagico'],
  gripe: ['influenza'],
  hta: ['hipertension esencial'],
  iam: ['infarto agudo miocardio'],
  ictus: ['accidente cerebrovascular'],
  itu: ['infeccion urinaria'],
  'juego compulsivo': JUEGO,
  'juego patologico': JUEGO,
  ludopatia: JUEGO,
  'personalidad borderline': LIMITE,
  'personalidad limite': LIMITE,
  'presion alta': ['hipertension esencial'],
  sida: VIH,
  'sindrome de burnout': DESGASTE,
  tag: ['ansiedad generalizada'],
  tca: ['comportamiento alimentario'],
  tdah: ['deficit atencion hiperactividad'],
  tea: ['espectro autista'],
  tept: ['estres postraumatico'],
  tlp: LIMITE,
  toc: ['obsesivo compulsivo'],
  'trastorno borderline': LIMITE,
  'trastorno borderline de la personalidad': LIMITE,
  'trastorno limite': LIMITE,
  'trastorno limite de la personalidad': LIMITE,
  'trastorno limite de personalidad': LIMITE,
  vih: VIH,
};

/** Búsquedas a realizar, en orden de prioridad: primero las equivalentes, después la escrita. */
export function getQueries(query: string): string[] {
  const normalized = normalizeText(query);
  const key = normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ');
  return [...(Object.hasOwn(ALTERNATIVES, key) ? ALTERNATIVES[key] : []), normalized];
}

/** Nombre de uso clínico que empieza con lo escrito («ludopat» → «ludopatia»). */
export function completeAlternative(query: string): string | undefined {
  const normalized = normalizeText(query);
  return normalized.length < 4
    ? undefined
    : Object.keys(ALTERNATIVES).find((key) => key.startsWith(normalized));
}

const SINGLE_WORD_ALTERNATIVES = Object.keys(ALTERNATIVES).filter(
  (key) => key.length > 4 && !key.includes(' ')
);

/** Distancia de edición (con letras vecinas invertidas), o `max + 1` si la supera. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], beforePrevious[j - 2] + 1);
      }
    }
    if (Math.min(...row) > max) return max + 1;
    beforePrevious = previous;
    previous = row;
  }
  return previous[b.length];
}

/** Palabras conocidas más parecidas a una mal escrita. Vacío si ya existe o es corta o un código. */
export function getSimilarWords(word: string, vocabulary: string[]): string[] {
  if (word.length < 5 || /\d/.test(word)) return [];
  let best = word.length < 8 ? 1 : 2;
  let similar: string[] = [];
  for (const candidate of [...SINGLE_WORD_ALTERNATIVES, ...vocabulary]) {
    if (candidate.startsWith(word)) return [];
    const distance = editDistance(word, candidate, best);
    if (distance < best) similar = [];
    if (distance <= best) {
      best = distance;
      similar.push(candidate);
    }
  }
  const sameInitial = similar.filter((candidate) => candidate[0] === word[0]);
  return [...new Set(sameInitial.length > 0 ? sameInitial : similar)];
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
