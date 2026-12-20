// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Dyson-Roost check engine. Runs unchanged in the browser and in Node 22+.
// It only reads public data: the forge API, raw files and (optionally) the
// project's website. Nothing is stored or sent anywhere else.

import { countriesOf, needsLegalNotice, authoritiesNamed, nationalLangs, extraLangs, anyEU } from './countries.js';

export const VERSION = '0.4.1';
export const CRITERIA_VERSION = '1.2';  // bump when checks or weights change
export const MIN_AGE_DAYS = 90;      // the repository must be at least this old
export const VALID_DAYS = 35;        // a badge expires this long after its check
const DAY = 86400000;

// ---------------------------------------------------------------- categories
// weight = share of the overall score. "na" checks drop out of the sums.
// Any data protection authority, or the right to complain in general words (0.4.0: CNIL, ICO and the Gambian Information Commission too).
const COMPLAIN = /CNPD|CNIL|\bICO\b|Information Commission|supervisory authority|data protection authority|autorit[ée] de contr[ôo]le|Aufsichtsbeh[öo]rde/i;

export const CATEGORIES = [
  { id: 'upkeep',   weight: 1 },
  { id: 'web',      weight: 1.5 },
  { id: 'code',     weight: 1.5 },
  { id: 'info',     weight: 1 },
  { id: 'gdpr',     weight: 1.5 },
  { id: 'eu',       weight: 1 },
  { id: 'nat',      weight: 0.75 },  // 0.4.0: national law of the countries the project declares (Luxembourg by default)
  { id: 'docs',     weight: 1 },
  { id: 'standards',weight: 0.75 },
  { id: 'external', weight: 1 },     // independent tests run by others (Scorecard, Observatory…)
  { id: 'dpg',      weight: 0.75 },  // Digital Public Goods Standard
];

// From the top. Platinum also needs no failed check at all and a complete (not provisional) check.
export const TIERS = [
  { id: 'platinum', score: 95, floor: 90, noFail: true },
  { id: 'gold',   score: 90, floor: 75 },
  { id: 'silver', score: 75, floor: 55 },
  { id: 'bronze', score: 60, floor: 40 },
];

// ---------------------------------------------------------------- repo URLs
export function parseRepo(input) {
  let s = String(input || '').trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const bare = s.match(/^([a-z0-9.-]+\.[a-z]{2,})\/([\w.-]+)\/([\w.-]+)$/i);   // codeberg.org/owner/repo (scorecard-style uri)
  if (bare) s = 'https://' + s;
  if (!/^https?:\/\//i.test(s)) {
    const m = s.match(/^(?:(github|codeberg)[:/])?([\w.-]+)\/([\w.-]+)$/i);
    if (!m) throw new Error('bad-url');
    const host = (m[1] || 'github').toLowerCase() === 'codeberg' ? 'codeberg.org' : 'github.com';
    return { host, owner: m[2], repo: m[3], kind: host === 'github.com' ? 'github' : 'forgejo' };
  }
  const u = new URL(s);
  if (u.protocol !== 'https:') throw new Error('bad-url');
  const [owner, repo] = u.pathname.split('/').filter(Boolean);
  if (!owner || !repo || !/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) throw new Error('bad-url');
  const host = u.hostname.toLowerCase();
  return { host, owner, repo, kind: host === 'github.com' ? 'github' : 'forgejo' };
}
export const repoKey = r => `${r.host}/${r.owner}/${r.repo}`;

// ---------------------------------------------------------------- fetching
async function getJSON(f, url, headers) {
  const r = await f(url, { headers });
  if (r.status === 404) throw new Error('not-found');
  if (r.status === 403 || r.status === 429) throw new Error('rate-limit');
  if (!r.ok) throw new Error('http-' + r.status);
  return { json: await r.json(), res: r };
}
async function getText(f, url, headers) {
  try {
    const r = await f(url, { headers });
    if (!r.ok) return null;
    const t = await r.text();
    return t.length > 400000 ? t.slice(0, 400000) : t;
  } catch { return null; }
}

function adapter(ref, token) {
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  if (ref.kind === 'github') {
    const api = `https://api.github.com/repos/${ref.owner}/${ref.repo}`;
    const h = { Accept: 'application/vnd.github+json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return {
      h, repo: api,
      commits: (since, page) => `${api}/commits?since=${since}&per_page=100&page=${page}`,
      releases: `${api}/releases?per_page=10`,
      tree: (b, page) => page > 1 ? null : `${api}/git/trees/${encodeURIComponent(b)}?recursive=1`,
      raw: (b, p) => `https://raw.githubusercontent.com/${ref.owner}/${ref.repo}/${encodeURIComponent(b)}/${enc(p)}`,
      rawHeaders: token ? { Authorization: 'Bearer ' + token } : {},
      norm: j => ({
        created: j.created_at, pushed: j.pushed_at, branch: j.default_branch, archived: !!j.archived,
        fork: !!j.fork, mirror: false, description: j.description || '', homepage: j.homepage || '',
        topics: j.topics || [], spdx: j.license && j.license.spdx_id !== 'NOASSERTION' ? j.license.spdx_id : '',
        web: j.html_url,
      }),
    };
  }
  const api = `https://${ref.host}/api/v1/repos/${ref.owner}/${ref.repo}`;
  const h = { Accept: 'application/json' };
  if (token) h.Authorization = 'token ' + token;
  return {
    h, repo: api,
    commits: (since, page, b) => `${api}/commits?sha=${encodeURIComponent(b)}&since=${since}&limit=50&page=${page}&stat=false&files=false&verification=true`,
    releases: `${api}/releases?limit=10`,
    tree: (b, page) => `${api}/git/trees/${encodeURIComponent(b)}?recursive=true&per_page=1000&page=${page}`,
    raw: (b, p) => `${api}/raw/${enc(p)}?ref=${encodeURIComponent(b)}`,
    rawHeaders: token ? { Authorization: 'token ' + token } : {},
    norm: j => ({
      created: j.created_at, pushed: j.updated_at, branch: j.default_branch, archived: !!j.archived,
      fork: !!j.fork, mirror: !!j.mirror, description: j.description || '', homepage: j.website || '',
      topics: j.topics || [], spdx: (j.licenses && j.licenses[0]) || '', web: j.html_url,
    }),
  };
}

