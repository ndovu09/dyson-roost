// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRoost } from '../server/roost.mjs';
import { mockForge, mockNet, GOOD_FILES } from './mock.mjs';

let clock = new Date('2026-12-18T09:00:00Z');
const garden = mockForge({ now: clock.toISOString(), ext: { dpg: true } });
const quiet = mockForge({ now: clock.toISOString(), repo: 'quiet', files: { ...GOOD_FILES, 'roost.json': '{"optOut": true}' } });
const fetch = (url, init) => (String(url).includes('/quiet') ? quiet : garden)(url, init);
const ADMIN = 'a'.repeat(32);
let dir, roost, base;
const lookup = async host => [{ address: host.endsWith('.internal-test') ? '10.0.0.5' : '93.184.215.14', family: 4 }];
const make = () => createRoost({ dataDir: dir, fetch, lookup, net: mockNet(), now: () => clock, tickMs: 0, adminToken: ADMIN, publicUrl: 'https://roost.example.lu' });
const api = (path, init = {}) => globalThis.fetch(base + path, init);
const add = url => api('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'roost-'));
  roost = make();
  await roost.start();
  await new Promise(r => roost.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${roost.server.address().port}`;
});
after(async () => { await roost.stop(); await rm(dir, { recursive: true, force: true }); });

test('pages are served with a strict CSP that allows only their own inline scripts', async () => {
  const r = await api('/r/codeberg.org/example/garden-diary');
  assert.equal(r.status, 200);
  const csp = r.headers.get('content-security-policy');
  assert.match(csp, /script-src 'self' 'sha256-/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
  const html = await r.text();
  assert.match(html, /<base href="\/">/);
  assert.match(html, /content="https:\/\/roost\.example\.lu\/"/);
  assert.equal((await api('/../package.json')).status, 404);
  assert.equal((await api('/.htaccess')).status, 404);
});

test('a project added on the site is checked and its badge goes live', async () => {
  assert.equal((await api('/api/projects', { method: 'POST', body: '{"url":"x"}' })).status, 415);
  const r = await add('https://codeberg.org/example/garden-diary');
  assert.equal(r.status, 202);
  await roost.idle();
  const j = await (await api('/api/projects/codeberg.org/example/garden-diary')).json();
  assert.equal(j.report.tier, 'platinum');
  assert.equal(j.history.length, 1);
  assert.match(j.report.code, /^[0-9a-f]{16}$/);
  const b = await api('/badge/codeberg.org/example/garden-diary.svg?lang=fr');
  assert.equal(b.headers.get('content-type'), 'image/svg+xml; charset=utf-8');
  assert.equal(b.headers.get('cross-origin-resource-policy'), 'cross-origin');
  const svg = await b.text();
  assert.match(svg, /platine/);
  assert.equal((await api('/badge/codeberg.org/example/garden-diary.svg?lang=fr', { headers: { 'If-None-Match': b.headers.get('etag') } })).status, 304);
  assert.match(await (await api('/badge/codeberg.org/example/garden-diary.svg?style=seal')).text(), /platinum/);
  assert.equal((await add('codeberg.org/example/garden-diary')).status, 200);
});

test('unknown projects get a "not listed" badge', async () => {
  assert.match(await (await api('/badge/github.com/nobody/nothing.svg')).text(), /not listed/);
  assert.equal((await api('/api/projects/github.com/nobody/nothing')).status, 404);
});

test('rechecks are limited to one an hour, through the button or the webhook', async () => {
  const r = await api('/api/projects/codeberg.org/example/garden-diary/recheck', { method: 'POST' });
  assert.equal(r.status, 429);
  assert.ok((await r.json()).retryAfter > 0);
  clock = new Date(clock.getTime() + 2 * 3600000);
  assert.equal((await api('/api/hook/codeberg.org/example/garden-diary', { method: 'POST', body: '{}' })).status, 202);
  await roost.idle();
  const j = await (await api('/api/projects/codeberg.org/example/garden-diary')).json();
  assert.equal(j.history.length, 2);
});

test('every project is checked again within 7 days, by itself', async () => {
  const before = await (await api('/api/projects/codeberg.org/example/garden-diary')).json();
  const gap = new Date(before.project.nextCheck) - new Date(before.project.lastCheck);
  assert.ok(gap <= 7 * 86400000 && gap >= 6 * 86400000, `gap ${gap / 3600000} h`);
  clock = new Date(new Date(before.project.nextCheck).getTime() + 60000);
  roost.tick();
  await roost.idle();
  const afterJ = await (await api('/api/projects/codeberg.org/example/garden-diary')).json();
  assert.equal(afterJ.history.length, 3);
});

test('projects stay added after a restart', async () => {
  const again = make();
  await again.start();
  assert.ok(again.projects.has('codeberg.org/example/garden-diary'));
  await again.stop().catch(() => {});
});

test('a badge expires when checks stop succeeding', async () => {
  clock = new Date(clock.getTime() + 40 * 86400000);
  assert.match(await (await api('/badge/codeberg.org/example/garden-diary.svg')).text(), /expired/);
});

test('missing repositories are not kept, and projects can opt out', async () => {
  await add('https://codeberg.org/example/does-not-exist');
  await add('https://codeberg.org/example/quiet');
  await roost.idle();
  const list = await (await api('/api/projects')).json();
  assert.deepEqual(list.map(p => p.key), ['codeberg.org/example/garden-diary']);
});

test('only the admin can remove a project', async () => {
  const k = '/api/projects/codeberg.org/example/garden-diary';
  assert.equal((await api(k, { method: 'DELETE' })).status, 401);
  assert.equal((await api(k, { method: 'DELETE', headers: { Authorization: 'Bearer ' + ADMIN } })).status, 204);
  assert.equal((await api(k)).status, 404);
});

test('adding is rate-limited per visitor', async () => {
  let last;
  for (let i = 0; i < 12; i++) last = await add(`https://codeberg.org/example/x${i}`);
  assert.equal(last.status, 429);
  await roost.idle();
});

test('pages and scripts are revalidated, so an update reaches browsers at once', async () => {
  for (const p of ['/', '/app.js', '/engine.js']) {
    const r = await api(p);
    assert.equal(r.status, 200, p);
    assert.equal(r.headers.get('cache-control'), 'no-cache', p);
    const etag = r.headers.get('etag');
    assert.match(etag, /^"[0-9a-f]{20}"$/, p);
    assert.equal((await api(p, { headers: { 'If-None-Match': etag } })).status, 304, p);
  }
});
