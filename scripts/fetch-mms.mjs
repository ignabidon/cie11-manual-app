// Descarga el árbol completo de la CIE-11 MMS desde un contenedor local de la OMS.
//
//   docker run -p 80:80 -e acceptLicense=true -e include=2026-01_es whoicd/icd-api:2.6.0
//   node scripts/fetch-mms.mjs mms-es.jsonl
//
// `acceptLicense=true` implica aceptar https://icd.who.int/en/docs/ICD11-license.pdf
import { createWriteStream } from 'node:fs';

const [output, base = 'http://localhost', release = '2026-01', language = 'es'] = process.argv.slice(2);
if (!output) {
  console.error('Uso: node scripts/fetch-mms.mjs <salida.jsonl> [urlBase] [release] [idioma]');
  process.exit(1);
}
const CONCURRENCY = 16;
const ROOT = `/icd/release/11/${release}/mms`;

async function getEntity(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, {
        headers: { Accept: 'application/json', 'Accept-Language': language, 'API-Version': 'v2' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (attempt === 3) throw new Error(`${path}: ${error.message}`);
    }
  }
}

const out = createWriteStream(output);
const seen = new Set([ROOT]);
let level = [ROOT];
while (level.length > 0) {
  const next = [];
  let cursor = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (cursor < level.length) {
        const entity = await getEntity(level[cursor++]);
        out.write(JSON.stringify(entity) + '\n');
        for (const child of entity.child ?? []) {
          const path = new URL(child).pathname;
          if (!seen.has(path)) {
            seen.add(path);
            next.push(path);
          }
        }
      }
    })
  );
  level = next;
}
out.end();
console.log(`${seen.size} entidades de la versión ${release} (${language})`);
