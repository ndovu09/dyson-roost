// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
// A local demo with made-up projects and no network: npm run demo, then open http://localhost:8099
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRoost } from '../server/roost.mjs';
import { mockForge, mockNet, GOOD_FILES } from '../tests/mock.mjs';

const now = new Date().toISOString();
const files2 = { ...GOOD_FILES }; delete files2['PRIVACY.md']; delete files2['docs/accessibility.md']; delete files2['CODE_OF_CONDUCT.md'];
const forges = {
  'garden-diary': mockForge({ now, ext: { dpg: true } }),
  'class-quiz': mockForge({ now, repo: 'class-quiz', files: files2, ext: { scorecard: 5.2, bestPractices: 'in_progress', grade: 'C', obsScore: 55 } }),
  'new-thing': mockForge({ now, repo: 'new-thing', ageDays: 40 }),
};
const fetch = (url, init) => (forges[Object.keys(forges).find(k => String(url).includes('/' + k))] || forges['garden-diary'])(url, init);
const roost = createRoost({ dataDir: await mkdtemp(join(tmpdir(), 'roost-demo-')), fetch, net: mockNet(), publicUrl: 'http://localhost:8099', recheckMs: 60000 });
await roost.start();
for (const r of Object.keys(forges)) roost.projects.set(`codeberg.org/example/${r}`, { key: `codeberg.org/example/${r}`, url: `https://codeberg.org/example/${r}`, added: now, nextCheck: now, failures: 0, status: 'queued' });
roost.tick();
roost.server.listen(8099, '127.0.0.1', () => console.log('Demo with made-up projects: http://localhost:8099'));
