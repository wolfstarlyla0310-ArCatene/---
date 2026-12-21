import { cp, mkdir, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(root, 'dist');
const secondary = resolve(root, '今日无异议');
const { build } = await import('vite').catch(error => {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
  return import('./今日无异议/node_modules/vite/dist/node/index.js');
});
const pages = ['index.html', 'slg-v2.html', 'tower.html', 'editor.html', 'narrative-game.html'];
await build({
  root, configFile: false, publicDir: false, base: './',
  build: { outDir: output, emptyOutDir: true, rollupOptions: {
    input: pages.map(page => resolve(root, page))
  }}
});

// Classic scripts and runtime URLs are loaded directly by the legacy games.
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.js')) {
    await cp(resolve(root, entry.name), resolve(output, entry.name));
  }
}
for (const folder of ['assets', 'config', 'story']) {
  await cp(resolve(root, folder), resolve(output, folder), { recursive: true });
}

const secondaryOutput = resolve(output, '今日无异议');
await mkdir(secondaryOutput, { recursive: true });
await build({
  root: secondary, configFile: false, base: './',
  build: { outDir: secondaryOutput, emptyOutDir: true }
});
