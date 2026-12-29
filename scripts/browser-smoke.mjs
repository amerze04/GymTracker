import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'vite';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = join(project, '.cache/browser-smoke');
const scratch = await mkdtemp(join(tmpdir(), 'gym-tracker-smoke-'));
const base = '/gym-smoke/';
let served = join(scratch, 'initial');
let chrome;
let socket;
let server;
let session;
let id = 0;
const pending = new Map();
const pageErrors = [];

function command(method, params = {}, target = session) {
  return new Promise((resolveCommand, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => { pending.delete(requestId); reject(new Error(`Timed out: ${method}`)); }, 30000);
    pending.set(requestId, { resolve: resolveCommand, reject, timer });
    socket.send(JSON.stringify({ id: requestId, method, params, ...(target ? { sessionId: target } : {}) }));
  });
}

async function evaluate(fn, arg, booleanResult = false) {
  const invocation = `(${fn.toString()})(${JSON.stringify(arg) ?? ''})`;
  const result = await command('Runtime.evaluate', { expression: booleanResult ? `Promise.resolve(${invocation}).then(Boolean)` : invocation, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

async function waitFor(fn, arg, label = fn.toString(), timeout = 20000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    try { if (await evaluate(fn, arg, true)) return; } catch (error) {
      if (!/context|Cannot find|navigat/i.test(error.message)) throw error;
    }
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function click(name, contains = false) {
  await waitFor(({ name, contains }) => [...document.querySelectorAll('button,a')].some((el) => {
    const label = el.getAttribute('aria-label') ?? el.textContent.trim();
    return el.getClientRects().length && !el.disabled && (contains ? label.includes(name) : label === name);
  }), { name, contains }, name);
  await evaluate(({ name, contains }) => {
    const el = [...document.querySelectorAll('button,a')].find((node) => {
      const label = node.getAttribute('aria-label') ?? node.textContent.trim();
      return node.getClientRects().length && !node.disabled && (contains ? label.includes(name) : label === name);
    });
    el.click();
  }, { name, contains });
}

async function input(label, value) {
  await evaluate(({ label, value }) => {
    const target = [...document.querySelectorAll('label')].find((el) => el.textContent.trim() === label)?.control;
    if (!target) throw new Error(`Input not found: ${label}`);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(target, value);
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.dispatchEvent(new Event('change', { bubbles: true }));
  }, { label, value });
}

async function route(path) {
  await evaluate((path) => { location.hash = path; }, path);
}

async function snapshot() {
  return evaluate(async () => {
    const database = await new Promise((resolve, reject) => { const request = indexedDB.open('gym-tracker'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try {
      const names = ['exercises', 'dayExercises', 'sets', 'bodyWeights', 'settings'];
      const transaction = database.transaction(names, 'readonly');
      const rows = await Promise.all(names.map((name) => new Promise((resolve, reject) => {
        const request = transaction.objectStore(name).getAll(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
      })));
      return Object.fromEntries(names.map((name, index) => [name, rows[index]]));
    } finally { database.close(); }
  });
}

async function screenshot(name) {
  const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(join(output, `${name}.png`), Buffer.from(image.data, 'base64'));
}

try {
  await mkdir(output, { recursive: true });
  await cp(join(project, 'dist'), served, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (!url.pathname.startsWith(base)) { response.writeHead(404).end(); return; }
      const path = resolve(served, decodeURIComponent(url.pathname.slice(base.length)) || 'index.html');
      if (!path.startsWith(served + sep)) { response.writeHead(403).end(); return; }
      const bytes = await readFile(path);
      response.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); response.end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolveServer, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveServer); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const url = origin + base;
  const candidates = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
  let executable;
  for (const path of candidates) { try { await access(path); executable = path; break; } catch {} }
  if (!executable) throw new Error('Chrome is required. Set CHROME_BIN to its executable path.');
  chrome = spawn(executable, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-sync', '--disable-extensions', '--password-store=basic', '--use-mock-keychain', '--remote-debugging-port=0', `--user-data-dir=${join(scratch, 'profile')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolveEndpoint, reject) => {
    let log = '';
    const timer = setTimeout(() => reject(new Error(`Chrome startup timed out: ${log.slice(-2000)}`)), 20000);
    chrome.once('error', reject);
    chrome.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome exited (${code}): ${log.slice(-2000)}`)); });
    chrome.stderr.on('data', (chunk) => { log += chunk.toString(); const match = log.match(/DevTools listening on (ws:\/\/[^\s]+)/); if (match) { clearTimeout(timer); resolveEndpoint(match[1]); } });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolveSocket, reject) => { socket.addEventListener('open', resolveSocket, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      const request = pending.get(message.id); pending.delete(message.id); clearTimeout(request.timer);
      if (message.error) request.reject(new Error(message.error.message)); else request.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') pageErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  });
  const { targetId } = await command('Target.createTarget', { url: 'about:blank' }, null);
  session = (await command('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId;
  await command('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: join(scratch, 'downloads') }, null);
  await command('Page.enable'); await command('Runtime.enable'); await command('Network.enable');
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await command('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__smokeLoad = crypto.randomUUID();' });
  await command('Page.navigate', { url });
  await waitFor(() => document.querySelector('[aria-label="Open menu"]'), undefined, 'home screen');
  assert.equal(await evaluate(async () => (await navigator.serviceWorker.ready).scope), url);
  await waitFor(() => !!navigator.serviceWorker.controller, undefined, 'service worker control');
  await click('Add exercise to this day');
  await waitFor(() => document.querySelector('input[type="search"]'));
  await input('Search exercises', 'Cable Lateral'); await click('Cable Lateral Raise', true);
  await waitFor(() => [...document.querySelectorAll('button')].some((el) => el.textContent === 'Add set'));
  await input('Weight (kg)', '12,5'); await input('Reps', '10'); await click('Add set'); await click('Edit set 1'); await click('Close');
  await route('/body-weight'); await click('Add entry', true);
  await input('Body weight (kg)', '80,5'); await click('Save entry');
  await waitFor(() => !document.querySelector('dialog[open]'));
  await route('/settings'); await click('lb');
  await waitFor(() => document.querySelector('.segmented-control [aria-pressed="true"]')?.textContent === 'lb');
  await evaluate(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false });
    const original = URL.createObjectURL;
    URL.createObjectURL = (file) => { window.__smokeBackup = file; return original.call(URL, file); };
  });
  await click('Export all data'); await click('Download backup');
  await waitFor(() => !!window.__smokeBackup && !document.querySelector('dialog[open]'));
  const backupText = await evaluate(() => window.__smokeBackup.text());
  const backup = JSON.parse(backupText);
  assert.equal(backup.data.sets.length, 1); assert.equal(backup.data.bodyWeights[0].weightKg, 80.5); assert.equal(backup.data.settings[0].unit, 'lb');
  await evaluate((text) => {
    const transfer = new DataTransfer(); transfer.items.add(new File([text], 'backup.json', { type: 'application/json' }));
    const input = document.querySelector('input[type="file"]'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  }, backupText);
  await click('Cancel');
  assert.equal((await snapshot()).sets.length, 1);
  await evaluate((text) => {
    const transfer = new DataTransfer(); transfer.items.add(new File([text], 'backup.json', { type: 'application/json' }));
    const input = document.querySelector('input[type="file"]'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  }, backupText);
  await click('Replace data'); await waitFor(() => document.body.textContent.includes('Backup imported.'));
  console.log('Passed: logging, body weight, units and confirmed JSON export/import under a repository subpath.');

  await command('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  const oldLoad = await evaluate(() => window.__smokeLoad);
  await command('Page.navigate', { url });
  await waitFor((old) => window.__smokeLoad !== old && !!document.querySelector('[aria-label="Open menu"]'), oldLoad, 'offline home reload');
  await click('Cable Lateral Raise', true);
  await click('Progress'); await waitFor(() => !!document.querySelector('.recharts-wrapper'), undefined, 'offline lazy chart');
  await screenshot('progress-light');
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await screenshot('progress-dark');
  await click('Track'); await input('Weight (lb)', '30'); await input('Reps', '8'); await click('Add set'); await click('Edit set 2'); await click('Close');
  const beforeReload = await evaluate(() => window.__smokeLoad);
  await command('Page.reload');
  await waitFor((old) => window.__smokeLoad !== old && !!document.querySelector('[aria-label="Edit set 2"]'), beforeReload, 'offline persisted set');
  assert.equal((await snapshot()).sets.length, 2);
  console.log('Passed: offline navigation, lazy chart loading, logging and persistence after reload.');

  await command('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await input('Weight (lb)', '99');
  const beforeUpdate = await snapshot();
  const next = join(scratch, 'updated');
  await build({ configFile: join(project, 'vite.config.ts'), logLevel: 'silent', plugins: [{ name: 'smoke-update', transformIndexHtml: (html) => html.replace('</head>', '<meta name="smoke-update" content="2"></head>') }], build: { outDir: next, emptyOutDir: true } });
  served = next;
  await evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
  await waitFor(() => document.body.textContent.includes('An app update is ready.'), undefined, 'update prompt');
  assert.equal(await evaluate(() => document.querySelector('meta[name="smoke-update"]')?.content ?? null), null);
  assert.equal(await evaluate(() => [...document.querySelectorAll('label')].find((el) => el.textContent === 'Weight (lb)')?.control.value), '99');
  await click('Review update'); await click('Cancel');
  assert.equal(await evaluate(() => document.querySelector('meta[name="smoke-update"]')?.content ?? null), null);
  const updateLoad = await evaluate(() => window.__smokeLoad);
  await click('Review update'); await click('Reload app');
  await waitFor((old) => window.__smokeLoad !== old && document.querySelector('meta[name="smoke-update"]')?.content === '2' && !!document.querySelector('[aria-label="Edit set 2"]'), updateLoad, 'confirmed update reload', 30000);
  assert.deepEqual(await snapshot(), beforeUpdate);
  assert.equal(pageErrors.length, 0, pageErrors.join('\n'));
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, deviceScaleFactor: 1, mobile: true });
  await route('/'); await click('Open calendar');
  assert(await evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320px layout overflows horizontally');
  await screenshot('calendar-320');
  console.log('Passed: update waits for confirmation and preserves all saved data; 320px calendar fits.');
  await writeFile(join(output, 'results.json'), JSON.stringify({ passed: true, browser: 'Desktop Chrome with narrow viewports; not real iOS', checks: ['subpath', 'logging', 'body-weight', 'units', 'backup', 'offline-reload', 'offline-chart', 'offline-write', 'confirmed-update-retains-data', '320px-layout'], screenshots: ['progress-light.png', 'progress-dark.png', 'calendar-320.png'] }, null, 2));
} catch (error) {
  console.error(error);
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'results.json'), JSON.stringify({ passed: false, error: error.message, stack: error.stack, pageErrors }, null, 2));
  if (socket && session) { try { await screenshot('failure'); } catch {} }
  process.exitCode = 1;
} finally {
  socket?.close();
  for (const request of pending.values()) { clearTimeout(request.timer); request.reject(new Error('Browser test finished.')); }
  chrome?.kill('SIGTERM');
  if (chrome && chrome.exitCode === null) await Promise.race([new Promise((resolveExit) => chrome.once('exit', resolveExit)), delay(3000)]);
  if (server?.listening) await new Promise((resolveServer) => server.close(resolveServer));
  await rm(scratch, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 }).catch(() => {});
}
