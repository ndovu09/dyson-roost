// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, parseRepo, plan, CHECKS, CATEGORIES, isExpired } from '../site/engine.js';
import { badgeSVG, sealSVG } from '../site/badge.js';
import { UI, CATS, CHECK_TEXT, REFS, LANGS } from '../site/i18n.js';
import { mockForge, mockNet, GOOD_FILES } from './mock.mjs';

const NOW = '2026-12-18T09:00:00Z';
const run = (o = {}) => check(`https://${o.kind === 'github' ? 'github.com' : 'codeberg.org'}/example/garden-diary`, { fetch: mockForge(o), now: NOW, net: mockNet(o.net) });

test('parses repository addresses', () => {
  assert.deepEqual(parseRepo('https://codeberg.org/ndovu09/dyson-nestbox'), { host: 'codeberg.org', owner: 'ndovu09', repo: 'dyson-nestbox', kind: 'forgejo' });
  assert.equal(parseRepo('https://github.com/a/b.git').repo, 'b');
  assert.equal(parseRepo('codeberg:a/b').host, 'codeberg.org');
  assert.equal(parseRepo('a/b').host, 'github.com');
  assert.equal(parseRepo('codeberg.org/ndovu09/dyson-nestbox').repo, 'dyson-nestbox');
  assert.throws(() => parseRepo('http://github.com/a/b'));
  assert.throws(() => parseRepo('https://github.com/a'));
});

for (const kind of ['forgejo', 'github']) {
  test(`a well-kept ${kind} project earns platinum`, async () => {
    const r = await run({ kind, ext: { dpg: true } });
    const failed = r.results.filter(x => x.status !== 'pass' && x.status !== 'na').map(x => `${x.id}:${x.status}`);
    assert.equal(r.tier, 'platinum', `score ${r.score}, floor ${r.floor}, not passed: ${failed}`);
    assert.equal(r.provisional, false);
    assert.ok(r.links.some(l => l.id === 'observatory'));
  });
}

test('a repository younger than 90 days gets no badge', async () => {
  const r = await run({ ageDays: 60 });
  assert.equal(r.tier, 'working');
  assert.equal(r.reason, 'too-new');
});

test('an inactive repository gets no badge', async () => {
  const r = await run({ weeks: 2 });
  assert.equal(r.reason, 'inactive');
});

test('a committed .env file fails a required check', async () => {
  const r = await run({ files: { ...GOOD_FILES, '.env': 'X=1' } });
  assert.equal(r.tier, 'working');
  assert.deepEqual(r.mustFailed, ['noSecrets']);
});

test('.env.example and test fixtures are fine', async () => {
  const r = await run({ files: { ...GOOD_FILES, '.env.example': 'X=', 'tests/fixtures/key.pem': '' } });
  assert.equal(r.results.find(x => x.id === 'noSecrets').status, 'pass');
});

test('a token in a workflow is caught', async () => {
  const files = { ...GOOD_FILES, '.forgejo/workflows/ci.yml': GOOD_FILES['.forgejo/workflows/ci.yml'] + 'env:\n  T: ghp_' + 'a'.repeat(36) + '\n' };
  const r = await run({ files });
  assert.ok(r.mustFailed.includes('noTokens'));
});

test('missing privacy notice is required unless declared', async () => {
  const files = { ...GOOD_FILES }; delete files['PRIVACY.md'];
  assert.ok((await run({ files })).mustFailed.includes('privacy'));
  files['roost.json'] = '{"personalData": false, "website": "https://garden.example.org"}';
  const r = await run({ files });
  assert.equal(r.results.find(x => x.id === 'privacy').status, 'pass');
  assert.equal(r.results.find(x => x.id === 'basis').status, 'na');
});

test('website checks are pending when the site cannot be read', async () => {
  const r = await run({ site: null });
  assert.equal(r.provisional, true);
  assert.equal(r.results.find(x => x.id === 'hsts').status, 'unknown');
  assert.equal(r.categories.find(c => c.id === 'web').score, null);
});

test('weak headers lower the website score', async () => {
  const r = await run({ net: { ipv6: false, dnssec: false, caa: false, tls13: false }, site: { headers: {}, html: '<html><script src="https://www.googletagmanager.com/gtag/js"></script><link href="https://fonts.googleapis.com/css2">' } });
  assert.equal(r.results.find(x => x.id === 'hsts').status, 'fail');
  assert.equal(r.results.find(x => x.id === 'noTrackers').status, 'fail');
  assert.equal(r.results.find(x => x.id === 'noThirdParty').status, 'fail');
  assert.ok(r.categories.find(c => c.id === 'web').score < 40);
});

