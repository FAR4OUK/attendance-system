import { build } from 'esbuild';
import { copyFileSync, readdirSync, mkdirSync } from 'node:fs';

mkdirSync('public/js', { recursive: true });
const entryPoints = readdirSync('src/client').filter((f) => f.endsWith('.ts')).map((f) => `src/client/${f}`);
await build({ entryPoints, outdir: 'public/js', bundle: true, format: 'esm', target: 'es2022', minify: true });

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
