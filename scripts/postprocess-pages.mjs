import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const docsDir = resolve(root, 'docs');
const swSource = resolve(root, 'scripts', 'coi-serviceworker.js');
const swDest = resolve(docsDir, 'coi-serviceworker.js');
const noJekyll = resolve(docsDir, '.nojekyll');
const indexHtmlPath = resolve(docsDir, 'index.html');

copyFileSync(swSource, swDest);
writeFileSync(noJekyll, '');

let html = readFileSync(indexHtmlPath, 'utf8');
const swTag = '<script src="/cie11-manual-app/coi-serviceworker.js"></script>';

if (!html.includes('coi-serviceworker.js')) {
  html = html.replace('<head>', `<head>\n    ${swTag}`);
}
html = html.replace('<html lang="en">', '<html lang="es">');
writeFileSync(indexHtmlPath, html, 'utf8');
console.log('Postprocesado docs/ completado (.nojekyll + coi-serviceworker.js)');
