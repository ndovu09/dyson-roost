// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Country profiles (0.4.0): which national rules a project and a school's server are checked against.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check } from '../site/engine.js';
import { checkInstall } from '../site/sitecheck.js';
import { COUNTRIES, COUNTRY_CODES, countriesOf, countryOf, nationalLangs, extraLangs, needsLegalNotice, authoritiesNamed, anyEU } from '../site/countries.js';
import { UI, LANGS } from '../site/i18n.js';
import { mockForge, mockNet, mockSchool, GOOD_FILES } from './mock.mjs';

const NOW = '2026-12-18T09:00:00Z';
const run = (files) => check('https://codeberg.org/example/garden-diary', { fetch: mockForge({ files }), now: NOW, net: mockNet() });
const res = (r, id) => r.results.find(x => x.id === id);
const withRoost = (decl, more = {}) => ({ ...GOOD_FILES, 'roost.json': JSON.stringify({ website: 'https://garden.example.org', ...decl }), ...more });

test('0.4.0: the country profiles and what roost.json may say', () => {
  assert.deepEqual(COUNTRY_CODES, ['LU', 'FR', 'DE', 'GB', 'GM', 'XX']);
  assert.deepEqual(countriesOf({}), ['LU'], 'Luxembourg when nothing is said, as before 0.4.0');
  assert.deepEqual(countriesOf({ country: 'gm' }), ['GM']);
  assert.deepEqual(countriesOf({ countries: ['LU', 'GM', 'GM', 'US', 42, null] }), ['LU', 'GM']);
  assert.deepEqual(countriesOf({ countries: ['US'] }), ['LU'], 'unknown codes only: the default');
  assert.deepEqual(countriesOf({ countries: 'LU' }), ['LU']);
  assert.equal(countryOf({ country: 'GB' }), 'GB');
  assert.equal(countryOf(null), 'LU');
  assert.equal(countriesOf({ countries: ['constructor', '__proto__', 'toString'] })[0], 'LU');
  assert.deepEqual(nationalLangs(['LU', 'GB', 'GM']), ['fr', 'de']);
  assert.deepEqual(nationalLangs(['GM']), []);
  assert.deepEqual(extraLangs(['LU', 'FR']), ['lb']);
  assert.equal(needsLegalNotice(['GM']), false);
  assert.equal(needsLegalNotice(['GM', 'DE']), true);
  assert.equal(anyEU(['GB', 'GM']), false);
  assert.deepEqual(authoritiesNamed(['LU', 'FR', 'GM', 'XX'], 'Complaints: CNPD, or the Information Commission of The Gambia.'), { named: ['LU', 'GM'], missing: ['FR'] });
  assert.ok(COUNTRIES.DE.authority.test('Landesbeauftragte für Datenschutz und Informationsfreiheit'));
  assert.ok(COUNTRIES.GB.authority.test('the Information Commissioner’s Office (ICO)'));
  assert.ok(!COUNTRIES.GB.authority.test('PICO'), 'whole words only');
  for (const l of LANGS) for (const c of COUNTRY_CODES) assert.ok(UI[l].countryNames[c], `${l} ${c}`);
});

test('0.4.0: a project without countries is checked as before (Luxembourg)', async () => {
  const r = await run(GOOD_FILES);
  assert.deepEqual(r.countries, ['LU']);
  assert.equal(r.eu, true);
  assert.equal(res(r, 'legalNotice').status, 'pass');
  assert.equal(res(r, 'natAuthority').status, 'pass', 'the sample privacy notice names the CNPD');
  assert.equal(res(r, 'langNational').status, 'pass');
  assert.equal(res(r, 'langExtra').status, 'pass');
  assert.ok(r.categories.some(c => c.id === 'nat') && !r.categories.some(c => c.id === 'lux'));
});

