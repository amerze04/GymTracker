import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../dist/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', root), 'utf8'));
const html = await readFile(new URL('index.html', root), 'utf8');
const worker = await readFile(new URL('sw.js', root), 'utf8');
const precached = new Set([...worker.matchAll(/(?:["']?url["']?)\s*:\s*["']([^"']+)["']/g)].map((match) => match[1].replace(/^\.\//, '')));

assert.equal(manifest.display, 'standalone');
for (const key of ['id', 'start_url', 'scope']) assert.equal(manifest[key], './', `${key} must resolve inside the deployed subpath`);
assert(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'any'));
assert(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'));
assert(html.includes('apple-touch-icon') && html.includes('icons/icon-180.png'));
assert(!/(?:src|href)=["']https?:\/\//.test(html), 'App assets must stay local');
assert(worker.includes('SKIP_WAITING'), 'Updates must support explicit activation');
assert(worker.includes('NavigationRoute'), 'Offline navigation must have an app-shell fallback');

async function checkFiles(folder, prefix = '') {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) await checkFiles(join(folder, entry.name), `${name}/`);
    else if (/\.(js|css|html|png|svg|webmanifest)$/.test(name) && name !== 'sw.js' && !/^workbox-[^/]+\.js$/.test(name)) {
      assert(precached.has(name), `${name} is missing from the offline precache`);
    }
  }
}
await checkFiles(fileURLToPath(root));
for (const size of [180, 192, 512]) {
  const bytes = await readFile(new URL(`icons/icon-${size}.png`, root));
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}
console.log(`PWA artifacts passed: standalone manifest, icons and ${precached.size} precached local assets (including lazy charts).`);
