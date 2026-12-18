// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, plan } from '../site/engine.js';
import { checkInstall, parseHost, publicSite, SITE_CHECKS } from '../site/sitecheck.js';
import { isPrivateAddress, guardFetch } from '../server/guard.mjs';
import { createRoost } from '../server/roost.mjs';
import { CHECK_TEXT, REFS, CATS, LANGS } from '../site/i18n.js';
import { mockForge, mockNet, mockSchool } from './mock.mjs';

const NOW = '2026-12-18T09:00:00Z';
const project = await check('https://codeberg.org/example/garden-diary', { fetch: mockForge({ now: NOW, ext: { dpg: true } }), now: NOW, net: mockNet() });
const both = school => async (url, init) => (await school(url, init)) || mockForge({ now: NOW })(url, init);
const run = (o = {}, extra = {}) => checkInstall(o.host || 'ecole.schoul.lu', { fetch: both(mockSchool(o)), now: NOW, net: mockNet(o.net), projectReport: project, ...extra });

test('school server addresses: public host names only', () => {
  assert.equal(parseHost('https://Ecole.Schoul.lu/path'), 'ecole.schoul.lu');
  assert.equal(parseHost('nestbox.ecole.lu'), 'nestbox.ecole.lu');
  for (const bad of ['http://10.0.0.1', '127.0.0.1', 'localhost', 'server', 'ecole.lu:8443', 'nas.local', 'x.internal', 'user@ecole.lu', '']) assert.throws(() => parseHost(bad), bad);
});

test('a well-run school server earns gold or platinum, and its code result comes from the project', async () => {
  const r = await run();
  const notPass = r.results.filter(x => x.status !== 'pass' && x.status !== 'na').map(x => `${x.id}:${x.status}:${x.detail}`);
  assert.ok(['gold', 'platinum'].includes(r.tier), `${r.tier} ${r.score} ${notPass}`);
  assert.equal(r.results.find(x => x.id === 'projectCode').status, 'pass');
  assert.equal(r.results.find(x => x.id === 'versionCurrent').status, 'pass');
  assert.equal(r.project, 'codeberg.org/example/garden-diary');
  assert.equal(r.latest, 'v1.4.0');
});

test('without consent nothing counts', async () => {
  const r = await run({ consent: null });
  assert.equal(r.tier, 'working');
  assert.equal(r.reason, 'no-consent');
  const r2 = await run({ consent: { consent: false, project: 'https://codeberg.org/example/garden-diary' } });
  assert.equal(r2.reason, 'no-consent');
});

test('an old version: partly done for 30 days after a release, missing after that', async () => {
  const fresh = await run({ version: '1.3.2' });
  assert.equal(fresh.results.find(x => x.id === 'versionCurrent').status, 'partial');
  const oldProject = { ...project, latestRelease: { tag: 'v1.4.0', date: '2026-10-01T00:00:00Z' } };
  const stale = await run({ version: '1.3.2' }, { projectReport: oldProject });
  assert.equal(stale.results.find(x => x.id === 'versionCurrent').status, 'fail');
  assert.equal(stale.results.find(x => x.id === 'versionCurrent').detail, '1.3.2 → v1.4.0');
});

test('missing notices are required; weak headers lower the server area', async () => {
  const r = await run({ privacy: '', legal: '' });
  assert.deepEqual(r.mustFailed.sort(), ['siteLegal', 'sitePrivacy']);
  const weak = await run({ headers: {}, net: { dnssec: false, ipv6: false } });
  assert.ok(weak.categories.find(c => c.id === 'sweb').score < 50);
  const p = plan(weak);
  assert.ok(p.steps.some(s => s.id === 'hsts'));
});

test('notice addresses on another host are ignored', async () => {
  const r = await run({ consent: { consent: true, project: 'https://codeberg.org/example/garden-diary', version: '1.4.0', privacyUrl: 'https://evil.example.net/p', legalUrl: '/legal' } });
  assert.equal(r.results.find(x => x.id === 'sitePrivacy').detail, 'no address');
});

test('the public view shows the level only', async () => {
  const r = await run();
  const pub = publicSite(r, new Date(NOW));
  assert.deepEqual(Object.keys(pub).sort(), ['checkedAt', 'expires', 'host', 'kind', 'listed', 'project', 'tier']);
  assert.equal(publicSite(r, new Date('2027-03-01')).tier, 'expired');
});

test('the guard refuses private and local addresses, also after a redirect', async () => {
  for (const a of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '0.0.0.0']) assert.ok(isPrivateAddress(a), a);
  for (const a of ['93.184.215.14', '2a00:1450:4001::1']) assert.ok(!isPrivateAddress(a), a);
  const lookup = async h => [{ address: h === 'inside.schoul.lu' ? '10.0.0.7' : '93.184.215.14' }];
  const inner = async url => ({ status: url.includes('jump') ? 302 : 200, ok: !url.includes('jump'), headers: { get: k => (k === 'location' && url.includes('jump') ? 'https://inside.schoul.lu/admin' : null) } });
  const f = guardFetch(inner, lookup);
  await assert.rejects(f('https://inside.schoul.lu/'), /blocked-address/);
  await assert.rejects(f('https://ecole.schoul.lu/jump'), /blocked-address/);
  await assert.rejects(f('https://ecole.schoul.lu:8443/'), /blocked-port/);
  await assert.rejects(f('file:///etc/passwd'), /blocked-scheme/);
  assert.equal((await f('https://ecole.schoul.lu/')).status, 200);
});

