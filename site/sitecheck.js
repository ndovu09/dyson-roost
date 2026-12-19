// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// The school-server check ("site check"): a badge for one installation of a project,
// for example a school's own Dyson-Nestbox server.
//
// - Consent first: the server publishes /.well-known/dyson-roost.json with "consent": true.
//   Without it nothing is checked or stored; when it disappears, the server leaves Dyson-Roost.
// - Only what anyone can see from outside: HTTPS, headers, DNS, published privacy and legal
//   notices, nothing loaded from other sites, and whether the installed version is current.
// - The code part comes from the project's own Dyson-Roost result.
// - The public sees the level only. The details are for whoever holds the server's key.

import { countryOf, needsLegalNotice, COUNTRIES } from './countries.js';
import { CHECKS, TIERS, VERSION, CRITERIA_VERSION, VALID_DAYS, checkSite, netChecks, scoreResults, decide, parseRepo, repoKey, isExpired, parseVersion, compareVersions } from './engine.js';

export const CONSENT_PATH = '/.well-known/dyson-roost.json';
const DAY = 86400000;

export const SITE_CATEGORIES = [
  { id: 'sweb',   weight: 1.5 },   // server security (headers, cookies, security.txt, Observatory)
  { id: 'snet',   weight: 1 },     // connection and DNS (TLS 1.3, IPv6, DNSSEC, CAA)
  { id: 'slegal', weight: 1.5 },   // privacy and legal notices, nothing from other sites
  { id: 'sup',    weight: 1 },     // installed version is current
  { id: 'scode',  weight: 1 },     // the software's own Dyson-Roost result
];

