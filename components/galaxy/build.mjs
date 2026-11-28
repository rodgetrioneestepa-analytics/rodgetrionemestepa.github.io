import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { cardRegistryCompatibility } from './enhancements/cards-compat.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const output = resolve(here, '../../assets/galaxy');
await mkdir(output, { recursive: true });
const result = await build({
  entryPoints: { galaxy: resolve(here, 'island.jsx'), enhancements: resolve(here, 'enhancements.jsx') },
  outdir: output,
  splitting: true,
  chunkNames: 'shared-[hash]',
  bundle: true,
  metafile: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  jsx: 'automatic',
  plugins: [{
    name: 'shared-portfolio-gsap',
    setup(builder) {
      builder.onResolve({ filter: /^gsap$/ }, () => ({ path: resolve(here, 'gsap-global.js') }));
      builder.onResolve({ filter: /^gsap\/ScrollTrigger$/ }, () => ({ path: resolve(here, 'scroll-trigger-global.js') }));
    }
  }, cardRegistryCompatibility()],
  minify: true,
  legalComments: 'linked',
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: { js: '/*! React Bits: Copyright (c) 2026 David Haz. MIT + Commons Clause; see LICENSE-react-bits.md. */' },
  logLevel: 'info'
});
const inputs = Object.keys(result.metafile.inputs);
if (inputs.some(path => /gsap[\\/]gsap-core\.js$/.test(path))) {
  throw new Error('React Bits must share the static portfolio GSAP runtime.');
}
const entries = Object.entries(result.metafile.outputs).filter(([, entry]) => entry.entryPoint);
const shared = entries.filter(([path]) => path.endsWith('.js')).map(([, entry]) =>
  entry.imports.filter(item => /shared-.*\.js$/.test(item.path)).map(item => item.path));
if (shared.length !== 2 || !shared[0].some(path => shared[1].includes(path))) {
  throw new Error('Galaxy and enhancements must share one React runtime chunk.');
}
console.log('Verified: shared React runtime; existing GSAP core reused.');
await copyFile(resolve(here, 'LICENSE.md'), resolve(output, 'LICENSE-react-bits.md'));
