import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) => Object.fromEntries(
    [...tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/gs)].map((match) => [match[1].toLowerCase(), match[3]]),
  ));
}

export async function verifyDeployment(address, expectedSha, fetcher = fetch) {
  const base = new URL(address);
  assert.equal(base.protocol, 'https:', 'The deployed app must use HTTPS');
  assert(!base.username && !base.password, 'Do not put credentials in the site URL');
  base.search = ''; base.hash = '';
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  function local(value, parent = base) {
    assert(typeof value === 'string' && value.length, 'An asset URL is missing');
    const url = new URL(value, parent);
    assert(url.origin === base.origin && url.pathname.startsWith(base.pathname), `Asset leaves the app scope: ${url.href}`);
    return url;
  }
  const checked = new Set();
  async function get(url, kind) {
    const response = await fetcher(url.href, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(15000) });
    assert(response.ok, `${url.pathname} returned HTTP ${response.status}`);
    if (response.url) local(response.url);
    const contentType = response.headers.get('content-type') ?? '';
    if (kind) assert(contentType.includes(kind), `${url.pathname} has unexpected content type: ${contentType}`);
    checked.add(url.href);
    return response;
  }
  const html = await (await get(base, 'text/html')).text();
  assert(/<div\b[^>]*\bid=["']root["']/.test(html), 'The app root is missing');
  const build = tags(html, 'meta').find((tag) => tag.name === 'gym-tracker-build')?.content;
  if (expectedSha) assert.equal(build, expectedSha, 'The CDN is not serving the requested commit yet');
  const links = tags(html, 'link');
  const manifestLink = links.find((tag) => tag.rel === 'manifest');
  assert(manifestLink?.href, 'The manifest link is missing');
  const manifestUrl = local(manifestLink.href);
  const manifest = await (await get(manifestUrl)).json();
  assert.equal(manifest.display, 'standalone');
  for (const key of ['id', 'scope', 'start_url']) assert.equal(local(manifest[key], manifestUrl).href, base.href, `${key} does not resolve to the app root`);
  assert(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'any'));
  assert(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'));
  const scripts = tags(html, 'script').filter((tag) => tag.type === 'module' && tag.src);
  assert(scripts.length > 0, 'The app entry script is missing');
  const required = [base, manifestUrl, ...scripts.map((tag) => local(tag.src)), ...links.filter((tag) => ['stylesheet', 'icon', 'apple-touch-icon'].includes(tag.rel)).map((tag) => local(tag.href)), ...manifest.icons.map((icon) => local(icon.src, manifestUrl))];
  const workerUrl = local('sw.js');
  const worker = await (await get(workerUrl, 'javascript')).text();
  assert(worker.includes('SKIP_WAITING') && worker.includes('NavigationRoute'), 'The expected update/offline worker is missing');
  const precached = new Set([...worker.matchAll(/(?:["']?url["']?)\s*:\s*["']([^"']+)["']/g)].map((match) => local(match[1]).href));
  assert(precached.size > 0, 'The worker has no precache');
  for (const url of required) {
    const key = url.href === base.href ? local('index.html').href : url.href;
    assert(precached.has(key), `${url.pathname} is missing from the deployed precache`);
  }
  const runtime = worker.match(/define\(\[["'](\.\/workbox-[^"']+)["']/)?.[1];
  assert(runtime, 'The Workbox runtime import is missing');
  const assets = new Set([...precached, local(`${runtime}.js`).href]);
  await Promise.all([...assets].filter((url) => !checked.has(url)).map(async (address) => {
    const url = local(address);
    const kind = url.pathname.endsWith('.js') ? 'javascript' : url.pathname.endsWith('.css') ? 'text/css' : url.pathname.endsWith('.png') ? 'image/png' : undefined;
    await get(url, kind);
  }));
  return { url: base.href, build: build ?? null, precachedAssets: precached.size, checkedUrls: checked.size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [address, expectedSha] = process.argv.slice(2);
  if (!address) throw new Error('Usage: node scripts/verify-deployment.mjs https://owner.github.io/repo/ [commit-sha]');
  let lastError;
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const result = await verifyDeployment(address, expectedSha);
      console.log(`Hosted release verified: ${JSON.stringify(result)}`);
      lastError = undefined; break;
    } catch (error) {
      lastError = error;
      console.error(`Hosted check ${attempt}/12: ${error.message}`);
      if (attempt < 12) await delay(5000);
    }
  }
  if (lastError) { console.error(lastError); process.exitCode = 1; }
}