test('0.4.0: a project for The Gambia and the UK', async () => {
  const privacy = GOOD_FILES['PRIVACY.md'].replace(/CNPD|Commission nationale pour la protection des donn\w*/g, 'Information Commission');
  const r = await run(withRoost({ countries: ['GM', 'GB'] }, { 'PRIVACY.md': privacy }));
  assert.deepEqual(r.countries, ['GM', 'GB']);
  assert.equal(r.eu, false);
  assert.equal(res(r, 'legalNotice').status, 'pass', 'the UK asks for one');
  assert.equal(res(r, 'natAuthority').status, 'partial', 'the Gambian authority is named, the ICO is not');
  assert.equal(res(r, 'natAuthority').detail, 'GB');
  assert.equal(res(r, 'langNational').status, 'na', 'English is enough in both');
  assert.equal(res(r, 'langExtra').status, 'na');
  // The Gambia alone: no legal notice is required
  const gm = await run(withRoost({ countries: ['GM'] }, { 'PRIVACY.md': privacy, 'docs/legal-notice.md': undefined }));
  assert.equal(res(gm, 'legalNotice').status, 'na');
  assert.equal(res(gm, 'natAuthority').status, 'pass');
  // Another country: no national checks at all, the area drops out of the score
  const xx = await run(withRoost({ countries: ['XX'] }));
  assert.ok(['legalNotice', 'natAuthority', 'langNational', 'langExtra'].every(id => res(xx, id).status === 'na'));
  assert.equal(xx.categories.find(c => c.id === 'nat').score, null);
});

test('0.4.0: a project for France and Germany needs both languages and both authorities', async () => {
  const r = await run(withRoost({ countries: ['FR', 'DE'] }));
  assert.equal(res(r, 'natAuthority').status, 'partial', 'the sample names only the CNPD: people can complain, but not to the French or German body');
  assert.equal(res(r, 'natAuthority').detail, 'FR, DE');
  const none = await run(withRoost({ countries: ['FR'] }, { 'PRIVACY.md': GOOD_FILES['PRIVACY.md'].replace(/CNPD|Commission nationale pour la protection des donn\w*|supervisory authority|complain\w*/gi, '') }));
  assert.equal(res(none, 'natAuthority').status, 'fail', 'no authority at all');
  assert.equal(res(r, 'langNational').status, 'pass', 'fr and de are there');
  assert.equal(res(r, 'langExtra').status, 'na', 'Luxembourgish is only asked of Luxembourg');
});

test('0.4.0: a school server in The Gambia', async () => {
  const school = (o) => checkInstall('school.example.gm', { fetch: mockSchool({ host: 'school.example.gm', ...o }), now: NOW, net: mockNet(), projectReport: null });
  const consent = { consent: true, project: 'https://codeberg.org/example/garden-diary', version: '1.4.0', privacyUrl: '/privacy', country: 'GM' };
  const privacy = '<h1>Privacy</h1><p>Controller: Lower Basic School. Legal basis: public task. Retention: 2 years. Right of access and erasure. Complaints to the Information Commission.</p>';
  const r = await school({ consent, privacy });
  assert.equal(r.country, 'GM');
  assert.equal(r.results.find(x => x.id === 'sitePrivacy').status, 'pass');
  assert.equal(r.results.find(x => x.id === 'sitePrivacy').detail, '5/5', 'the Gambian authority counts');
  assert.equal(r.results.find(x => x.id === 'siteLegal').status, 'na', 'no legal notice required, none given');
  assert.ok(!r.mustFailed.includes('siteLegal'));
  // Given anyway, it is checked; a P.O. box counts as an address
  const withLegal = await school({ consent: { ...consent, legalUrl: '/legal' }, privacy, legal: '<p>Lower Basic School, P.O. Box 123, Banjul. info@school.example.gm. Hosting: own server.</p>' });
  assert.equal(withLegal.results.find(x => x.id === 'siteLegal').status, 'pass');
  // A UK postcode counts too; and without a country, Luxembourg as before
  const uk = await school({ consent: { ...consent, country: 'GB', legalUrl: '/legal' }, privacy: privacy.replace('Information Commission', 'ICO'), legal: '<p>School, 10 Downing Street, London SW1A 2AA. info@school.uk. Host: Example Ltd.</p>' });
  assert.equal(uk.results.find(x => x.id === 'siteLegal').status, 'pass');
  assert.equal(uk.results.find(x => x.id === 'sitePrivacy').detail, '5/5');
  const lu = await school({ consent: { ...consent, country: undefined } });
  assert.equal(lu.country, 'LU');
  assert.equal(lu.results.find(x => x.id === 'siteLegal').status, 'fail', 'Luxembourg asks for a legal notice and none is given');
});
