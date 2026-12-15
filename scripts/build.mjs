import { build, transform } from 'esbuild';
import { copyFileSync, cpSync, readdirSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

mkdirSync('public/js', { recursive: true });
const entryPoints = readdirSync('src/client').filter((f) => f.endsWith('.ts')).map((f) => `src/client/${f}`);
await build({ entryPoints, outdir: 'public/js', bundle: true, format: 'esm', target: 'es2022', minify: true });

// Read roster PDFs entirely in the administrator's browser.
const pdfjs = 'node_modules/pdfjs-dist';
// Preserve positions before PDF.js reorders a text run for display.
let pdfWorker = readFileSync(`${pdfjs}/build/pdf.worker.mjs`, 'utf8');
function patchPdfWorker(before, after) {
  if (pdfWorker.split(before).length !== 2) throw new Error('Review glyph extraction for this PDF.js version');
  pdfWorker = pdfWorker.replace(before, after);
}
patchPdfWorker('str: bidiResult.str,', 'str: bidiResult.str, rosterGlyphs: rosterGlyphs.splice(0),');
patchPdfWorker('function runBidiTransform(textChunk) {', 'const rosterGlyphs = []; function runBidiTransform(textChunk) {');
patchPdfWorker('const textChunk = ensureTextContentItem();', [
  'const textChunk = ensureTextContentItem();',
  'if (!intersector) {',
  '  const [, , , , x] = getCurrentTextTransform();',
  '  rosterGlyphs.push([glyph.unicode, x, scaledDim * textState.textHScale]);',
  '}',
].join('\n'));
const worker = await transform(pdfWorker, { format: 'esm', minify: true });
writeFileSync('public/js/pdf.worker.min.mjs', worker.code);
cpSync(`${pdfjs}/cmaps`, 'public/js/pdf-cmaps', { recursive: true });
cpSync(`${pdfjs}/standard_fonts`, 'public/js/pdf-fonts', { recursive: true });

// The fonts are served by the site itself: the security policy allows nothing from elsewhere.
mkdirSync('public/fonts', { recursive: true });
for (const [family, file] of [
  ['ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-400-normal.woff2'],
  ['ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-600-normal.woff2'],
  ['ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-latin-400-normal.woff2'],
  ['ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-latin-600-normal.woff2'],
  ['ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff2'],
]) {
  copyFileSync(`node_modules/@fontsource/${family}/files/${file}`, `public/fonts/${file}`);
}
