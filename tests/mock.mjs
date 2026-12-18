// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// A fake forge and website for tests and for the sample report.

const DAY = 86400000;

export const GOOD_FILES = {
  'README.md': `# Garden Diary

[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/1/badge)](https://www.bestpractices.dev/projects/1)

Garden Diary helps a class keep a shared record of what grows in the school garden. Pupils add photos and notes. Teachers check each entry before it is shown. Families see only their own child's entries. It supports SDG 4, quality education. Families can export their child's entries at any time.

It runs on a small server in the school. It needs no outside services. It sets no tracking cookies.

## Install

You need Node.js 22 or later. Download the latest release. Unpack it on the server. Run the start script. Open the address it prints in a browser.

The first account you create is the administrator. Use it to add classes and teachers. Then invite families with the printed letters.

## Usage

Teachers open the garden page and choose a bed. They add a photo and a short note. Pupils can do the same on a class tablet. A teacher approves each entry. Approved entries appear on the class page.

The weekly summary shows what changed in each bed. You can print it or save it as a PDF. You can also export every entry for a pupil who leaves the school.

## Languages

The interface is in English, French, German and Luxembourgish. Guides are in the docs folder in all four languages.

## Supported versions

We support the latest minor release with security fixes for 12 months after the next one comes out.

## Getting help

Read the guides in the docs folder first. Then open an issue. For security problems, read SECURITY.md and write to us privately instead.

## Contributing

We welcome help with translations, tests and guides. Read CONTRIBUTING.md before you start. Every change needs a test. Every change is reviewed by a maintainer.

## Licence

Garden Diary is free software under the EUPL-1.2. See LICENSE and the LICENSES folder for details. Third-party fonts are listed in NOTICE.
`,
  'SECURITY.md': `# Security policy\n\n## Supported versions\n\nThe latest minor release gets security fixes for 12 months.\n\n## Reporting\n\nPlease write to security@example.org or open a private security advisory. We reply within 3 working days and publish a fix and an advisory (with a CVE when relevant) within 30 days. This is coordinated disclosure.\n`,
  'PRIVACY.md': `# Privacy notice\n\nThe controller is the school that runs Garden Diary. Contact: dpo@example.org.\n\nLegal basis: public task (Article 6(1)(e) GDPR) and consent for photos (Article 6(1)(a)).\n\nRetention: entries are deleted after 2 years or when a pupil leaves.\n\nYour rights: right of access, rectification, erasure, restriction, objection and portability.\n\nYou can complain to the CNPD (Commission nationale pour la protection des données), the supervisory authority in Luxembourg.\n\nData is hosted in Luxembourg; there is no transfer outside the EU.\n`,
  'docs/legal-notice.md': '# Legal notice\n\nPublisher: Example School, 1 rue de l\'Exemple, L-1234 Luxembourg. contact@example.org\n',
  'docs/accessibility.md': '# Accessibility statement\n\nGarden Diary aims for WCAG 2.2 AA (EN 301 549). Known gaps: none recorded. Contact: a11y@example.org\n',
  'docs/install.md': '# Install', 'docs/teachers.md': '# Teachers', 'docs/families.md': '# Families',
  'docs/fr/install.md': '# Installation', 'docs/de/install.md': '# Installation', 'docs/lb/install.md': '# Installatioun',
  'README.fr.md': '# Garden Diary', 'CONTRIBUTING.md': '# Contributing', 'CODE_OF_CONDUCT.md': '# Code of conduct',
  'CHANGELOG.md': '# Changelog', 'LICENSE': 'EUROPEAN UNION PUBLIC LICENCE v. 1.2', 'LICENSES/EUPL-1.2.txt': 'EUPL', 'REUSE.toml': 'version = 1',
  'NOTICE': 'Fonts: OFL-1.1', 'GOVERNANCE.md': '# Governance', 'docs/terms.md': '# Terms', 'security-insights.yml': 'header: {}', '.gitignore': '.env\n', 'publiccode.yml': 'publiccodeYmlVersion: "0.4"\n',
  '.well-known/security.txt': 'Contact: mailto:security@example.org\nExpires: 2027-12-31T00:00:00Z\n',
  'package.json': '{"name":"garden-diary","dependencies":{}}', 'renovate.json': '{}',
  'web/i18n/en.json': '{}', 'web/i18n/fr.json': '{}', 'web/i18n/de.json': '{}', 'web/i18n/lb.json': '{}',
  'tests/app.test.js': '', 'index.html': '<!doctype html><html lang="en"><title>Garden Diary</title>',
  'roost.json': '{"website":"https://garden.example.org"}',
  '.forgejo/workflows/ci.yml': 'jobs:\n  test:\n    steps:\n      - run: npm test\n      - run: npm audit\n      - uses: gitleaks/gitleaks-action@v2\n      - run: npx @cyclonedx/cyclonedx-npm --output-file sbom.json\n',
};

