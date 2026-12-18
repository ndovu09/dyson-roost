// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
// Builds site/reports/sample.json: a report for a made-up repository, shown on the site as a labelled example.
import { writeFile, mkdir } from 'node:fs/promises';
import { check } from '../site/engine.js';
import { mockForge, mockNet, GOOD_FILES, GOOD_SITE } from '../tests/mock.mjs';

const files = { ...GOOD_FILES };
delete files['CODE_OF_CONDUCT.md']; delete files['docs/lb/install.md']; delete files['web/i18n/lb.json']; delete files['REUSE.toml']; delete files['docs/accessibility.md'];
files['.forgejo/workflows/ci.yml'] = files['.forgejo/workflows/ci.yml'].replace(/.*cyclonedx.*\n/, '');
const site = { ...GOOD_SITE, headers: { ...GOOD_SITE.headers, 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'" } };
const r = await check('https://codeberg.org/example/garden-diary', { fetch: mockForge({ files, site, signedShare: 3, ext: { scorecard: 6.4, bestPractices: 'passing', grade: 'B+', obsScore: 80 } }), net: mockNet({ dnssec: false }), now: process.argv[2] || '2026-12-18T09:00:00Z' });
r.sample = true;
r.code = 'sample0000000000';
await mkdir('site/reports', { recursive: true });
await writeFile('site/reports/sample.json', JSON.stringify(r, null, 2) + '\n');
console.log(r.tier, r.score, r.floor);
