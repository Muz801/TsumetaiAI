// A tiny browser driver with no dependencies: it talks to Chrome, Brave or Edge directly.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';

const BIN = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', svg: 'image/svg+xml', png: 'image/png', json: 'application/json' };
export const wait = ms => new Promise(r => setTimeout(r, ms));

export function serve(dir) {
  const root = path.resolve(dir);
  const server = http.createServer((q, s) => {
    let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(root)) return s.writeHead(403).end();
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) return s.writeHead(404).end('not found');
    s.writeHead(200, { 'Content-Type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } })));
}

export async function launch() {
  if (!BIN) throw new Error('No Chrome, Brave or Edge found. Set CHROME to its path.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'check-'));
  const proc = spawn(BIN, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--disable-extensions', 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').includes('\n')); i++) await wait(100);
  const [port, wsPath] = fs.readFileSync(portFile, 'utf8').split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
  let id = 0; const pending = new Map(), listeners = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.x(new Error(d.error.message)) : p.r(d.result); } else listeners.get(d.sessionId)?.(d.method, d.params); };
  const send = (method, params = {}, sessionId) => new Promise((r, x) => { pending.set(++id, { r, x }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  async function open(url, { width = 1440, height = 820, calm = false } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId), problems = [], hosts = new Set(); let bytes = 0;
    listeners.set(sessionId, (m, p) => {
      if (m === 'Runtime.exceptionThrown') problems.push('script error: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text).split('\n')[0]);
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') problems.push('console error: ' + p.args.map(a => a.value ?? a.description).join(' ').slice(0, 160));
      if (m === 'Network.responseReceived') { hosts.add(new URL(p.response.url, url).host); if (p.response.status >= 400 && !p.response.url.endsWith('favicon.ico')) problems.push(`${p.response.status} ${p.response.url}`); }
      if (m === 'Network.loadingFinished') bytes += p.encodedDataLength;
    });
    await Promise.all([s('Page.enable'), s('Runtime.enable'), s('Network.enable')]);
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
    if (calm) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await s('Page.navigate', { url });
    const run = async code => { const r = await s('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    for (let i = 0; i < 80 && await run('return document.readyState').catch(() => '') !== 'complete'; i++) await wait(100);
    await run('await Promise.race([document.fonts.ready, new Promise(r=>setTimeout(r,3000))]); document.documentElement.style.scrollBehavior="auto"');
    return { run, problems, hosts, bytes: () => bytes, shot: async (file, quality = 80) => fs.writeFileSync(file, Buffer.from((await s('Page.captureScreenshot', { format: 'webp', quality })).data, 'base64')), close: () => send('Target.closeTarget', { targetId }) };
  }
  return { open, close: async () => { await send('Browser.close').catch(() => {}); proc.kill(); await wait(300); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } };
}