export const mockNet = (o = {}) => async () => ({ ipv6: true, dnssec: true, caa: true, tls13: true, certDays: 60, ...o });

export const GOOD_SITE = {
  headers: {
    'strict-transport-security': 'max-age=31536000; includeSubDomains',
    'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  },
  html: '<!doctype html><html lang="en"><script src="/app.js"></script>',
};

function res(status, body, headers = {}) {
  const h = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    status, ok: status >= 200 && status < 300, type: 'basic',
    headers: { get: k => h.get(k.toLowerCase()) ?? null, getSetCookie: () => [] },
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

// opts: { kind: 'github'|'forgejo', host, owner, repo, now, ageDays, weeks, files, site, signedShare }
export function mockForge(o = {}) {
  const now = new Date(o.now || '2026-12-18T09:00:00Z');
  const kind = o.kind || 'forgejo', host = o.host || (kind === 'github' ? 'github.com' : 'codeberg.org');
  const owner = o.owner || 'example', repo = o.repo || 'garden-diary';
  const files = o.files || GOOD_FILES;
  const created = new Date(now - (o.ageDays ?? 560) * DAY).toISOString();
  const weeks = o.weeks ?? 12;
  const commits = [];
  for (let w = 0; w < weeks; w++) for (let i = 0; i < 2; i++) {
    const date = new Date(now - (w * 7 + 1 + i) * DAY).toISOString();
    const verified = (w * 2 + i) % 10 < (o.signedShare ?? 8);
    commits.push({ commit: { committer: { date }, verification: { verified } } });
  }
  const meta = kind === 'github'
    ? { created_at: created, pushed_at: now.toISOString(), default_branch: 'main', archived: false, description: 'A shared school garden diary for classes and families', homepage: 'https://garden.example.org', topics: ['education'], license: { spdx_id: 'EUPL-1.2' }, html_url: `https://github.com/${owner}/${repo}` }
    : { created_at: created, updated_at: now.toISOString(), default_branch: 'main', archived: false, description: 'A shared school garden diary for classes and families', website: 'https://garden.example.org', topics: ['education'], html_url: `https://${host}/${owner}/${repo}` };
  const releases = (o.releases || [{ tag: 'v1.4.0', days: 20 }, { tag: 'v1.3.2', days: 60 }]).map(r => ({ tag_name: r.tag, published_at: new Date(now - r.days * DAY).toISOString() }));
  const site = o.site === undefined ? GOOD_SITE : o.site;

  const ext = o.ext || {};
  return async function fetch(url, init = {}) {
    const u = new URL(url);
    if (ext.down && /scorecard|bestpractices|observatory|reuse|digitalpublicgoods/.test(u.hostname)) throw new TypeError('fetch failed');
    if (u.hostname === 'api.scorecard.dev') return ext.scorecard === null ? res(404, {}) : res(200, { score: ext.scorecard ?? 8.2, date: '2026-12-14', checks: [] });
    if (u.hostname === 'www.bestpractices.dev') return res(200, { badge_level: ext.bestPractices ?? 'silver', tiered_percentage: 200 });
    if (u.hostname === 'observatory-api.mdn.mozilla.net') return res(200, { grade: ext.grade ?? 'A+', score: ext.obsScore ?? 115 });
    if (u.hostname === 'api.reuse.software') return ext.reuse === null ? res(404, {}) : res(200, { status: ext.reuse ?? 'compliant' });
    if (u.hostname === 'api.digitalpublicgoods.net') return res(200, u.pathname.includes('nominees') ? [] : (ext.dpg ? [{ id: 'garden-diary', repositories: [{ url: `https://${host}/${owner}/${repo}` }] }] : []));
    if (u.hostname === 'garden.example.org') {
      if (!site) throw new TypeError('fetch failed');
      if (u.protocol === 'http:') return res(308, '', { location: 'https://garden.example.org/' });
      if (u.pathname === '/.well-known/security.txt') return res(200, files['.well-known/security.txt'] || '');
      return res(200, site.html, site.headers);
    }
    const p = decodeURIComponent(u.pathname);
    const base = kind === 'github' ? `/repos/${owner}/${repo}` : `/api/v1/repos/${owner}/${repo}`;
    if (kind === 'github' && u.hostname === 'raw.githubusercontent.com') {
      const path = p.split('/').slice(4).join('/');
      return path in files ? res(200, files[path]) : res(404, '');
    }
    if (!p.startsWith(base)) return res(404, {});
    const rest = p.slice(base.length);
    if (rest === '') return res(200, meta);
    if (rest === '/commits') {
      const page = +(u.searchParams.get('page') || 1), size = kind === 'github' ? 100 : 50;
      return res(200, commits.slice((page - 1) * size, page * size));
    }
    if (rest === '/releases') return res(200, releases);
    if (rest.startsWith('/git/trees/')) {
      if ((u.searchParams.get('page') || '1') !== '1') return res(200, { tree: [], truncated: false });
      return res(200, { tree: Object.keys(files).map(path => ({ path, type: 'blob' })), truncated: false });
    }
    if (rest.startsWith('/raw/')) {
      const path = rest.slice(5);
      return path in files ? res(200, files[path]) : res(404, '');
    }
    return res(404, {});
  };
}

// A school's server running the garden-diary software. o: { host, consent, version, listed, keyHash, headers, privacy, legal, down }
export function mockSchool(o = {}) {
  const host = o.host || 'ecole.schoul.lu';
  const consent = o.consent === undefined ? {
    consent: true, project: 'https://codeberg.org/example/garden-diary', version: o.version || '1.4.0', listed: !!o.listed,
    privacyUrl: '/privacy', legalUrl: '/legal', detailsKeySha256: o.keyHash || '', contact: 'mailto:it@schoul.lu',
  } : o.consent;
  const headers = o.headers || GOOD_SITE.headers;
  const privacy = o.privacy ?? '<h1>Privacy</h1><p>Controller: École Schoul. Legal basis: public task (Article 6). Retention: 2 years. Right of access and erasure. Complaints to the CNPD.</p>';
  const legal = o.legal ?? '<h1>Legal notice</h1><p>École Schoul, 1 rue de l\'École, L-1234 Luxembourg. it@schoul.lu. Hosting: Scaleway, Paris.</p>';
  return async function fetch(url) {
    const u = new URL(url);
    if (u.hostname !== host) return null;
    if (o.down) throw new TypeError('fetch failed');
    if (u.protocol === 'http:') return res(301, '', { location: `https://${host}/` });
    if (u.pathname === '/.well-known/dyson-roost.json') return consent === null ? res(404, 'not found') : res(200, JSON.stringify(consent));
    if (u.pathname === '/.well-known/security.txt') return res(200, 'Contact: mailto:it@schoul.lu\nExpires: 2027-12-31T00:00:00Z\n');
    if (u.pathname === '/privacy') return privacy === '' ? res(404, '') : res(200, privacy);
    if (u.pathname === '/legal') return legal === '' ? res(404, '') : res(200, legal);
    return res(200, '<!doctype html><html lang="fr"><script src="/app.js"></script>', headers);
  };
}
