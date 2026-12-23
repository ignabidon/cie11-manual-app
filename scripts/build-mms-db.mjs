// Convierte la salida de fetch-mms.mjs en la base SQLite que se incluye en la app.
//
//   node scripts/build-mms-db.mjs mms-es.jsonl assets/cie11-mms-es.db
//
// Los textos se guardan tal como los publica la OMS (CC BY-ND 3.0 IGO): no editar aquí.
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('Uso: node scripts/build-mms-db.mjs <entrada.jsonl> <salida.db>');
  process.exit(1);
}

const text = (value) => value?.['@value']?.trim() || null;
const labels = (items) => (items ?? []).map((item) => text(item.label)).filter(Boolean);
// Debe separar palabras igual que normalizeText y getSearchWords en src/services/searchText.ts.
const wordsOf = (parts) =>
  parts
    .filter(Boolean)
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
const json = (items) => (items.length > 0 ? JSON.stringify(items) : null);

const byUri = new Map();
let root;
for (const line of readFileSync(input, 'utf8').split('\n')) {
  if (!line) continue;
  const entity = JSON.parse(line);
  byUri.set(entity['@id'], entity);
  if (entity.releaseId) root = entity;
}
if (!root) throw new Error('La entrada no contiene la raíz del MMS');

// El id es la posición en el árbol: los descendientes de una entidad son id..last_id.
const ordered = [];
const position = new Map();
function visit(uri, parentId, chapter, depth) {
  const entity = byUri.get(uri);
  if (!entity) throw new Error(`Falta la entidad ${uri}`);
  const row = { entity, parentId, chapter: chapter ?? entity.code, depth, id: ordered.length + 1 };
  ordered.push(row);
  position.set(uri, row.id);
  for (const child of entity.child ?? []) visit(child, row.id, row.chapter, depth + 1);
  row.lastId = ordered.length;
}
for (const chapter of root.child) visit(chapter, null, null, 0);
if (ordered.length !== byUri.size - 1) throw new Error('Hay entidades fuera del árbol');

const reference = (item) => ({
  label: text(item.label),
  id: position.get(item.linearizationReference) ?? null,
});

if (existsSync(output)) rmSync(output);
const db = new DatabaseSync(output);
db.exec(`
  PRAGMA journal_mode = DELETE;
  PRAGMA page_size = 4096;
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
  CREATE TABLE entity (
    id INTEGER PRIMARY KEY,
    last_id INTEGER NOT NULL,
    parent_id INTEGER,
    chapter TEXT NOT NULL,
    kind TEXT NOT NULL,
    code TEXT,
    code_range TEXT,
    title TEXT NOT NULL,
    definition TEXT,
    long_definition TEXT,
    coding_note TEXT,
    inclusions TEXT,
    exclusions TEXT,
    elsewhere TEXT,
    index_terms TEXT,
    axes TEXT,
    uri TEXT NOT NULL
  );
  -- Índice de palabras propio: la versión web de expo-sqlite no trae FTS.
  CREATE TABLE word (id INTEGER PRIMARY KEY, text TEXT NOT NULL);
  CREATE TABLE posting (
    word_id INTEGER NOT NULL,
    entity_id INTEGER NOT NULL,
    weight INTEGER NOT NULL,
    PRIMARY KEY (word_id, entity_id)
  ) WITHOUT ROWID;
  BEGIN;
`);

const insertEntity = db.prepare(`INSERT INTO entity VALUES (${Array(17).fill('?').join(',')})`);
const insertWord = db.prepare('INSERT INTO word VALUES (?, ?)');
const insertPosting = db.prepare('INSERT INTO posting VALUES (?, ?, ?)');
const WEIGHTS = { title: 10, terms: 4, definition: 1 };
const wordIds = new Map();

function indexWords(id, fields) {
  const weights = new Map();
  for (const [field, parts] of Object.entries(fields)) {
    for (const word of wordsOf(parts)) {
      weights.set(word, Math.max(weights.get(word) ?? 0, WEIGHTS[field]));
    }
  }
  for (const [word, weight] of weights) {
    if (!wordIds.has(word)) {
      wordIds.set(word, wordIds.size + 1);
      insertWord.run(wordIds.get(word), word);
    }
    insertPosting.run(wordIds.get(word), id, weight);
  }
}

for (const { entity, parentId, chapter, id, lastId } of ordered) {
  const title = text(entity.title);
  const inclusions = labels(entity.inclusion);
  const indexTerms = [...new Set(labels(entity.indexTerm))].filter(
    (term) => term !== title && !inclusions.includes(term)
  );
  const axes = (entity.postcoordinationScale ?? [])
    .map((scale) => ({
      axis: scale.axisName.split('/').pop(),
      required: scale.requiredPostcoordination === 'true',
      multiple: scale.allowMultipleValues,
      values: (scale.scaleEntity ?? []).map((uri) => position.get(uri)),
    }))
    .filter((axis) => axis.values.length > 0);
  if (axes.some((axis) => axis.values.includes(undefined))) {
    throw new Error(`Eje con valores desconocidos en ${entity['@id']}`);
  }

  insertEntity.run(
    id, lastId, parentId, chapter, entity.classKind,
    entity.code || null, entity.codeRange || null, title,
    text(entity.definition), text(entity.longDefinition), text(entity.codingNote),
    json(inclusions), json((entity.exclusion ?? []).map(reference)),
    json((entity.foundationChildElsewhere ?? []).map(reference)),
    json(indexTerms), json(axes), entity['@id']
  );
  indexWords(id, {
    title: [title],
    terms: [...inclusions, ...indexTerms],
    definition: [text(entity.definition)],
  });
}

const insertMeta = db.prepare('INSERT INTO meta VALUES (?, ?)');
insertMeta.run('release', root.releaseId);
insertMeta.run('release_date', root.releaseDate);
db.exec(`
  COMMIT;
  CREATE UNIQUE INDEX entity_code ON entity (code COLLATE NOCASE);
  CREATE UNIQUE INDEX word_text ON word (text);
  CREATE INDEX entity_parent ON entity (parent_id);
  VACUUM;
`);
db.close();
console.log(`${ordered.length} entidades guardadas en ${output}`);
