import { describe, expect, it, vi } from 'vitest';
import { verifyDeployment } from './verify-deployment.mjs';

const base = 'https://example.github.io/GymTracker/';
const sha = '0123456789012345678901234567890123456789';
const files = ['index.html', 'manifest.webmanifest', 'assets/app.js', 'assets/app.css', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

function fixture() {
  const manifest = { display: 'standalone', id: './', scope: './', start_url: './', icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', purpose: 'maskable' },
  ] };
  const pages = new Map([
    ['', { body: `<html><head><meta name="gym-tracker-build" content="${sha}"><link rel="manifest" href="./manifest.webmanifest"><link rel="stylesheet" href="./assets/app.css"><link rel="icon" href="./icons/icon.svg"><link rel="apple-touch-icon" href="./icons/icon-180.png"><script type="module" src="./assets/app.js"></script></head><body><div id="root"></div></body></html>`, type: 'text/html' }],
    ['manifest.webmanifest', { body: JSON.stringify(manifest), type: 'application/manifest+json' }],
    ['sw.js', { body: `define(["./workbox-runtime"],function(w){w.precacheAndRoute(${JSON.stringify(files.map((url) => ({ url, revision: 'test' })))});/* SKIP_WAITING NavigationRoute */});`, type: 'application/javascript' }],
  ]);
  for (const name of files) if (!pages.has(name)) pages.set(name, { body: 'asset', type: name.endsWith('.js') ? 'application/javascript' : name.endsWith('.css') ? 'text/css' : name.endsWith('.png') ? 'image/png' : 'text/plain' });
  pages.set('workbox-runtime.js', { body: 'runtime', type: 'application/javascript' });
  const fetcher = vi.fn(async (url) => {
    const entry = pages.get(url.slice(base.length));
    return entry ? new Response(entry.body, { headers: { 'Content-Type': entry.type } }) : new Response('missing', { status: 404 });
  });
  return { pages, fetcher, manifest };
}

describe('hosted deployment verification', () => {
  it('checks the requested release, repository-relative scope and all offline assets', async () => {
    const { fetcher } = fixture();
    const result = await verifyDeployment(base.slice(0, -1), sha, fetcher);
    expect(result).toMatchObject({ url: base, build: sha, precachedAssets: 8 });
    expect(fetcher.mock.calls.some(([url]) => url === `${base}workbox-runtime.js`)).toBe(true);
    expect(fetcher.mock.calls.every(([url]) => url.startsWith(base))).toBe(true);
  });
  it('rejects a stale release rather than validating old cached assets', async () => {
    const { fetcher } = fixture();
    await expect(verifyDeployment(base, 'a'.repeat(40), fetcher)).rejects.toThrow('requested commit');
  });
  it('rejects root-scoped manifests and external asset URLs before fetching them', async () => {
    const { manifest, pages, fetcher } = fixture();
    manifest.scope = '/';
    pages.set('manifest.webmanifest', { body: JSON.stringify(manifest), type: 'application/json' });
    await expect(verifyDeployment(base, sha, fetcher)).rejects.toThrow('scope');
    manifest.scope = './'; manifest.icons[0].src = 'https://elsewhere.test/icon.png';
    pages.set('manifest.webmanifest', { body: JSON.stringify(manifest), type: 'application/json' });
    await expect(verifyDeployment(base, sha, fetcher)).rejects.toThrow('scope');
    expect(fetcher.mock.calls.every(([url]) => url.startsWith(base))).toBe(true);
  });
  it('rejects missing assets and HTML fallback responses served as scripts', async () => {
    const { pages, fetcher } = fixture();
    pages.delete('assets/app.css');
    await expect(verifyDeployment(base, sha, fetcher)).rejects.toThrow('HTTP 404');
    pages.set('assets/app.css', { body: 'styles', type: 'text/css' });
    pages.set('assets/app.js', { body: '<html>fallback</html>', type: 'text/html' });
    await expect(verifyDeployment(base, sha, fetcher)).rejects.toThrow('content type');
  });
  it('requires HTTPS before making any request', async () => {
    const { fetcher } = fixture();
    await expect(verifyDeployment('http://example.github.io/GymTracker/', sha, fetcher)).rejects.toThrow('HTTPS');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
