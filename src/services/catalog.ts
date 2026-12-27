import type { SQLiteDatabase } from 'expo-sqlite';
import type {
  AxisOption,
  Entity,
  EntityKind,
  EntityReference,
  EntitySummary,
  PostcoordinationAxis,
  SelectedValue,
} from '../types/icd11';
import {
  completeAlternative,
  findPhrase,
  getPhraseCodes,
  getQueries,
  getSearchWords,
  getSimilarWords,
  looksLikeCode,
  normalizeText,
  scoreMatch,
} from './searchText';

/** Incluye la versión: al actualizar los datos cambia el nombre y se importa la base nueva. */
export const DATABASE_NAME = 'cie11-mms-es-2026-01.db';

const SUMMARY = `e.id, e.code, e.code_range, e.kind, e.chapter, e.title, e.parent_id,
  e.last_id > e.id AS has_children`;
const CANDIDATES = 400;
/** Peso de títulos y términos en `posting`; las definiciones pesan menos (scripts/build-mms-db.mjs). */
const TERM_WEIGHT = 4;
export const RESULTS = 100;

interface SummaryRow {
  id: number;
  code: string | null;
  code_range: string | null;
  kind: EntityKind;
  chapter: string;
  title: string;
  parent_id: number | null;
  has_children: number;
}

interface EntityRow extends SummaryRow {
  definition: string | null;
  long_definition: string | null;
  coding_note: string | null;
  inclusions: string | null;
  exclusions: string | null;
  elsewhere: string | null;
  index_terms: string | null;
  axes: string | null;
  uri: string;
}

function toOption(row: SummaryRow): AxisOption {
  return {
    id: row.id,
    code: row.code,
    codeRange: row.code_range,
    kind: row.kind,
    chapter: row.chapter,
    title: row.title,
    hasChildren: row.has_children === 1,
    parentId: row.parent_id,
  };
}

function parseList<T>(value: string | null): T[] {
  return value ? (JSON.parse(value) as T[]) : [];
}

/** Entidades que contienen todas las palabras (por comienzo de palabra), con su relevancia. */
function matchWords(words: string[], minWeight = 1) {
  const matches = words.map(
    (_, i) => `(SELECT entity_id, max(weight) AS weight FROM posting
       WHERE word_id IN (SELECT id FROM word WHERE text >= ? AND text < ?)
         AND weight >= ${minWeight}
       GROUP BY entity_id) w${i}`
  );
  return {
    source: matches
      .map((sql, i) => (i === 0 ? sql : `JOIN ${sql} ON w${i}.entity_id = w0.entity_id`))
      .join(' '),
    relevance: words.map((_, i) => `w${i}.weight`).join(' + '),
    params: words.flatMap((word) => [word, `${word}\uffff`]),
  };
}

async function getSummaries(
  db: SQLiteDatabase,
  where: string,
  params: Array<string | number>
): Promise<AxisOption[]> {
  const rows = await db.getAllAsync<SummaryRow>(
    `SELECT ${SUMMARY} FROM entity e WHERE ${where} ORDER BY e.id`,
    params
  );
  return rows.map(toOption);
}

export async function getChapters(db: SQLiteDatabase): Promise<EntitySummary[]> {
  return getSummaries(db, 'e.parent_id IS NULL', []);
}

export async function getChildren(db: SQLiteDatabase, parentId: number): Promise<AxisOption[]> {
  return getSummaries(db, 'e.parent_id = ?', [parentId]);
}

export async function getByIds(db: SQLiteDatabase, ids: number[]): Promise<AxisOption[]> {
  if (ids.length === 0) return [];
  return getSummaries(db, `e.id IN (${ids.map(() => '?').join(',')})`, ids);
}

export async function getByCodes(db: SQLiteDatabase, codes: string[]): Promise<EntitySummary[]> {
  if (codes.length === 0) return [];
  return getSummaries(db, `e.code COLLATE NOCASE IN (${codes.map(() => '?').join(',')})`, codes);
}

