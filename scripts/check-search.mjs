// Comprueba la búsqueda con la base real: `npm run check:search` (Node 22.18 o posterior).
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

// El código de la app importa sin extensión; Node la necesita.
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\//.test(specifier) && !/\.\w+$/.test(specifier) ? `${specifier}.ts` : specifier, context),
});

const { searchCatalog } = await import('../src/services/catalog.ts');
const { SEARCH_PHRASES } = await import('../src/data/searchPhrases.ts');

const file = new DatabaseSync(new URL('../assets/cie11-mms-es.db', import.meta.url).pathname, {
  readOnly: true,
});
const args = (params) => (Array.isArray(params[0]) ? params[0] : params);
const db = {
  getAllAsync: async (sql, ...params) => file.prepare(sql).all(...args(params)),
  getFirstAsync: async (sql, ...params) => file.prepare(sql).get(...args(params)) ?? null,
};

/** Búsquedas que deben seguir dando este código como primer resultado. */
const EXPECTED = {
  'Miedo a volar': '6B03',
  'adiccion al videojuego': '6C51',
  'mi hijo tiene miedo a volar': '6B03',
  'miedo a hablar en pub': '6B04',
  'quebradura de costilla': 'NA82.3',
  pulmonía: 'CA40',
  TLP: '6D11.5',
  burnout: 'QD85',
  ludopat: '6C50',
  depresoin: '6A71',
  asma: 'CA23',
  '5A11': '5A11',
  'dolor de espalda': 'ME84.Z',
};

const failures = [];
const seen = new Map();
let total = 0;

async function expectFirst(query, code) {
  total += 1;
  const { items } = await searchCatalog(db, query, null);
  if (items[0]?.code !== code) failures.push(`«${query}»: ${items[0]?.code ?? 'nada'} en lugar de ${code}`);
}

for (const { codes, phrases } of SEARCH_PHRASES) {
  for (const code of codes) {
    if (!file.prepare('SELECT 1 FROM entity WHERE code = ?').get(code)) failures.push(`No existe ${code}`);
  }
  for (const phrase of phrases) {
    if (seen.has(phrase)) failures.push(`«${phrase}» está repetida`);
    seen.set(phrase, codes);
    await expectFirst(phrase, codes[0]);
  }
}
for (const [query, code] of Object.entries(EXPECTED)) await expectFirst(query, code);

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`${total} búsquedas correctas.`);
