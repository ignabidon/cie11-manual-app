import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash as hash } from 'node:crypto';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const docsDir = resolve(root, 'docs');
const base = '/cie11-manual-app/';
const indexHtmlPath = resolve(docsDir, 'index.html');

// 1) Iconos de la PWA y política de privacidad
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'privacidad.html']) {
  copyFileSync(resolve(root, 'scripts', 'pwa', f), resolve(docsDir, f));
}
writeFileSync(resolve(docsDir, '.nojekyll'), '');

// 2) Manifest
const manifest = {
  name: 'Manual CIE-11',
  short_name: 'CIE-11',
  description: 'Manual de la CIE-11 (2026-01) en español, completo y sin conexión.',
  lang: 'es',
  dir: 'ltr',
  display: 'standalone',
  orientation: 'portrait',
  start_url: base,
  scope: base,
  id: base,
  theme_color: '#FAF7F2',
  background_color: '#FAF7F2',
  icons: [
    { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `${base}icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(resolve(docsDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

// 3) index.html
let html = readFileSync(indexHtmlPath, 'utf8');
html = html.replace('<html lang="en">', '<html lang="es">');
const headTags = [
  `<script src="${base}coi-serviceworker.js"></script>`,
  `<link rel="manifest" href="${base}manifest.webmanifest" />`,
  `<link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />`,
  '<meta name="theme-color" content="#FAF7F2" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="CIE-11" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
];
for (const tag of headTags) {
  const key = tag.match(/(coi-serviceworker\.js|rel="manifest"|rel="apple-touch-icon"|name="[^"]+")/)[0];
  if (!html.includes(key)) html = html.replace('<head>', `<head>\n    ${tag}`);
}
writeFileSync(indexHtmlPath, html, 'utf8');

// 4) Lista de precaché (todo docs/, salvo el propio service worker y archivos auxiliares)
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(full);
  }
};
walk(docsDir);
const skip = new Set(['coi-serviceworker.js', '.nojekyll', 'metadata.json']);
const list = files
  .map((f) => relative(docsDir, f).split('\\').join('/'))
  .filter((f) => !skip.has(f))
  .sort();
const h = hash('sha1');
for (const f of list) h.update(f + statSync(resolve(docsDir, f)).size);
const entries = [base, ...list.filter((f) => f !== 'index.html').map((f) => base + f.split('/').map(encodeURIComponent).join('/'))];
const version = h.digest('hex').slice(0, 10);

const sw = readFileSync(resolve(root, 'scripts', 'coi-serviceworker.js'), 'utf8');
writeFileSync(
  resolve(docsDir, 'coi-serviceworker.js'),
  `self.__PRECACHE = ${JSON.stringify({ version, files: entries })};\n${sw}`,
  'utf8'
);
console.log(`Postprocesado docs/: manifest + iconos + service worker (${entries.length} archivos, v${version})`);