test('every site check and area has text in four languages and a source', () => {
  for (const c of SITE_CHECKS) { assert.ok(REFS[c.id], c.id); for (const l of LANGS) assert.equal(CHECK_TEXT[c.id][l].length, 2, `${c.id} ${l}`); }
  for (const id of ['sweb', 'snet', 'slegal', 'sup', 'scode']) for (const l of LANGS) assert.ok(CATS[id][l]);
});

// ---------------------------------------------------------------- the service
let dir, roost, base, schoolOpts = {};
const KEY = 'k'.repeat(40), KEY_HASH = createHash('sha256').update(KEY).digest('hex');
let clock = new Date(NOW);
const garden = mockForge({ now: NOW, ext: { dpg: true } });
const fetchAll = async (url, init) => (await mockSchool({ keyHash: KEY_HASH, ...schoolOpts })(url, init)) || (await mockSchool({ host: 'quiet.schoul.lu', consent: null })(url, init)) || garden(url, init);
const api = (p, init) => globalThis.fetch(base + p, init);
const add = url => api('/api/sites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'roost-site-'));
  roost = createRoost({ dataDir: dir, fetch: fetchAll, lookup: async () => [{ address: '93.184.215.14' }], net: mockNet(), now: () => clock, tickMs: 0, publicUrl: 'https://roost.example.lu' });
  await roost.start();
  await new Promise(r => roost.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${roost.server.address().port}`;
});
after(async () => { await roost.stop(); await rm(dir, { recursive: true, force: true }); });

test('a server without the consent file is refused and nothing is stored', async () => {
  const r = await add('quiet.schoul.lu');
  assert.equal(r.status, 422);
  assert.equal((await api('/api/sites/quiet.schoul.lu')).status, 404);
});

test('a consenting server is checked; the public sees the level, the key holder the details', async () => {
  assert.equal((await add('https://ecole.schoul.lu/')).status, 202);
  await roost.idle();   // the server, then the project it names (added automatically)
  await (await api('/api/sites/ecole.schoul.lu/recheck', { method: 'POST' })).text();
  clock = new Date(clock.getTime() + 2 * 3600000);
  await api('/api/sites/ecole.schoul.lu/recheck', { method: 'POST' });
  await roost.idle();
  const pub = await (await api('/api/sites/ecole.schoul.lu')).json();
  assert.ok(['gold', 'platinum'].includes(pub.public.tier), JSON.stringify(pub));
  assert.equal(pub.public.score, undefined);
  assert.equal(JSON.stringify(pub).includes('results'), false);
  assert.equal((await api('/api/sites/ecole.schoul.lu/details')).status, 401);
  assert.equal((await api('/api/sites/ecole.schoul.lu/details', { headers: { Authorization: 'Bearer ' + 'x'.repeat(40) } })).status, 403);
  const d = await (await api('/api/sites/ecole.schoul.lu/details', { headers: { Authorization: 'Bearer ' + KEY } })).json();
  assert.ok(d.report.results.length > 10);
  assert.equal(d.report.kind, 'site');
  const svg = await (await api('/badge/site/ecole.schoul.lu.svg?lang=de')).text();
  assert.match(svg, /Server/);
  assert.doesNotMatch(svg.match(/aria-label="([^"]*)"/)[1], / \d{2}( |$)/);
  assert.match(await (await api('/s/ecole.schoul.lu')).text(), /<base href="\/">/);
});

test('servers are unlisted unless they ask to be listed', async () => {
  assert.deepEqual(await (await api('/api/sites')).json(), []);
  schoolOpts = { listed: true };
  clock = new Date(clock.getTime() + 2 * 3600000);
  await api('/api/sites/ecole.schoul.lu/recheck', { method: 'POST' });
  await roost.idle();
  const list = await (await api('/api/sites')).json();
  assert.equal(list.length, 1);
  assert.equal(list[0].host, 'ecole.schoul.lu');
  assert.equal(list[0].score, undefined);
});

test('each server is rechecked within 7 days, and leaves when its consent file goes', async () => {
  const s = roost.sites.get('ecole.schoul.lu');
  const gap = new Date(s.nextCheck) - new Date(s.lastCheck);
  assert.ok(gap <= 7 * 86400000 && gap >= 6 * 86400000);
  schoolOpts = { consent: null };
  clock = new Date(new Date(s.nextCheck).getTime() + 60000);
  roost.tick();
  await roost.idle();
  assert.equal((await api('/api/sites/ecole.schoul.lu')).status, 404);
  assert.match(await (await api('/badge/site/ecole.schoul.lu.svg')).text(), /not listed/);
});