// Which files are worth reading. First match wins for each slot.
const WANT = {
  readme:   [/^readme(\.en)?\.(md|markdown|rst|txt|adoc)$/i, /^readme$/i, /^docs\/readme\.md$/i],
  security: [/^security\.md$/i, /^\.github\/security\.md$/i, /^\.forgejo\/security\.md$/i, /^docs\/security(\.md|\/(readme|index)\.md)$/i],
  privacy:  [/(^|\/)privacy(-policy|_policy)?(\.en)?\.(md|html|txt)$/i, /(^|\/)(gdpr|data-protection|datenschutz|confidentialite|rgpd)[\w-]*\.(md|html)$/i, /(^|\/)legal\/[\w-]*privacy[\w-]*\.(md|html)$/i],
  legal:    [/(^|\/)(legal[-_]notice|imprint|impressum|mentions[-_]legales)(\.en)?\.(md|html|txt)$/i, /(^|\/)legal\/(readme|index)\.md$/i],
  a11y:     [/(^|\/)(accessibility|accessibilite|barrierefreiheit)([-_]statement)?(\.en)?\.(md|html)$/i],
  contrib:  [/^(\.github\/|docs\/)?contributing\.(md|rst|txt)$/i],
  coc:      [/^(\.github\/|docs\/)?code[-_]of[-_]conduct\.(md|rst|txt)$/i],
  changelog:[/^(changelog|changes|history|news)(\.md|\.txt|\.rst)?$/i, /^docs\/changelog\.md$/i],
  license:  [/^(licen[cs]e|copying)(\.md|\.txt)?$/i, /^licen[cs]e[-_.]\w+$/i],
  roost:    [/^\.?roost\.json$/i],
  publiccode:[/^publiccode\.ya?ml$/i],
  sectxt:   [/(^|\/)\.well-known\/security\.txt$/i],
  pkg:      [/^package\.json$/],
  html1:    [/^(index|public\/index|web\/index|site\/index|static\/index|src\/index|docs\/index)\.html$/i],
};
const WORKFLOW = /^(\.github\/workflows|\.forgejo\/workflows|\.gitea\/workflows|\.woodpecker)\/[^/]+\.ya?ml$|^\.woodpecker\.ya?ml$|^\.gitlab-ci\.yml$/i;

export async function collect(input, opt = {}) {
  const f = opt.fetch || globalThis.fetch.bind(globalThis);
  const now = opt.now ? new Date(opt.now) : new Date();
  const ref = typeof input === 'string' ? parseRepo(input) : input;
  const a = adapter(ref, opt.token);
  const { json } = await getJSON(f, a.repo, a.h);
  const meta = a.norm(json);
  const facts = { ref, meta, checkedAt: now.toISOString(), commits: [], releases: [], paths: [], files: {}, workflows: {}, site: null };

  // commits of the last 91 days (at most 300)
  const since = new Date(now - 91 * DAY).toISOString();
  for (let page = 1; page <= 3; page++) {
    const { json: list } = await getJSON(f, a.commits(since, page, meta.branch), a.h);
    if (!Array.isArray(list) || !list.length) break;
    for (const c of list) {
      const cm = c.commit || {};
      facts.commits.push({ date: (cm.committer && cm.committer.date) || (cm.author && cm.author.date) || c.created,
        verified: !!((cm.verification && cm.verification.verified) || (c.verification && c.verification.verified)) });
    }
    if (list.length < (ref.kind === 'github' ? 100 : 50)) break;
  }
  try {
    const { json: rel } = await getJSON(f, a.releases, a.h);
    const rels = (rel || []).filter(r => !r.draft && (r.published_at || r.created_at));
    facts.releases = rels.map(r => r.published_at || r.created_at);
    facts.releaseTags = rels.filter(r => !r.prerelease && r.tag_name).map(r => ({ tag: r.tag_name, date: r.published_at || r.created_at }));
  } catch { /* releases are optional */ }

  // file list
  for (let page = 1; page <= 10; page++) {
    const url = a.tree(meta.branch, page);
    if (!url) break;
    const { json: t } = await getJSON(f, url, a.h);
    for (const e of t.tree || []) if (e.type === 'blob') facts.paths.push(e.path);
    facts.truncated = !!t.truncated && ref.kind === 'github';
    if (!t.truncated || ref.kind === 'github' || !(t.tree || []).length) break;
  }

  // read the files that matter
  const pick = {};
  for (const [slot, res] of Object.entries(WANT)) {
    for (const re of res) { const p = facts.paths.find(x => re.test(x)); if (p) { pick[slot] = p; break; } }
  }
  const flows = facts.paths.filter(p => WORKFLOW.test(p)).slice(0, 8);
  const jobs = Object.entries(pick).map(async ([slot, p]) => {
    const t = await getText(f, a.raw(meta.branch, p), a.rawHeaders);
    if (t != null) facts.files[slot] = { path: p, text: t };
  }).concat(flows.map(async p => {
    const t = await getText(f, a.raw(meta.branch, p), a.rawHeaders);
    if (t != null) facts.workflows[p] = t;
  }));
  await Promise.all(jobs);

  let decl = {};
  try { if (facts.files.roost) decl = JSON.parse(facts.files.roost.text) || {}; } catch { decl = { invalid: true }; }
  facts.decl = decl;
  facts.countries = countriesOf(decl); // 0.4.0

  const site = decl.website || meta.homepage;
  if (site && opt.website !== false) facts.site = await checkSite(f, site);
  if (opt.external !== false) facts.ext = await external(f, facts, opt);
  return facts;
}

// ---------------------------------------------------------------- independent tests
// Results other services publish. A service that is down gives "unknown", which never lowers a score.
const memos = new WeakMap();   // per fetch function, so tests and servers do not share answers
async function cached(f, key, ms, fn) {
  if (!memos.has(f)) memos.set(f, new Map());
  const memo = memos.get(f), hit = memo.get(key);
  if (hit && Date.now() - hit.t < ms) return hit.v;
  const v = await fn();
  memo.set(key, { t: Date.now(), v });
  return v;
}
const norm = u => String(u || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\.git$/, '').replace(/\/+$/, '');

export function scorecardTarget(facts) {
  const r = facts.ref;
  if (r.host === 'github.com' || r.host === 'gitlab.com') return `${r.host}/${r.owner}/${r.repo}`;
  const m = String(facts.decl.mirror || '').match(/(github\.com|gitlab\.com)\/([\w.-]+)\/([\w.-]+)/i)
    || text(facts, 'readme').match(/scorecard\.dev\/(?:viewer\/\?uri=|projects\/)(github\.com|gitlab\.com)\/([\w.-]+)\/([\w.-]+)/i);
  return m ? `${m[1].toLowerCase()}/${m[2]}/${m[3].replace(/\/badge$/, '')}` : null;
}
export function bestPracticesId(facts) {
  if (facts.decl.bestPracticesId) return String(facts.decl.bestPracticesId).replace(/\D/g, '');
  const m = text(facts, 'readme').match(/bestpractices\.(?:dev|coreinfrastructure\.org)\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?projects\/(\d+)/i);
  return m ? m[1] : null;
}