// A school server's address: a public host name, no IP address, no port.
export function parseHost(input) {
  let s = String(input || '').trim().toLowerCase();
  if (!s) throw new Error('bad-host');
  if (!/^https?:\/\//.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { throw new Error('bad-host'); }
  const h = u.hostname.replace(/\.$/, '');
  if (u.port || u.username || u.password) throw new Error('bad-host');
  if (!/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/.test(h)) throw new Error('bad-host');   // also rules out IP addresses
  if (/(^|\.)(localhost|local|internal|lan|home|test|example|invalid)$/.test(h)) throw new Error('bad-host');
  return h;
}

// Reads and checks the consent file. status: ok | missing (no file or no consent) | error (could not tell)
export async function readConsent(f, host) {
  let r;
  try { r = await f(`https://${host}${CONSENT_PATH}`, { headers: { Accept: 'application/json' } }); } catch { return { status: 'error' }; }
  if (r.status === 404 || r.status === 410) return { status: 'missing' };
  if (!r.ok) return { status: 'error' };
  let j;
  try { j = JSON.parse((await r.text()).slice(0, 20000)); } catch { return { status: 'missing', why: 'not-json' }; }
  if (!j || j.consent !== true) return { status: 'missing', why: 'no-consent' };
  const doc = { consent: true, listed: j.listed === true };
  try { doc.project = repoKey(parseRepo(String(j.project || ''))); } catch { return { status: 'missing', why: 'bad-project' }; }
  if (j.version != null) { const v = String(j.version).slice(0, 40); if (parseVersion(v)) doc.version = v; }
  if (/^[0-9a-f]{64}$/.test(String(j.detailsKeySha256 || ''))) doc.keyHash = String(j.detailsKeySha256);
  for (const k of ['privacyUrl', 'legalUrl']) {
    const v = sameSite(host, j[k]);
    if (v) doc[k] = v;
  }
  doc.country = countryOf(j); // 0.4.0: "country": "GM" – Luxembourg when none is given
  if (typeof j.contact === 'string' && /^(mailto:[^\s<>"]{3,200}|https:\/\/[^\s<>"]{3,300})$/.test(j.contact)) doc.contact = j.contact;
  return { status: 'ok', doc };
}
// Notice addresses must be on the school's own host (a path, or a full https address there).
function sameSite(host, v) {
  if (typeof v !== 'string' || !v) return null;
  try {
    const u = new URL(v, `https://${host}/`);
    if (u.protocol !== 'https:' || u.hostname !== host || u.port) return null;
    u.hash = '';
    return u.href;
  } catch { return null; }
}

async function getText(f, url) {
  try {
    const r = await f(url, { headers: { Accept: 'text/html,text/plain,text/markdown' } });
    if (!r.ok) return { status: r.status, text: '' };
    return { status: r.status, text: (await r.text()).slice(0, 400000) };
  } catch { return { status: 0, text: '' }; }
}

// Everything the site check needs. opt: { fetch, now, net, projectReport }
export async function collectInstall(host, opt = {}) {
  const f = opt.fetch || globalThis.fetch.bind(globalThis);
  const now = opt.now ? new Date(opt.now) : new Date();
  const consent = opt.consent || await readConsent(f, host);
  const facts = { kind: 'site', host, checkedAt: now.toISOString(), consent, site: null, ext: {}, pages: {}, files: {}, paths: [], decl: {}, project: opt.projectReport || null };
  if (consent.status !== 'ok') return facts;
  facts.site = await checkSite(f, `https://${host}/`);
  const jobs = [];
  if (facts.site.reached) {
    jobs.push((async () => { facts.ext.net = await (opt.net || netChecks)(host, f); })());
    jobs.push((async () => {
      facts.ext.observatory = { host };
      try {
        const r = await f(`https://observatory-api.mdn.mozilla.net/api/v2/scan?host=${encodeURIComponent(host)}`, { method: 'POST', headers: { Accept: 'application/json' } });
        const j = r.ok ? await r.json() : null;
        if (!j || j.error || j.score == null) facts.ext.observatory.error = true; else { facts.ext.observatory.grade = j.grade; facts.ext.observatory.score = j.score; }
      } catch { facts.ext.observatory.error = true; }
    })());
  }
  for (const k of ['privacyUrl', 'legalUrl']) if (consent.doc[k]) jobs.push((async () => { facts.pages[k] = await getText(f, consent.doc[k]); })());
  await Promise.all(jobs);
  return facts;
}

// ---------------------------------------------------------------- checks
const P = d => ({ status: 'pass', detail: d || '' }), F = d => ({ status: 'fail', detail: d || '' }), H = d => ({ status: 'partial', detail: d || '' }), U = d => ({ status: 'unknown', detail: d || '' });
const NA = d => ({ status: 'na', detail: d || '' });
const country = f => (f.consent && f.consent.doc && f.consent.doc.country) || 'LU';
const plain = t => String(t || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
const reuse = (id, cat, weight, extra = {}) => ({ ...CHECKS.find(c => c.id === id), cat, weight, ...extra });

export const SITE_CHECKS = [
  { id: 'consent', cat: 'gate', must: true, run: f => (f.consent.status === 'ok' ? P(f.consent.doc.listed ? 'listed' : 'unlisted') : F(f.consent.why || f.consent.status)) },
  { id: 'reachable', cat: 'gate', must: true, run: f => (f.site && f.site.reached ? P(String(f.site.status)) : F((f.site && f.site.error) || '')) },

  reuse('https', 'sweb', 2, { must: true }), reuse('hsts', 'sweb', 2), reuse('csp', 'sweb', 2), reuse('nosniff', 'sweb', 1),
  reuse('referrer', 'sweb', 1), reuse('framing', 'sweb', 1), reuse('cookies', 'sweb', 1), reuse('secTxt', 'sweb', 1), reuse('observatory', 'sweb', 2),

  reuse('tls13', 'snet', 1), reuse('ipv6', 'snet', 1), reuse('dnssec', 'snet', 1), reuse('caa', 'snet', 1),

  { id: 'sitePrivacy', cat: 'slegal', weight: 3, must: true, run: f => {
      const pg = f.pages.privacyUrl;
      if (!f.consent.doc || !f.consent.doc.privacyUrl) return F('no address');
      if (!pg || !pg.text) return F(pg && pg.status ? 'HTTP ' + pg.status : 'unreachable');
      const t = plain(pg.text);
      const n = [/controller|responsable (du|de) traitement|verantwortlich|Verantwortliche/i,
        /legal basis|lawful basis|art(icle|\.)?\s*6|base (l[ée]gale|juridique)|Rechtsgrundlage/i,
        /retention|kept for|deleted after|dur[ée]e de conservation|conserv[ée]|Speicherdauer|aufbewahr|gel[öo]scht/i,
        /right (of|to) access|erasure|rectification|droit d.acc[eè]s|effacement|Auskunft|L[öo]schung/i,
        // 0.4.0: the authority of the server's country, or the right to complain in general words
        { test: (x) => (COUNTRIES[country(f)].authority || /$^/).test(x) || /supervisory authority|data protection authority|autorit[ée] de contr[ôo]le|Aufsichtsbeh[öo]rde/i.test(x) }].filter(re => re.test(t)).length;
      return n >= 4 ? P(n + '/5') : n >= 2 ? H(n + '/5') : F(n + '/5');
  } },
  { id: 'siteLegal', cat: 'slegal', weight: 2, must: true, run: f => {
      const pg = f.pages.legalUrl;
      // 0.4.0: required where the law asks for one (LU, FR, DE, GB); elsewhere it only counts when the server gives one
      if (!needsLegalNotice([country(f)]) && !(f.consent.doc && f.consent.doc.legalUrl)) return NA(country(f));
      if (!f.consent.doc || !f.consent.doc.legalUrl) return F('no address');
      if (!pg || !pg.text) return F(pg && pg.status ? 'HTTP ' + pg.status : 'unreachable');
      const t = plain(pg.text);
      const address = /\b(L-?\s?\d{4}|F-?\s?\d{5}|D-?\s?\d{5}|\d{4,5})\s+\p{L}/u.test(t)
        || /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/.test(t) || /\bP\.?\s?O\.?\s?Box\s+\d+/i.test(t); // 0.4.0: UK postcodes, P.O. boxes (The Gambia)
      const reach = /@|\+?\d[\d\s().-]{7,}\d|t[ée]l[ée]phone|Telefon/i.test(t);
      const host = /host|h[ée]berg|Hosting|Hoster/i.test(t);
      const n = [address, reach, host].filter(Boolean).length;
      return n === 3 ? P('') : n >= 1 ? H(n + '/3') : F('');
  } },
  reuse('noThirdParty', 'slegal', 2), reuse('noTrackers', 'slegal', 2), reuse('htmlLang', 'slegal', 1),

  { id: 'versionCurrent', cat: 'sup', weight: 3, run: (f, now) => {
      const inst = f.consent.doc && f.consent.doc.version;
      const latest = f.project && f.project.latestRelease;
      if (!inst) return F('no version');
      if (!latest) return U('');
      if (compareVersions(inst, latest.tag) >= 0) return P(inst);
      const age = (now - new Date(latest.date)) / DAY;
      return age < 30 ? H(`${inst} → ${latest.tag}`) : F(`${inst} → ${latest.tag}`);
  } },
  { id: 'projectCode', cat: 'scode', weight: 3, run: (f, now) => {
      const p = f.project;
      if (!p || isExpired(p, now)) return U('');
      const d = `${p.tier} ${p.score}`;
      return p.score >= 90 ? P(d) : p.score >= 75 ? H(d) : F(d);
  } },
];

export function evaluateSite(facts) {
  const now = new Date(facts.checkedAt);
  const results = SITE_CHECKS.map(c => {
    let r;
    try { r = c.run(facts, now); } catch { r = U('error'); }
    return { id: c.id, cat: c.cat, weight: c.weight || 0, must: !!c.must, status: r.status, detail: r.detail || '' };
  });
  const sc = scoreResults(results, SITE_CATEGORIES);
  const d = decide(results, sc);
  const doc = facts.consent.doc || {};
  return {
    kind: 'site', tool: 'dyson-roost', version: VERSION, criteria: CRITERIA_VERSION,
    host: facts.host, url: `https://${facts.host}/`, project: doc.project || null,
    installed: doc.version || null, latest: facts.project && facts.project.latestRelease ? facts.project.latestRelease.tag : null,
    listed: !!doc.listed, contact: doc.contact || null, country: doc.country || 'LU', // 0.4.0
    checkedAt: facts.checkedAt, expires: new Date(now.getTime() + VALID_DAYS * DAY).toISOString(),
    tier: d.tier, reason: d.reason, mustFailed: d.mustFailed || [],
    score: sc.score, floor: sc.floor, provisional: sc.provisional,
    categories: sc.categories, results,
    links: [
      { id: 'observatory', url: `https://developer.mozilla.org/en-US/observatory/analyze?host=${facts.host}` },
      { id: 'internetnl', url: `https://internet.nl/site/${facts.host}/` },
    ],
  };
}

export async function checkInstall(host, opt = {}) {
  return evaluateSite(await collectInstall(parseHost(host), opt));
}

// What anyone may see about a school's server: its level, never the details.
export function publicSite(report, now = new Date()) {
  if (!report) return null;
  return { kind: 'site', host: report.host, project: report.project, tier: isExpired(report, now) ? 'expired' : report.tier,
    checkedAt: report.checkedAt, expires: report.expires, listed: report.listed };
}

export const SITE_TIERS = TIERS;