test('badges expire', async () => {
  const r = await run();
  assert.equal(isExpired(r, new Date('2027-01-10')), false);
  assert.equal(isExpired(r, new Date('2027-01-30')), true);
});

test('badge and seal SVGs are well formed in every language', () => {
  for (const lang of LANGS) for (const tier of ['gold', 'silver', 'bronze', 'none']) {
    for (const svg of [badgeSVG({ tier, score: 91, checkedAt: NOW }, lang), sealSVG({ tier, score: 91, checkedAt: NOW, expired: true }, lang)]) {
      assert.match(svg, /^<svg [^>]*role="img"[^>]*aria-label="[^"]+"/);
      assert.equal((svg.match(/<svg/g) || []).length, (svg.match(/<\/svg>/g) || []).length);
      assert.doesNotMatch(svg, /undefined|NaN/);
    }
  }
});

test('every check and category has text in all four languages and a reference', () => {
  const uiKeys = Object.keys(UI.en);
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(UI[l]).sort(), uiKeys.slice().sort(), `UI keys in ${l}`);
    for (const c of CATEGORIES.concat({ id: 'gate' })) assert.ok(CATS[c.id][l], `category ${c.id} ${l}`);
    for (const c of CHECKS) {
      assert.ok(CHECK_TEXT[c.id] && CHECK_TEXT[c.id][l] && CHECK_TEXT[c.id][l].length === 2, `check ${c.id} ${l}`);
    }
  }
  for (const c of CHECKS) assert.ok(REFS[c.id], `ref ${c.id}`);
  assert.equal(new Set(CHECKS.map(c => c.id)).size, CHECKS.length);
});

test('one failed check stops platinum but not gold', async () => {
  const r = await run({ ext: { dpg: true }, net: { ipv6: false } });
  assert.equal(r.results.find(x => x.id === 'ipv6').status, 'fail');
  assert.equal(r.tier, 'gold');
  const p = plan(r);
  assert.equal(p.next, 'platinum');
  assert.ok(p.needs.noFail);
  assert.deepEqual(p.steps.filter(s => s.needed).map(s => s.id), ['ipv6']);
});

test('services that are down never lower the score', async () => {
  const up = await run({ ext: { dpg: true } });
  const down = await run({ ext: { down: true } });
  assert.equal(down.results.find(x => x.id === 'scorecardScore').status, 'na');
  assert.equal(down.results.find(x => x.id === 'observatory').status, 'unknown');
  assert.equal(down.provisional, true);
  assert.notEqual(down.tier, 'platinum');
  assert.ok(down.score >= up.score - 3);
});

test('Codeberg projects use their GitHub mirror for Scorecard', async () => {
  const files = { ...GOOD_FILES, 'roost.json': '{"website":"https://garden.example.org","mirror":"https://github.com/example/garden-diary"}' };
  const r = await run({ files, ext: { scorecard: 4.1 } });
  assert.equal(r.results.find(x => x.id === 'scorecardScore').status, 'fail');
  assert.ok(r.links.find(l => l.id === 'scorecard').url.endsWith('uri=github.com/example/garden-diary'));
});

test('a DPG application number counts as partly done', async () => {
  const files = { ...GOOD_FILES, 'roost.json': '{"website":"https://garden.example.org","dpgApplication":"GID0094906"}' };
  const r = await run({ files });
  assert.equal(r.results.find(x => x.id === 'dpgListed').status, 'partial');
});

test('the plan for a young project says when to come back and what to do meanwhile', async () => {
  const files = { ...GOOD_FILES }; delete files['SECURITY.md'];
  const r = await run({ ageDays: 30, files });
  const p = plan(r);
  assert.equal(p.next, 'bronze');
  assert.equal(p.wait[0].id, 'age');
  assert.equal(p.wait[0].date.slice(0, 10), '2027-02-16');
  assert.equal(p.steps[0].id, 'secPolicy');
  assert.ok(p.steps[0].must && p.steps[0].needed);
});

test('the plan marks the shortest path to the next level', async () => {
  const files = { ...GOOD_FILES }; delete files['PRIVACY.md']; delete files['docs/accessibility.md']; delete files['CONTRIBUTING.md'];
  const r = await run({ files, site: { headers: {}, html: '<html lang="en">' } });
  const p = plan(r);
  const needed = p.steps.filter(s => s.needed);
  assert.ok(needed.length > 0 && needed.length < p.steps.length);
  assert.ok(p.reachable);
  for (const s of p.steps) assert.ok(s.gain >= 0);
});