async function external(f, facts, opt) {
  const ext = {};
  const jobs = [];
  const get = async url => { const r = await f(url, { headers: { Accept: 'application/json' } }); return r; };

  const sc = scorecardTarget(facts);
  ext.scorecard = sc ? { target: sc } : null;
  if (sc) jobs.push((async () => {
    try {
      const r = await get(`https://api.scorecard.dev/projects/${sc}`);
      if (r.status === 404) ext.scorecard.missing = true;
      else if (r.ok) { const j = await r.json(); ext.scorecard.score = j.score; ext.scorecard.date = j.date; ext.scorecard.low = (j.checks || []).filter(c => c.score >= 0 && c.score < 5).map(c => c.name).slice(0, 6); }
      else ext.scorecard.error = true;
    } catch { ext.scorecard.error = true; }
  })());

  const bp = bestPracticesId(facts);
  ext.bestPractices = bp ? { id: bp } : null;
  if (bp) jobs.push((async () => {
    try {
      const r = await get(`https://www.bestpractices.dev/projects/${bp}.json`);
      if (r.ok) { const j = await r.json(); ext.bestPractices.level = j.badge_level || ''; ext.bestPractices.tiered = j.tiered_percentage ?? null; }
      else ext.bestPractices.error = true;
    } catch { ext.bestPractices.error = true; }
  })());

  const host = facts.site && facts.site.reached ? new URL(facts.site.finalUrl || facts.site.url).hostname : null;
  ext.observatory = host ? { host } : null;
  if (host) jobs.push((async () => {
    try {
      const r = await f(`https://observatory-api.mdn.mozilla.net/api/v2/scan?host=${encodeURIComponent(host)}`, { method: 'POST', headers: { Accept: 'application/json' } });
      if (r.ok) { const j = await r.json(); if (j.error) ext.observatory.error = true; else { ext.observatory.grade = j.grade; ext.observatory.score = j.score; } }
      else ext.observatory.error = true;
    } catch { ext.observatory.error = true; }
  })());

  // REUSE API: only for repositories registered there. The JSON address follows the API's badge/info pattern.
  ext.reuse = {};
  jobs.push((async () => {
    try {
      const r = await get(`https://api.reuse.software/status/${facts.ref.host}/${facts.ref.owner}/${facts.ref.repo}.json`);
      if (r.status === 404) ext.reuse.unregistered = true;
      else if (r.ok) { const j = await r.json(); ext.reuse.status = String(j.status || '').toLowerCase(); }
      else ext.reuse.error = true;
    } catch { ext.reuse.error = true; }
  })());

  // DPG registry and nominees (one download shared by all checks for 12 hours)
  ext.dpg = {};
  jobs.push((async () => {
    try {
      const lists = await cached(f, 'dpg', 12 * 3600000, async () => {
        const out = {};
        for (const k of ['dpgs', 'nominees']) {
          const r = await get(`https://api.digitalpublicgoods.net/${k}`);
          out[k] = r.ok ? await r.json() : null;
        }
        return out;
      });
      const keys = [repoKey(facts.ref), norm(facts.decl.mirror), norm(facts.decl.website || facts.meta.homepage)].filter(k => k && k.includes('/') || /\./.test(k));
      const hit = list => Array.isArray(list) && list.find(e => { const t = JSON.stringify(e).toLowerCase(); return keys.some(k => k && t.includes(k)); });
      if (!lists.dpgs && !lists.nominees) ext.dpg.error = true;
      const d = hit(lists.dpgs), n = hit(lists.nominees);
      ext.dpg.stage = d ? 'dpg' : n ? 'nominee' : '';
      ext.dpg.id = (d || n || {}).id || '';
    } catch { ext.dpg.error = true; }
  })());

  // internet.nl-style checks of the website's domain (IPv6, DNSSEC, CAA, TLS 1.3). Node only.
  if (host) jobs.push((async () => { ext.net = await (opt.net || netChecks)(host, f); })());

  await Promise.all(jobs);
  return ext;
}