export async function getEntity(db: SQLiteDatabase, id: number): Promise<Entity | null> {
  const row = await db.getFirstAsync<EntityRow>(
    `SELECT ${SUMMARY}, e.definition, e.long_definition, e.coding_note, e.inclusions, e.exclusions,
       e.elsewhere, e.index_terms, e.axes, e.uri
     FROM entity e WHERE e.id = ?`,
    id
  );
  if (!row) return null;
  const [parent] = row.parent_id === null ? [] : await getByIds(db, [row.parent_id]);
  return {
    ...toOption(row),
    definition: row.definition,
    longDefinition: row.long_definition,
    codingNote: row.coding_note,
    inclusions: parseList<string>(row.inclusions),
    exclusions: parseList<EntityReference>(row.exclusions),
    elsewhere: parseList<EntityReference>(row.elsewhere),
    indexTerms: parseList<string>(row.index_terms),
    axes: parseList<PostcoordinationAxis>(row.axes),
    uri: row.uri,
    parent: parent ?? null,
  };
}

export interface SearchResult {
  items: EntitySummary[];
  /** Lo que se buscó en lugar de lo escrito, si lo escrito no daba resultados. */
  correctedQuery: string | null;
}

export async function searchCatalog(
  db: SQLiteDatabase,
  query: string,
  chapter: string | null
): Promise<SearchResult> {
  const trimmed = query.trim();
  if (looksLikeCode(trimmed)) {
    const byCode = await db.getAllAsync<SummaryRow>(
      `SELECT ${SUMMARY} FROM entity e
       WHERE e.code LIKE ? AND (? IS NULL OR e.chapter = ?)
       ORDER BY length(e.code), e.code LIMIT ${RESULTS}`,
      `${trimmed}%`,
      chapter,
      chapter
    );
    if (byCode.length > 0) return { items: byCode.map(toOption), correctedQuery: null };
  }

  const items = await searchQueries(db, trimmed, chapter);
  if (items.length > 0) return { items, correctedQuery: null };

  const correctedQuery =
    completeAlternative(trimmed) ?? findPhrase(trimmed) ?? (await correctSpelling(db, trimmed));
  if (!correctedQuery) return { items, correctedQuery: null };
  const corrected = await searchQueries(db, correctedQuery, chapter);
  return { items: corrected, correctedQuery: corrected.length > 0 ? correctedQuery : null };
}

async function searchQueries(
  db: SQLiteDatabase,
  query: string,
  chapter: string | null
): Promise<EntitySummary[]> {
  const found = new Map<number, EntitySummary>();
  const queries = getQueries(query);
  const phraseCodes = getPhraseCodes(query);
  const phraseItems = await getByCodes(db, phraseCodes);
  for (const code of phraseCodes) {
    const item = phraseItems.find((entity) => entity.code === code);
    if (item && (chapter === null || item.chapter === chapter)) found.set(item.id, item);
  }
  for (const [i, normalized] of queries.entries()) {
    // Una equivalencia nombra un diagnóstico: no alcanza con que aparezca en una definición.
    const minWeight = i < queries.length - 1 || phraseCodes.length > 0 ? TERM_WEIGHT : 1;
    for (const item of await searchWords(db, normalized, chapter, minWeight)) {
      if (!found.has(item.id)) found.set(item.id, item);
    }
  }
  return [...found.values()].slice(0, RESULTS);
}

let vocabulary: Promise<string[]> | null = null;

function getVocabulary(db: SQLiteDatabase): Promise<string[]> {
  vocabulary ??= db
    .getAllAsync<{ text: string }>('SELECT text FROM word')
    .then((rows) => rows.map((row) => row.text))
    .catch((error) => {
      vocabulary = null;
      throw error;
    });
  return vocabulary;
}

