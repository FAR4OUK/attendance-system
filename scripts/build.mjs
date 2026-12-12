import { build } from 'esbuild';
import { readdirSync, mkdirSync } from 'node:fs';

mkdirSync('public/js', { recursive: true });
const entryPoints = readdirSync('src/client').filter((f) => f.endsWith('.ts')).map((f) => `src/client/${f}`);
await build({ entryPoints, outdir: 'public/js', bundle: true, format: 'esm', target: 'es2022', minify: true });
