import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE_PREFIX = '/Fes/';
const ARTWORK_REL_PATH = 'assets/aistudio/file_000000005eb891f5bbf826260bed0ab7_4ba5157b.png';
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function fail(message) {
  console.error(`[verify-dist] ERROR: ${message}`);
  process.exit(1);
}

const indexPath = path.join(DIST_DIR, 'index.html');
if (!fs.existsSync(indexPath)) {
  fail('No existe dist/index.html. Ejecuta vite build primero.');
}

const html = fs.readFileSync(indexPath, 'utf8');

// 1. Must be compiled HTML, never raw source HTML referencing /src/main.tsx
if (html.includes('/src/main.tsx')) {
  fail('dist/index.html todavía referencia /src/main.tsx (HTML sin compilar).');
}
assert.ok(html.includes('<div id="root"></div>'), 'dist/index.html debe contener <div id="root"></div>.');

// 2. Collect all local script/link asset references and confirm /Fes/ prefix + file existence
const assetRefs = [
  ...html.matchAll(/<script[^>]+src="([^"]+)"/g),
  ...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g),
].map((m) => m[1]);

if (assetRefs.length === 0) {
  fail('dist/index.html no contiene referencias a scripts ni hojas de estilo.');
}

let foundJs = false;
let foundCss = false;

for (const ref of assetRefs) {
  if (/^https?:\/\//.test(ref)) continue;
  if (!ref.startsWith(BASE_PREFIX)) {
    fail(`Ruta local sin prefijo ${BASE_PREFIX}: ${ref}`);
  }
  const rel = ref.slice(BASE_PREFIX.length);
  const fullPath = path.join(DIST_DIR, rel);
  if (!fs.existsSync(fullPath)) {
    fail(`Archivo referenciado no encontrado en dist/: ${rel}`);
  }
  const stat = fs.statSync(fullPath);
  if (stat.size === 0) {
    fail(`Archivo vacío en dist/: ${rel}`);
  }
  if (rel.endsWith('.js')) foundJs = true;
  if (rel.endsWith('.css')) foundCss = true;
}

if (!foundJs) fail('No se encontró ningún bundle .js referenciado desde dist/index.html.');
if (!foundCss) fail('No se encontró ningún bundle .css referenciado desde dist/index.html.');

// 3. Artwork image must exist in dist/
const artworkFullPath = path.join(DIST_DIR, ARTWORK_REL_PATH);
if (!fs.existsSync(artworkFullPath) || fs.statSync(artworkFullPath).size === 0) {
  fail(`Imagen oficial faltante o vacía en dist/: ${ARTWORK_REL_PATH}`);
}

// 4. Inspect built JS for broken root-relative asset URLs or missing env vars
const assetsDir = path.join(DIST_DIR, 'assets');
const jsFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
for (const file of jsFiles) {
  const code = fs.readFileSync(path.join(assetsDir, file), 'utf8');
  if (/["']\/assets\//.test(code)) {
    fail(`El bundle ${file} contiene rutas absolutas "/assets/" sin el prefijo ${BASE_PREFIX}.`);
  }
  if (code.includes('process.env')) {
    fail(`El bundle ${file} contiene referencias a process.env incompatibles con GitHub Pages.`);
  }
  if (code.includes('GEMINI_API_KEY')) {
    fail(`El bundle ${file} contiene referencias a GEMINI_API_KEY.`);
  }
}

console.log(
  `[verify-dist] OK: ${assetRefs.length} recursos verificados bajo ${BASE_PREFIX}, imagen oficial presente y bundle listo para GitHub Pages.`,
);