export async function netChecks(host, f) {
  if (typeof process === 'undefined' || !process.versions || !process.versions.node) return null;
  const out = {};
  try {
    const dns = await import('node:dns/promises');
    out.ipv6 = (await dns.resolve6(host).catch(() => [])).length > 0;
    const labels = host.split('.');
    out.caa = false;
    for (let i = 0; i < labels.length - 1 && !out.caa; i++) out.caa = (await dns.resolveCaa(labels.slice(i).join('.')).catch(() => [])).length > 0;
  } catch { out.ipv6 = out.caa = null; }
  try {   // DNSSEC: a validating resolver sets the AD flag
    const r = await f(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`, { headers: { Accept: 'application/dns-json' } });
    out.dnssec = r.ok ? (await r.json()).AD === true : null;
  } catch { out.dnssec = null; }
  try {
    const tls = await import('node:tls');
    out.tls13 = await new Promise(res => {
      const s = tls.connect({ host, port: 443, servername: host, minVersion: 'TLSv1.3', timeout: 8000 }, () => {
        const c = s.getPeerCertificate();
        out.certDays = c && c.valid_to ? Math.floor((new Date(c.valid_to) - Date.now()) / DAY) : null;
        s.end(); res(true);
      });
      s.on('error', () => res(false)); s.on('timeout', () => { s.destroy(); res(null); });
    });
  } catch { out.tls13 = null; }
  return out;
}

// ---------------------------------------------------------------- website
const TRACKERS = /google-analytics\.com|googletagmanager\.com|gtag\/js|doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr|hotjar\.com|clarity\.ms|matomo\.cloud|segment\.(io|com)|mixpanel\.com|plausible\.io\/js|adsbygoogle|pagead2\.googlesyndication|tiktok\.com\/i18n\/pixel|snap\.licdn\.com|static\.ads-twitter/i;

export async function checkSite(f, url) {
  const out = { url, reached: false };
  let u;
  try { u = new URL(/^https?:\/\//.test(url) ? url : 'https://' + url); } catch { out.error = 'bad-url'; return out; }
  try {
    const r = await f(u.origin.replace(/^http:/, 'https:') + u.pathname, { redirect: 'follow' });
    out.status = r.status;
    out.finalUrl = r.url || u.href;
    if (!r.ok) { out.error = 'http-' + r.status; return out; }
    out.reached = true;
    const g = k => r.headers.get(k) || '';
    out.headers = {
      hsts: g('strict-transport-security'), csp: g('content-security-policy'),
      nosniff: g('x-content-type-options'), referrer: g('referrer-policy'),
      xfo: g('x-frame-options'), permissions: g('permissions-policy'),
    };
    const sc = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : (g('set-cookie') ? [g('set-cookie')] : []);
    out.cookies = sc.map(c => ({ secure: /;\s*secure/i.test(c), httpOnly: /;\s*httponly/i.test(c), sameSite: /;\s*samesite/i.test(c) }));
    const html = (await r.text()).slice(0, 600000);
    const hosts = new Set();
    for (const m of html.matchAll(/<(?:script|link|img|iframe|source|video|audio)\b[^>]*?\b(?:src|href)\s*=\s*["']?(https?:)?\/\/([^/"'\s>]+)/gi)) {
      const h = m[2].toLowerCase().replace(/:\d+$/, '');
      if (h !== u.hostname && !h.endsWith('.' + u.hostname.replace(/^www\./, ''))) hosts.add(h);
    }
    out.thirdParty = [...hosts];
    out.trackers = TRACKERS.test(html);
    out.lang = /<html[^>]*\blang\s*=\s*["']?[a-z]{2}/i.test(html);
  } catch (e) { out.error = 'unreachable'; return out; }
  try {
    const r = await f('http://' + u.host + '/', { redirect: 'manual' });
    const loc = r.headers.get('location') || '';
    out.httpsRedirect = (r.status >= 300 && r.status < 400 && /^https:/i.test(loc)) || r.type === 'opaqueredirect';
  } catch { out.httpsRedirect = null; }
  try {
    const r = await f(u.origin + '/.well-known/security.txt');
    if (r.ok) {
      const t = await r.text();
      const exp = (t.match(/^Expires:\s*(.+)$/mi) || [])[1];
      out.securityTxt = { contact: /^Contact:\s*\S+/mi.test(t), expires: exp ? new Date(exp.trim()).toISOString() : null };
    } else out.securityTxt = false;
  } catch { out.securityTxt = null; }
  return out;
}

// ---------------------------------------------------------------- helpers
const has = (facts, re) => facts.paths.some(p => re.test(p));
const text = (facts, slot) => (facts.files[slot] && facts.files[slot].text) || '';
const flowText = facts => Object.values(facts.workflows).join('\n');
const days = (a, b) => (new Date(b) - new Date(a)) / DAY;
const P = (detail) => ({ status: 'pass', detail });
const F = (detail) => ({ status: 'fail', detail });
const H = (detail) => ({ status: 'partial', detail });
const NA = (detail) => ({ status: 'na', detail });
const U = (detail) => ({ status: 'unknown', detail });
const yes = (b, d = '') => (b ? P(d) : F(d));

function weeksActive(facts, now) {
  const w = new Set();
  for (const c of facts.commits) {
    const age = days(c.date, now);
    if (age >= 0 && age < 91) w.add(Math.floor(age / 7));
  }
  return w.size;
}
const personal = f => f.decl.personalData !== false;
const cs = f => f.countries || countriesOf(f.decl); // 0.4.0: the declared countries (Luxembourg by default)
// A translation file or folder for one language code: i18n/fr.json, README.fr.md, locales/de/, values-lb/
const langRe = c => new RegExp(`(^|/)(i18n|locales?|lang|langs|translations?|l10n|po)/${c}([_-][A-Za-z]{2})?([./]|$)|\\.${c}\\.(md|json|ya?ml|po|html|txt|properties)$|(^|/)${c}([_-][A-Z]{2})?\\.(json|po|ya?ml|properties|ftl)$|values-${c}(-r[A-Z]{2})?/|(^|/)docs/${c}/`, 'i');
function noNpmDeps(f) {
  if (!f.files.pkg) return false;
  try {
    const j = JSON.parse(f.files.pkg.text);
    return !Object.keys(j.dependencies || {}).length && !Object.keys(j.devDependencies || {}).length;
  } catch { return false; }
}
const siteOK = f => f.site && f.site.reached;
function netCheck(f, fn) {
  if (!f.site) return NA('no-website');
  const n = f.ext && f.ext.net;
  if (!n) return U('');
  return fn(n);
}
function siteCheck(f, fn) {
  if (!f.site) return NA('no-website');
  if (!f.site.reached) return f.site.error === 'unreachable' ? U('site-unreachable') : F(f.site.error || '');
  return fn(f.site);
}

// ---------------------------------------------------------------- checks
// Each check: id, cat, weight, must (needed for any badge), run(facts, now)
export const CHECKS = [
  // gate
  { id: 'age', cat: 'gate', must: true, run: (f, now) => {
      const d = Math.floor(days(f.meta.created, now));
      return d >= MIN_AGE_DAYS ? P(d + ' d') : F(d + ' d');
  } },
  { id: 'active', cat: 'gate', must: true, run: (f, now) => {
      const w = weeksActive(f, now);
      return w >= 4 ? P(w + '/13') : F(w + '/13');
  } },

  // upkeep
  { id: 'recent', cat: 'upkeep', weight: 2, run: (f, now) => {
      const last = f.commits.map(c => c.date).sort().pop();
      if (!last) return F('-');
      const d = Math.floor(days(last, now));
      return d <= 30 ? P(d + ' d') : d <= 60 ? H(d + ' d') : F(d + ' d');
  } },
  { id: 'steady', cat: 'upkeep', weight: 2, run: (f, now) => {
      const w = weeksActive(f, now);
      return w >= 6 ? P(w + '/13') : w >= 4 ? H(w + '/13') : F(w + '/13');
  } },
  { id: 'release', cat: 'upkeep', weight: 1, run: (f, now) => {
      const last = f.releases.slice().sort().pop();
      if (!last) return has(f, /^(changelog|changes)/i) ? H('changelog') : F('-');
      const d = Math.floor(days(last, now));
      return d <= 180 ? P(d + ' d') : d <= 365 ? H(d + ' d') : F(d + ' d');
  } },
  { id: 'changelog', cat: 'upkeep', weight: 1, run: f => yes(!!f.files.changelog || f.releases.length >= 3, f.files.changelog ? f.files.changelog.path : '') },
  { id: 'notArchived', cat: 'upkeep', weight: 1, must: true, run: f => yes(!f.meta.archived) },

  // website security (needs the site; the browser often cannot read headers)
  { id: 'https', cat: 'web', weight: 2, run: f => siteCheck(f, s => s.httpsRedirect == null ? U('') : yes(s.httpsRedirect)) },
  { id: 'hsts', cat: 'web', weight: 2, run: f => siteCheck(f, s => {
      const m = +((s.headers.hsts.match(/max-age=(\d+)/i) || [])[1] || 0);
      return m >= 15552000 ? P(m + ' s') : m > 0 ? H(m + ' s') : F('');
  }) },
  { id: 'csp', cat: 'web', weight: 2, run: f => siteCheck(f, s => {
      const c = s.headers.csp;
      if (!c) return F('');
      const script = (c.match(/script-src[^;]*/i) || c.match(/default-src[^;]*/i) || [''])[0];
      return /'unsafe-inline'|'unsafe-eval'|\*/.test(script) ? H('unsafe') : P('');
  }) },
  { id: 'nosniff', cat: 'web', weight: 1, run: f => siteCheck(f, s => yes(/nosniff/i.test(s.headers.nosniff))) },
  { id: 'referrer', cat: 'web', weight: 1, run: f => siteCheck(f, s => yes(/no-referrer|same-origin|strict-origin/i.test(s.headers.referrer), s.headers.referrer)) },
  { id: 'framing', cat: 'web', weight: 1, run: f => siteCheck(f, s => yes(/deny|sameorigin/i.test(s.headers.xfo) || /frame-ancestors/i.test(s.headers.csp))) },
  { id: 'secTxt', cat: 'web', weight: 1, run: (f, now) => siteCheck(f, s => {
      if (s.securityTxt == null) return U('');
      if (!s.securityTxt) return F('');
      const ok = s.securityTxt.contact && s.securityTxt.expires && new Date(s.securityTxt.expires) > now;
      return ok ? P('') : H('');
  }) },
  { id: 'cookies', cat: 'web', weight: 1, run: f => siteCheck(f, s => !s.cookies.length ? P('0') : yes(s.cookies.every(c => c.secure && c.httpOnly), s.cookies.length + '')) },
  { id: 'tls13', cat: 'web', weight: 1, run: f => netCheck(f, n => n.tls13 == null ? U('') : n.tls13 ? (n.certDays != null && n.certDays < 14 ? H(n.certDays + ' d') : P('')) : F('')) },
  { id: 'ipv6', cat: 'web', weight: 1, run: f => netCheck(f, n => n.ipv6 == null ? U('') : yes(n.ipv6)) },
  { id: 'dnssec', cat: 'web', weight: 1, run: f => netCheck(f, n => n.dnssec == null ? U('') : yes(n.dnssec)) },
  { id: 'caa', cat: 'web', weight: 1, run: f => netCheck(f, n => n.caa == null ? U('') : yes(n.caa)) },

  // code security
  { id: 'secPolicy', cat: 'code', weight: 3, must: true, run: f => {
      const t = text(f, 'security');
      if (!t) return F('');
      return /@|https?:\/\/|security advisor|private vulnerability/i.test(t) ? P(f.files.security.path) : H(f.files.security.path);
  } },
  { id: 'depUpdates', cat: 'code', weight: 2, run: f => {
      const manifests = has(f, /(^|\/)(package\.json|requirements\.txt|pyproject\.toml|Cargo\.toml|go\.mod|Gemfile|composer\.json|pom\.xml|build\.gradle(\.kts)?)$/);
      const bot = has(f, /^\.github\/dependabot\.ya?ml$|^renovate\.json5?$|^\.renovaterc(\.json)?$|^\.github\/renovate\.json5?$/) || /renovate|dependabot|npm outdated|npm-check-updates/i.test(flowText(f));
      if (bot) return P('');
      if (!manifests) return P('no-deps');
      if (noNpmDeps(f) && !has(f, /(^|\/)(requirements\.txt|pyproject\.toml|Cargo\.toml|go\.mod|Gemfile|composer\.json|pom\.xml|build\.gradle(\.kts)?)$/)) return P('no-deps');
      return F('');
  } },
  { id: 'lockfile', cat: 'code', weight: 1, run: f => {
      const pk = has(f, /(^|\/)package\.json$/), py = has(f, /(^|\/)pyproject\.toml$/);
      if (!pk && !py && !has(f, /(^|\/)(Cargo\.toml|go\.mod|Gemfile|composer\.json)$/)) return NA('');
      if (pk && !py && noNpmDeps(f) && !has(f, /(^|\/)(Cargo\.toml|go\.mod|Gemfile|composer\.json)$/)) return NA('no-deps');
      return yes(has(f, /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|poetry\.lock|uv\.lock|Pipfile\.lock|Cargo\.lock|go\.sum|Gemfile\.lock|composer\.lock)$/));
  } },
  { id: 'ci', cat: 'code', weight: 2, run: f => yes(Object.keys(f.workflows).length > 0 || has(f, WORKFLOW), Object.keys(f.workflows).length + '') },
  { id: 'tests', cat: 'code', weight: 2, run: f => yes(has(f, /(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\.[cm]?[jt]sx?$|_test\.(go|py)$|(^|\/)test_[\w]+\.py$/)) },
  { id: 'scanning', cat: 'code', weight: 2, run: f => yes(/codeql|scorecard|osv-scanner|trivy|semgrep|grype|snyk|npm audit|pip-audit|cargo audit|govulncheck|zizmor|bandit/i.test(flowText(f)) || has(f, /^\.github\/codeql/)) },
  { id: 'sbom', cat: 'code', weight: 1, run: f => yes(has(f, /(sbom|bom)\.(json|xml|spdx|cdx\.json)$|\.spdx(\.json)?$|cyclonedx/i) || /cyclonedx|syft|spdx-sbom|sbom/i.test(flowText(f))) },

  // information safety
  { id: 'noSecrets', cat: 'info', weight: 3, must: true, run: f => {
      const bad = f.paths.filter(p => /(^|\/)\.env(\.[\w-]+)?$/i.test(p) && !/\.(example|sample|template|dist)$/i.test(p)
        || /(^|\/)(id_rsa|id_ed25519|id_ecdsa)$|\.(pem|key|p12|pfx|keystore|jks)$|(^|\/)credentials\.json$|(^|\/)secrets?\.(ya?ml|json)$/i.test(p))
        .filter(p => !/(^|\/)(test|tests|fixtures?|spec|examples?)\//i.test(p) && !/public|\.pub$/i.test(p));
      return bad.length ? F(bad.slice(0, 3).join(', ')) : P('');
  } },
  { id: 'noTokens', cat: 'info', weight: 2, must: true, run: f => {
      const all = Object.values(f.files).map(x => x.text).concat(Object.values(f.workflows)).join('\n');
      const hit = /\bghp_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}|\bglpat-[\w-]{20,}|\bAKIA[0-9A-Z]{16}\b|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----|\bxox[bpas]-[\w-]{10,}|\bsk_live_[\w]{20,}/.test(all);
      return hit ? F('') : P('');
  } },
  { id: 'gitignore', cat: 'info', weight: 1, run: f => yes(has(f, /^\.gitignore$/)) },
  { id: 'secretScan', cat: 'info', weight: 1, run: f => yes(/gitleaks|trufflehog|detect-secrets|secret[-_ ]scan|ggshield/i.test(flowText(f)) || has(f, /(^|\/)\.?gitleaks\.toml$|\.secrets\.baseline$/)) },
  { id: 'signed', cat: 'info', weight: 2, run: f => {
      if (!f.commits.length) return F('0');
      const r = f.commits.filter(c => c.verified).length / f.commits.length;
      const pct = Math.round(r * 100) + ' %';
      return r >= 0.5 ? P(pct) : r >= 0.2 ? H(pct) : F(pct);
  } },

  // GDPR
  { id: 'privacy', cat: 'gdpr', weight: 3, must: true, run: f => {
      if (!personal(f)) return P('declared-none');
      return f.files.privacy ? P(f.files.privacy.path) : F('');
  } },
  { id: 'controller', cat: 'gdpr', weight: 1, run: f => !personal(f) ? NA('') : !f.files.privacy ? F('') :
      yes(/controller|responsable (du|de) traitement|verantwortlich|Verantwortliche/i.test(text(f, 'privacy')) && /@|contact|kontakt/i.test(text(f, 'privacy'))) },
  { id: 'basis', cat: 'gdpr', weight: 1, run: f => !personal(f) ? NA('') :
      yes(/legal basis|lawful basis|art(icle|\.)?\s*6|base (l[ée]gale|juridique)|licéité|Rechtsgrundlage/i.test(text(f, 'privacy'))) },
  { id: 'retention', cat: 'gdpr', weight: 1, run: f => !personal(f) ? NA('') :
      yes(/retention|retain|kept for|deleted after|dur[ée]e de conservation|conserv[ée]|Speicherdauer|aufbewahr|gel[öo]scht/i.test(text(f, 'privacy'))) },
  { id: 'rights', cat: 'gdpr', weight: 1, run: f => !personal(f) ? NA('') :
      yes(/right (of|to) access|erasure|rectification|portability|droit d.acc[eè]s|effacement|Auskunft|L[öo]schung/i.test(text(f, 'privacy'))) },
  { id: 'authority', cat: 'gdpr', weight: 1, run: f => !personal(f) ? NA('') :
      yes(COMPLAIN.test(text(f, 'privacy'))) },
  { id: 'transfers', cat: 'gdpr', weight: 1, run: f => !personal(f) ? NA('') :
      yes(/transfer|outside the (EU|EEA)|third countr|transfert|pays tiers|Drittl[äa]nd|[ÜU]bermittlung|hosted in|h[ée]berg/i.test(text(f, 'privacy'))) },
  { id: 'noTrackers', cat: 'gdpr', weight: 2, run: f => {
      const repoHit = TRACKERS.test(text(f, 'html1'));
      if (repoHit) return F('repo');
      if (siteOK(f)) return yes(!f.site.trackers, f.site.trackers ? 'site' : '');
      return f.files.html1 ? P('repo') : f.site ? U('') : NA('');
  } },
  { id: 'noThirdParty', cat: 'gdpr', weight: 2, run: f => {
      const fonts = /fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(text(f, 'html1')) || (siteOK(f) && f.site.thirdParty.some(h => /fonts\.(googleapis|gstatic)\.com/.test(h)));
      if (fonts) return F('Google Fonts');
      if (siteOK(f)) { const n = f.site.thirdParty.length; return n === 0 ? P('0') : n <= 2 ? H(f.site.thirdParty.join(', ')) : F(n + ''); }
      return f.site ? U('') : f.files.html1 ? P('repo') : NA('');
  } },

  // EU law
  { id: 'licence', cat: 'eu', weight: 3, must: true, run: f => {
      const t = text(f, 'license');
      const id = f.meta.spdx || (/European Union Public Licen[cs]e/i.test(t) ? 'EUPL' : /MIT License|Permission is hereby granted/i.test(t) ? 'MIT'
        : /Apache License/i.test(t) ? 'Apache' : /GNU AFFERO/i.test(t) ? 'AGPL' : /GNU LESSER/i.test(t) ? 'LGPL' : /GNU GENERAL PUBLIC/i.test(t) ? 'GPL'
        : /Mozilla Public License/i.test(t) ? 'MPL' : /BSD/i.test(t) ? 'BSD' : /CC0|Creative Commons Zero/i.test(t) ? 'CC0' : /ISC License/i.test(t) ? 'ISC' : '');
      return id ? P(id) : f.files.license ? H('?') : F('');
  } },
  { id: 'reuse', cat: 'eu', weight: 1, run: f => yes(has(f, /^REUSE\.toml$|^\.reuse\/dep5$/) && has(f, /^LICENSES\//)) },
  { id: 'craVuln', cat: 'eu', weight: 2, run: f => {
      const t = text(f, 'security');
      if (!t) return F('');
      const timeline = /\b\d+\s*(working |business )?(days?|hours?|jours?|heures?|Tage[n]?|Stunden)\b/i.test(t);
      const disclose = /disclos|advisor|CVE|coordinated|divulgation|Offenlegung/i.test(t);
      return timeline && disclose ? P('') : timeline || disclose ? H('') : F('');
  } },
  { id: 'craSupport', cat: 'eu', weight: 1, run: f => yes(/supported versions?|support(ed)? (period|until|for)|end of life|versions? (prises en charge|support[ée]es)|unterst[üu]tzte Versionen|Supportzeitraum/i.test(text(f, 'security') + text(f, 'readme'))) },
  { id: 'a11y', cat: 'eu', weight: 2, run: f => {
      if (f.decl.userInterface === false) return NA('declared');
      if (f.files.a11y) return P(f.files.a11y.path);
      return /accessibility statement|WCAG|EN 301 549|d[ée]claration d.accessibilit[ée]|Erkl[äa]rung zur Barrierefreiheit/i.test(text(f, 'readme')) ? H('readme') : F('');
  } },
  { id: 'notice', cat: 'eu', weight: 1, run: f => yes(has(f, /^(NOTICE|THIRD[-_]PARTY[-_\w]*|CREDITS)(\.md|\.txt)?$|^docs\/(credits|third-party)[\w-]*\.md$|^LICENSES\//i)) },

  // National law (0.4.0): the countries in roost.json ("countries": ["LU", "GM"]); Luxembourg when none is given
  { id: 'legalNotice', cat: 'nat', weight: 2, run: f => {
      if (!needsLegalNotice(cs(f))) return NA(cs(f).join(', '));
      if (f.decl.website === false || (!f.site && !f.meta.homepage && f.decl.personalData === false)) return NA('');
      return f.files.legal ? P(f.files.legal.path) : /legal notice|imprint|impressum|mentions l[ée]gales/i.test(text(f, 'readme') + text(f, 'privacy')) ? H('') : F('');
  } },
  { id: 'natAuthority', cat: 'nat', weight: 1, run: f => {
      if (!personal(f)) return NA('');
      const { named, missing } = authoritiesNamed(cs(f), text(f, 'privacy'));
      if (!named.length && !missing.length) return NA(cs(f).join(', '));
      // Partly done when the notice names some authority (another country's, or in general words): people can complain, but not to the right body.
      const some = named.length || COMPLAIN.test(text(f, 'privacy'));
      return !missing.length ? P(named.join(', ')) : some ? H(missing.join(', ')) : F(missing.join(', '));
  } },
  { id: 'langNational', cat: 'nat', weight: 2, run: f => {
      const want = nationalLangs(cs(f));
      if (!want.length) return NA('en');
      const got = want.filter(l => has(f, langRe(l)));
      return got.length === want.length ? P(got.join(', ')) : got.length ? H(got.join(', ')) : F(want.join(', '));
  } },
  { id: 'langExtra', cat: 'nat', weight: 1, run: f => {
      const want = extraLangs(cs(f));
      if (!want.length) return NA('');
      const got = want.filter(l => has(f, langRe(l)));
      return got.length === want.length ? P(got.join(', ')) : got.length ? H(got.join(', ')) : F(want.join(', '));
  } },

  // documentation
  { id: 'readme', cat: 'docs', weight: 2, must: true, run: f => {
      const w = (text(f, 'readme').match(/\p{L}[\p{L}'’-]*/gu) || []).length;
      return w >= 300 ? P(w + '') : w >= 100 ? H(w + '') : F(w + '');
  } },
  { id: 'sections', cat: 'docs', weight: 2, run: f => {
      const t = text(f, 'readme');
      const inst = /^#{1,4}.*(install|setup|set up|getting started|quick ?start|d[ée]marr|installation|Einrichtung)/im.test(t);
      const use = /^#{1,4}.*(usage|use|using|how to|utilis|Verwendung|Nutzung|guide|documentation)/im.test(t);
      return inst && use ? P('') : inst || use ? H('') : F('');
  } },
  { id: 'readable', cat: 'docs', weight: 2, run: f => {
      const t = text(f, 'readme').replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, ' ').replace(/^\s*([#>|*-]|\d+\.).*$/gm, m => /^\s*[*-]\s+\S/.test(m) || /^\s*\d+\./.test(m) ? m + '.' : ' ');
      const sentences = t.split(/[.!?]+\s/).map(s => (s.match(/\p{L}+/gu) || []).length).filter(n => n >= 3);
      if (sentences.length < 5) return F('');
      const avg = sentences.reduce((a, b) => a + b, 0) / sentences.length;
      return avg <= 20 ? P(avg.toFixed(1)) : avg <= 28 ? H(avg.toFixed(1)) : F(avg.toFixed(1));
  } },
  { id: 'contributing', cat: 'docs', weight: 1, run: f => yes(!!f.files.contrib) },
  { id: 'conduct', cat: 'docs', weight: 1, run: f => yes(!!f.files.coc) },
  { id: 'docsDir', cat: 'docs', weight: 1, run: f => yes(f.paths.filter(p => /^(docs?|documentation|guides?)\//i.test(p) && /\.(md|rst|adoc|html|txt)$/i.test(p)).length >= 3) },
  { id: 'about', cat: 'docs', weight: 1, run: f => {
      const d = f.meta.description.length >= 20, h = !!f.meta.homepage || f.meta.topics.length > 0;
      return d && h ? P('') : d || h ? H('') : F('');
  } },
  { id: 'translated', cat: 'docs', weight: 1, run: f => yes(has(f, /^readme[._-](?!en\b)[a-z]{2}(-[a-z]{2})?\.(md|rst|txt)$/i) || has(f, /^docs\/(fr|de|lb|nl|es|it|pt)\//i)) },

  // other standards
  { id: 'publiccode', cat: 'standards', weight: 1, run: f => yes(!!f.files.publiccode && /publiccodeYmlVersion/i.test(text(f, 'publiccode'))) },
  { id: 'repoSecTxt', cat: 'standards', weight: 1, run: f => yes(!!f.files.sectxt || (siteOK(f) && !!f.site.securityTxt)) },
  { id: 'htmlLang', cat: 'standards', weight: 1, run: f => {
      if (siteOK(f)) return yes(f.site.lang, 'site');
      if (f.files.html1) return yes(/<html[^>]*\blang\s*=/i.test(text(f, 'html1')), 'repo');
      return NA('');
  } },
  { id: 'insights', cat: 'standards', weight: 1, run: f => yes(has(f, /(^|\/)security-insights\.ya?ml$|^SECURITY-INSIGHTS\.ya?ml$/i)) },

  // independent tests
  { id: 'scorecardScore', cat: 'external', weight: 2, run: f => {
      const x = f.ext && f.ext.scorecard;
      if (!f.ext) return U('');
      if (!x) return NA('no-github');
      if (x.error) return U('');
      if (x.missing) return F('not published');
      return x.score >= 7 ? P(x.score + '/10') : x.score >= 5 ? H(x.score + '/10') : F(x.score + '/10');
  } },
  { id: 'bestPracticesLevel', cat: 'external', weight: 2, run: f => {
      const x = f.ext && f.ext.bestPractices;
      if (!f.ext) return U('');
      if (!x) return F('');
      if (x.error) return U('');
      return /gold|silver/i.test(x.level) ? P(x.level) : /passing/i.test(x.level) ? H(x.level) : F((x.tiered ?? 0) + ' %');
  } },
  { id: 'observatory', cat: 'external', weight: 2, run: f => {
      const x = f.ext && f.ext.observatory;
      if (!f.ext) return U('');
      if (!x) return f.site ? U('') : NA('no-website');
      if (x.error || x.score == null) return U('');
      return x.score >= 90 ? P(x.grade) : x.score >= 70 ? H(x.grade) : F(x.grade);
  } },
  { id: 'reuseApi', cat: 'external', weight: 1, run: f => {
      const x = f.ext && f.ext.reuse;
      if (!f.ext || !x || x.error) return U('');
      if (x.unregistered) return F('not registered');
      return x.status === 'compliant' ? P('') : F(x.status);
  } },

  // Digital Public Goods Standard (leave out with {"dpg": false} in roost.json)
  { id: 'dpgListed', cat: 'dpg', weight: 2, run: f => {
      if (f.decl.dpg === false) return NA('declared');
      const x = f.ext && f.ext.dpg;
      if (x && x.stage === 'dpg') return P(x.id);
      if (x && x.stage === 'nominee') return H(x.id);
      if (f.decl.dpgApplication) return H('applied ' + String(f.decl.dpgApplication).slice(0, 20));
      if (!x || x.error) return U('');
      return F('');
  } },
  { id: 'ownership', cat: 'dpg', weight: 1, run: f => f.decl.dpg === false ? NA('') :
      has(f, /^(GOVERNANCE|MAINTAINERS|OWNERS)(\.md)?$|(^|\/)CODEOWNERS$/i) ? P('') : (/repoOwner|mainCopyrightOwner/.test(text(f, 'publiccode')) || has(f, /^NOTICE/)) ? H('') : F('') },
  { id: 'dataExport', cat: 'dpg', weight: 1, run: f => f.decl.dpg === false ? NA('') :
      yes(/\bexport|download (your|all|their) (data|work)|data portability|portabilit[ée]|exporter|exportieren|Export\b/i.test(text(f, 'readme') + text(f, 'privacy'))) },
  { id: 'harmPolicy', cat: 'dpg', weight: 1, run: f => {
      if (f.decl.dpg === false) return NA('');
      const terms = has(f, /(^|\/)(terms|moderation|acceptable[-_]use|content[-_]policy|safeguarding|abuse)[\w.-]*\.(md|html|txt)$/i);
      return f.files.coc && terms ? P('') : f.files.coc || terms ? H('') : F('');
  } },
  { id: 'sdg', cat: 'dpg', weight: 1, run: f => f.decl.dpg === false ? NA('') :
      yes(Array.isArray(f.decl.sdgs) && f.decl.sdgs.length > 0 || /\bSDGs?\b|sustainable development goal|objectifs? de d[ée]veloppement durable|Nachhaltigkeitsziel/i.test(text(f, 'readme') + text(f, 'publiccode'))) },
];

// ---------------------------------------------------------------- scoring
const VALUE = { pass: 1, partial: 0.5, fail: 0 };
export const LEVELS = ['working', 'bronze', 'silver', 'gold', 'platinum'];

// Area and overall scores from a list of check results.
export function scoreResults(results, cats = CATEGORIES) {
  const categories = cats.map(cat => {
    const rs = results.filter(r => r.cat === cat.id && r.status in VALUE);
    const total = rs.reduce((a, r) => a + r.weight, 0);
    const got = rs.reduce((a, r) => a + r.weight * VALUE[r.status], 0);
    const pending = results.some(r => r.cat === cat.id && r.status === 'unknown');
    return { id: cat.id, weight: cat.weight, score: total ? Math.round((got / total) * 100) : null, pending };
  });
  const scored = categories.filter(c => c.score != null);
  const wsum = scored.reduce((a, c) => a + c.weight, 0);
  const score = wsum ? Math.round(scored.reduce((a, c) => a + c.weight * c.score, 0) / wsum) : 0;
  const floor = scored.length ? Math.min(...scored.map(c => c.score)) : 0;
  return { categories, score, floor, provisional: categories.some(c => c.pending) };
}

// The level a set of results earns, and why not higher.
export function decide(results, sc = scoreResults(results), cats = CATEGORIES) {
  const gate = results.filter(r => r.cat === 'gate');
  const bad = gate.find(r => r.status !== 'pass');
  if (bad) return { tier: 'working', reason: { age: 'too-new', active: 'inactive', consent: 'no-consent', reachable: 'unreachable' }[bad.id] || bad.id };
  const mustFailed = results.filter(r => r.must && r.status === 'fail').map(r => r.id);
  if (mustFailed.length) return { tier: 'working', reason: 'must', mustFailed };
  const anyFail = results.some(r => r.status === 'fail');
  for (const t of TIERS) {
    if (sc.score < t.score || sc.floor < t.floor) continue;
    if (t.noFail && (anyFail || sc.provisional)) continue;
    return { tier: t.id, reason: '' };
  }
  return { tier: 'working', reason: 'score' };
}

export function evaluate(facts) {
  const now = new Date(facts.checkedAt);
  const results = CHECKS.map(c => {
    let r;
    try { r = c.run(facts, now); } catch (e) { r = U('error'); }
    return { id: c.id, cat: c.cat, weight: c.weight || 0, must: !!c.must, status: r.status, detail: r.detail || '' };
  });
  const sc = scoreResults(results);
  const d = decide(results, sc);
  const expires = new Date(now.getTime() + VALID_DAYS * DAY).toISOString();
  const ext = facts.ext || {};
  return {
    tool: 'dyson-roost', version: VERSION, criteria: CRITERIA_VERSION,
    repo: repoKey(facts.ref), url: facts.meta.web || `https://${repoKey(facts.ref)}`,
    platform: facts.ref.kind, checkedAt: facts.checkedAt, expires,
    tier: d.tier, reason: d.reason, mustFailed: d.mustFailed || [],
    score: sc.score, floor: sc.floor, provisional: sc.provisional,
    countries: facts.countries || ['LU'], eu: anyEU(facts.countries || ['LU']), // 0.4.0: the country profile used
    website: facts.site ? facts.site.url : '', created: facts.meta.created, commits90: facts.commits.length,
    optOut: facts.decl.optOut === true,
    latestRelease: latestRelease(facts.releaseTags || []),
    links: externalLinks(facts),
    categories: sc.categories, results,
    ext: { scorecard: ext.scorecard || null, bestPractices: ext.bestPractices || null, observatory: ext.observatory || null, dpg: ext.dpg || null },
  };
}

// The newest release by version number (not by date), e.g. { tag: 'v1.36.0', date }.
export function latestRelease(tags) {
  const ok = tags.filter(t => parseVersion(t.tag));
  if (!ok.length) return null;
  return ok.sort((a, b) => compareVersions(b.tag, a.tag))[0];
}
export function parseVersion(v) {
  const m = String(v || '').trim().match(/^v?(\d+)\.(\d+)(?:\.(\d+))?(?:[-+].*)?$/);
  return m ? [+m[1], +m[2], +(m[3] || 0)] : null;
}
export function compareVersions(a, b) {
  const x = parseVersion(a), y = parseVersion(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

// Where anyone can check the independent results for themselves.
export function externalLinks(facts) {
  const L = [];
  const sc = scorecardTarget(facts);
  if (sc) L.push({ id: 'scorecard', url: `https://scorecard.dev/viewer/?uri=${sc}` });
  const bp = bestPracticesId(facts);
  if (bp) L.push({ id: 'bestPractices', url: `https://www.bestpractices.dev/projects/${bp}` });
  const site = facts.decl.website || facts.meta.homepage;
  let host = '';
  try { host = site ? new URL(/^https?:/.test(site) ? site : 'https://' + site).hostname : ''; } catch { host = ''; }
  if (host) {
    L.push({ id: 'observatory', url: `https://developer.mozilla.org/en-US/observatory/analyze?host=${host}` });
    L.push({ id: 'internetnl', url: `https://internet.nl/site/${host}/` });
  }
  L.push({ id: 'reuse', url: `https://api.reuse.software/info/${repoKey(facts.ref)}` });
  if (facts.decl.dpg !== false) L.push({ id: 'dpg', url: facts.ext && facts.ext.dpg && facts.ext.dpg.id ? `https://www.digitalpublicgoods.net/r/${facts.ext.dpg.id}` : 'https://www.digitalpublicgoods.net/registry' });
  return L;
}

// ---------------------------------------------------------------- improvement plan
// For a report: the next level, what it needs, and the steps in the order that gets there fastest.
export function plan(report) {
  const results = report.results.map(r => ({ ...r }));
  const cats = report.categories.map(c => ({ id: c.id, weight: c.weight }));
  const now = new Date(report.checkedAt);
  const cur = LEVELS.indexOf(report.tier);
  const nextId = LEVELS[Math.min(cur + 1, LEVELS.length - 1)];
  const target = TIERS.find(t => t.id === nextId);
  const sc = scoreResults(results, cats);
  const out = { current: report.tier, next: cur < LEVELS.length - 1 ? nextId : null, wait: [], steps: [], needs: null };

  // Gate: things only time and regular work can fix.
  const age = results.find(r => r.id === 'age');
  if (age && age.status !== 'pass' && report.created) out.wait.push({ id: 'age', date: new Date(new Date(report.created).getTime() + MIN_AGE_DAYS * DAY).toISOString() });
  const act = results.find(r => r.id === 'active');
  if (act && act.status !== 'pass') out.wait.push({ id: 'active', weeks: Math.max(1, 4 - parseInt(act.detail, 10) || 0) });

  if (target) out.needs = {
    score: target.score, now: sc.score,
    areas: sc.categories.filter(c => c.score != null && c.score < target.floor).map(c => ({ id: c.id, score: c.score, need: target.floor })),
    noFail: !!target.noFail, provisional: sc.provisional && !!target.noFail,
  };

  const lowAreas = new Set(out.needs ? out.needs.areas.map(a => a.id) : []);
  const cand = results.filter(r => r.cat !== 'gate' && (r.status === 'fail' || r.status === 'partial')).map(r => {
    const sim = results.map(x => (x.id === r.id ? { ...x, status: 'pass' } : x));
    const s2 = scoreResults(sim, cats);
    return { id: r.id, cat: r.cat, status: r.status, must: r.must, gain: s2.score - sc.score, areaGain: (s2.categories.find(c => c.id === r.cat).score || 0) - (sc.categories.find(c => c.id === r.cat).score || 0), low: lowAreas.has(r.cat) };
  });
  cand.sort((a, b) => (b.must - a.must) || (b.low - a.low) || (b.gain - a.gain) || (b.areaGain - a.areaGain));

  // Mark the shortest set that reaches the next level (gate permitting).
  let sim = results.map(x => ({ ...x }));
  const reached = () => { const g = sim.map(x => (x.cat === 'gate' ? { ...x, status: 'pass' } : x)); return LEVELS.indexOf(decide(g, scoreResults(g, cats)).tier) > cur; };
  let done = !out.next || reached();
  for (const c of cand) {
    c.needed = !done;
    if (!done) { sim = sim.map(x => (x.id === c.id ? { ...x, status: 'pass' } : x)); done = reached(); }
  }
  out.steps = cand;
  out.reachable = done;
  return out;
}

export async function check(input, opt = {}) {
  return evaluate(await collect(input, opt));
}

export function isExpired(report, now = new Date()) {
  return new Date(report.expires) < now;
}
