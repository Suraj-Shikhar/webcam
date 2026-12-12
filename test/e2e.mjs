import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';

// End-to-end: phone + computer in isolated browser contexts with a fake camera, through the real public Nostr relays. Needs Chrome + internet.
const root = fileURLToPath(new URL('..', import.meta.url));
const srv = http.createServer((req, res) => {
  const f = path.join(root, new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => e ? (res.writeHead(404), res.end()) : (res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }), res.end(d)));
}).listen(8765);
const url = process.env.URL || 'http://localhost:8765/'; // e.g. URL=https://webcam-five-rust.vercel.app/ npm test

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const ctx = async () => { const c = await browser.newContext(); await c.grantPermissions(['camera', 'clipboard-read', 'clipboard-write'], { origin: url }); return c; };
const live = (page, sel) => page.waitForFunction(s => { const v = document.querySelector(s); return v.videoWidth > 0 && !v.paused; }, sel, { timeout: 60000 });
const t0 = Date.now(); const log = m => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', m);

const phone = await (await ctx()).newPage();
await phone.goto(url); await phone.click('[data-role=cam]');
const pc = await (await ctx()).newPage();
await pc.goto(url); await pc.click('[data-role=pc]');

await live(pc, '#preview'); log('1. auto-discovery + stream: PASS');
const link = await pc.inputValue('#obs-link'); assert.match(link, /\?phone=[a-z2-9]{16}$/); log('   OBS link ' + link);
assert.match(await phone.textContent('#cam-status'), /Streaming/);
assert.equal(await phone.isHidden('#cam-code-row'), true); log('   phone code hidden after pairing');

await pc.close();
await phone.waitForFunction(() => /Waiting/.test(document.querySelector('#cam-status').textContent), null, { timeout: 60000 });
log('2. camera stops when computer leaves: PASS');

const obs = await (await ctx()).newPage();
await obs.goto(link); await live(obs, '#view'); log('3. OBS link (fresh storage) streams: PASS');

await phone.reload(); log('   phone reloaded…');
await obs.waitForFunction(() => !document.querySelector('#view').srcObject?.active || document.querySelector('#view').srcObject.getVideoTracks()[0].readyState === 'ended', null, { timeout: 60000 }).catch(() => {});
await phone.waitForFunction(() => /Streaming/.test(document.querySelector('#cam-status').textContent), null, { timeout: 60000 });
await live(obs, '#view'); log('4. auto-reconnect after phone reload: PASS');

const intruder = await (await ctx()).newPage();
await intruder.goto(url); await intruder.click('[data-role=pc]');
await intruder.waitForTimeout(20000);
assert.equal(await intruder.evaluate(() => document.querySelector('#preview').videoWidth), 0); log('5. second computer on same network cannot grab the paired phone: PASS');

await browser.close(); srv.close();