/** Cambia cada palabra desconocida por la más parecida; entre iguales, la más usada en la CIE-11. */
async function correctSpelling(db: SQLiteDatabase, query: string): Promise<string | null> {
  const words = getSearchWords(normalizeText(query));
  if (!words.some((word) => word.length >= 5)) return null;
  const known = await getVocabulary(db);
  let changed = false;
  const corrected: string[] = [];
  for (const word of words) {
    const similar = getSimilarWords(word, known);
    let [replacement] = similar;
    if (similar.length > 1) {
      const row = await db.getFirstAsync<{ text: string }>(
        `SELECT w.text FROM word w JOIN posting p ON p.word_id = w.id
         WHERE w.text IN (${similar.map(() => '?').join(',')})
         GROUP BY w.id ORDER BY count(*) DESC, w.text LIMIT 1`,
        similar
      );
      replacement = row?.text ?? replacement;
    }
    if (replacement) changed = true;
    corrected.push(replacement ?? word);
  }
  return changed ? corrected.join(' ') : null;
}

async function searchWords(
  db: SQLiteDatabase,
  normalized: string,
  chapter: string | null,
  minWeight: number
): Promise<EntitySummary[]> {
  const words = getSearchWords(normalized);
  if (words.length === 0) return [];

  const match = matchWords(words, minWeight);
  const rows = await db.getAllAsync<SummaryRow & { inclusions: string | null; index_terms: string | null }>(
    `SELECT ${SUMMARY}, e.inclusions, e.index_terms
     FROM ${match.source} JOIN entity e ON e.id = w0.entity_id
     WHERE (? IS NULL OR e.chapter = ?)
     ORDER BY e.chapter IN ('X', '26'), ${match.relevance} DESC, length(e.title), e.id
     LIMIT ${CANDIDATES}`,
    [...match.params, chapter, chapter]
  );
  return rows
    .map((row, position) => ({
      option: toOption(row),
      position,
      score: scoreMatch(
        {
          code: row.code,
          title: row.title,
          chapter: row.chapter,
          terms: [...parseList<string>(row.inclusions), ...parseList<string>(row.index_terms)],
        },
        normalized
      ),
    }))
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .slice(0, RESULTS)
    .map(({ option }) => option);
}

/** Busca valores codificables dentro de lo que admite un eje de postcoordinación. */
export async function searchAxisValues(
  db: SQLiteDatabase,
  axis: PostcoordinationAxis,
  query: string
): Promise<AxisOption[]> {
  const words = getSearchWords(normalizeText(query));
  if (words.length === 0) return [];
  const match = matchWords(words);
  const rows = await db.getAllAsync<SummaryRow>(
    `SELECT ${SUMMARY} FROM ${match.source} JOIN entity e ON e.id = w0.entity_id
     WHERE e.code IS NOT NULL AND EXISTS (
       SELECT 1 FROM entity r
       WHERE r.id IN (${axis.values.map(() => '?').join(',')}) AND e.id BETWEEN r.id AND r.last_id
     )
     ORDER BY ${match.relevance} DESC, length(e.title), e.id LIMIT ${RESULTS}`,
    [...match.params, ...axis.values]
  );
  return rows.map(toOption);
}

/** Aplica las reglas de la OMS sobre cuántos valores admite un eje. */
export function toggleValue(
  selected: SelectedValue[],
  axis: PostcoordinationAxis,
  option: AxisOption
): SelectedValue[] {
  const isSame = (item: SelectedValue) => item.axis === axis.axis && item.id === option.id;
  if (selected.some(isSame)) return selected.filter((item) => !isSame(item));

  const kept = selected.filter((item) => {
    if (item.axis !== axis.axis || axis.multiple === 'AllowAlways') return true;
    return axis.multiple === 'AllowedExceptFromSameBlock' && item.parentId !== option.parentId;
  });
  return [...kept, { ...option, axis: axis.axis }];
}

/** Sintaxis de la OMS: «&» une códigos de extensión (cap. X) y «/» une otros códigos principales. */
export function formatCluster(code: string, selected: SelectedValue[]): string {
  const codes = (extension: boolean) => [
    ...new Set(
      selected.filter((item) => (item.chapter === 'X') === extension).map((item) => item.code)
    ),
  ];
  return [code, ...codes(true).map((c) => `&${c}`), ...codes(false).map((c) => `/${c}`)].join('');
}
