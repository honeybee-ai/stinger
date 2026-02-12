import { build } from 'esbuild';

await build({
  entryPoints: ['dist/index.js'],
  bundle: true,
  format: 'esm',
  outfile: 'dist/stinger.browser.js',
  platform: 'browser',
  target: 'es2022',
  minify: false,
  sourcemap: true,
  // Carapace uses Node builtins (stream) — exclude it.
  // Guard falls back to no-op scan in browser.
  external: ['@honeybee-ai/carapace'],
});

console.log('Built dist/stinger.browser.js');
