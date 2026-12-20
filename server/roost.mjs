// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// The Dyson-Roost service. Node 22+, no dependencies.
//
// - Projects added on the site stay on the list.
// - Each one is checked again at least once a week (and after a push, through the webhook).
// - Badges are drawn live from the latest result, so they move up, down or expire on their own.
// - Every badge links to /r/<host>/<owner>/<repo>, where anyone can verify the result.
// - The server keeps no record of visitors: no access log, no IP addresses on disk.

import http from 'node:http';
import { readFile, writeFile, mkdir, rename, rm } from 'node:fs/promises';
import { join, resolve, extname, dirname, sep } from 'node:path';
import { createHash, timingSafeEqual, randomBytes } from 'node:crypto';
import { check, parseRepo, repoKey, isExpired, VERSION, CRITERIA_VERSION } from '../site/engine.js';
import { checkInstall, readConsent, parseHost, publicSite } from '../site/sitecheck.js';
import { guardFetch } from './guard.mjs';
import { badgeSVG, sealSVG } from '../site/badge.js';
import { LANGS } from '../site/i18n.js';

const HOUR = 3600000, DAY = 24 * HOUR;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon' };
const KEY_RE = '([a-z0-9.-]+\\.[a-z]{2,})/([\\w.-]+)/([\\w.-]+?)';
const hash = s => createHash('sha256').update(s).digest('hex');

export function createRoost(opt = {}) {
  const cfg = {
    dataDir: resolve(opt.dataDir || 'data'),
    siteDir: resolve(opt.siteDir || new URL('../site', import.meta.url).pathname),
    publicUrl: (opt.publicUrl || 'http://localhost:8080').replace(/\/+$/, ''),
    fetch: opt.guard === false ? (opt.fetch || globalThis.fetch.bind(globalThis)) : guardFetch(opt.fetch || globalThis.fetch.bind(globalThis), opt.lookup),
    net: opt.net,
    now: opt.now || (() => new Date()),
    tokens: opt.tokens || {},
    adminToken: opt.adminToken || '',
    maxProjects: opt.maxProjects || 2000,
    maxSites: opt.maxSites || 2000,
    recheckMs: opt.recheckMs ?? HOUR,          // shortest time between manual rechecks
    tickMs: opt.tickMs ?? 5 * 60000,
    addPerHour: opt.addPerHour ?? 10,
    trustProxy: !!opt.trustProxy,
    seedFile: opt.seedFile,
  };
  const projects = new Map();   // key -> { key, url, added, lastCheck, lastOk, nextCheck, failures, status }
  const reports = new Map();    // key -> latest report (loaded lazily)
  const sites = new Map();      // host -> { host, project, listed, keyHash, added, lastCheck, nextCheck, failures, status }
  const siteReports = new Map();
  const queue = [];
  let running = null, timer = null, salt = randomBytes(16), saltDay = 0;
  const limits = new Map();
  const now = () => cfg.now();

  // ------------------------------------------------------------ storage
  const pFile = () => join(cfg.dataDir, 'projects.json');
  const rFile = k => join(cfg.dataDir, 'reports', ...k.split('/')) + '.json';
  const hFile = k => join(cfg.dataDir, 'history', ...k.split('/')) + '.json';
  async function writeJSON(file, data) {
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
    await writeFile(tmp, JSON.stringify(data, null, 1));
    await rename(tmp, file);
  }
  const readJSON = async (file, dflt) => { try { return JSON.parse(await readFile(file, 'utf8')); } catch { return dflt; } };
  let saving = Promise.resolve();   // one write of projects.json at a time, always the latest state
  const saveProjects = () => (saving = saving.catch(() => {}).then(() => writeJSON(pFile(), [...projects.values()])));
  const sFile = () => join(cfg.dataDir, 'sites.json');
  const srFile = h => join(cfg.dataDir, 'site-reports', h + '.json');
  const shFile = h => join(cfg.dataDir, 'site-history', h + '.json');
  let savingSites = Promise.resolve();
  const saveSites = () => (savingSites = savingSites.catch(() => {}).then(() => writeJSON(sFile(), [...sites.values()])));
  async function getSiteReport(h) {
    if (!siteReports.has(h)) { const r = await readJSON(srFile(h), null); if (r) siteReports.set(h, r); }
    return siteReports.get(h) || null;
  }
  async function getReport(k) {
    if (!reports.has(k)) { const r = await readJSON(rFile(k), null); if (r) reports.set(k, r); }
    return reports.get(k) || null;
  }

  // The next weekly check: 6 days plus a fixed spread of up to 20 hours per project, so never more than 7 days.
  const nextAfter = (k, t) => new Date(t.getTime() + 6 * DAY + (parseInt(hash(k).slice(0, 6), 16) % 20) * HOUR).toISOString();

  async function load() {
    for (const p of await readJSON(pFile(), [])) projects.set(p.key, p);
    for (const s of await readJSON(sFile(), [])) sites.set(s.host, s);
    if (!projects.size && cfg.seedFile) {
      const t = await readFile(cfg.seedFile, 'utf8').catch(() => '');
      for (const line of t.split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean)) {
        try { const ref = parseRepo(line); const k = repoKey(ref); projects.set(k, newProject(k, `https://${k}`)); } catch { /* skip */ }
      }
      await saveProjects();
    }
  }
  const newProject = (k, url) => ({ key: k, url, added: now().toISOString(), lastCheck: null, lastOk: null, nextCheck: now().toISOString(), failures: 0, status: 'queued' });

  // ------------------------------------------------------------ checking
  function enqueue(k, front = false) {
    if (queue.includes(k) || (running && running.key === k)) return;
    front ? queue.unshift(k) : queue.push(k);
    pump();
  }
  function pump() {
    if (running || !queue.length) return;
    const k = queue.shift();
    if (k.startsWith('site:')) {
      const s = sites.get(k.slice(5));
      if (!s) return pump();
      running = { key: k, promise: runSiteCheck(s).finally(() => { running = null; pump(); }) };
      return;
    }
    const p = projects.get(k);
    if (!p) return pump();
    running = { key: k, promise: runCheck(p).finally(() => { running = null; pump(); }) };
  }
  async function runCheck(p) {
    const t = now();
    let ref;
    try { ref = parseRepo(p.url); } catch { ref = parseRepo(p.key); }
    const token = ref.host === 'github.com' ? cfg.tokens.github : cfg.tokens.codeberg;
    try {
      const report = await check(ref, { fetch: cfg.fetch, token, now: t.toISOString(), net: cfg.net });
      if (report.optOut) { await remove(p.key); return; }
      report.code = hash(JSON.stringify({ ...report, code: undefined })).slice(0, 16);
      reports.set(p.key, report);
      await writeJSON(rFile(p.key), report);
      const hist = await readJSON(hFile(p.key), []);
      hist.push({ at: report.checkedAt, tier: report.tier, score: report.score });
      await writeJSON(hFile(p.key), hist.slice(-104));
      Object.assign(p, { lastCheck: t.toISOString(), lastOk: t.toISOString(), nextCheck: nextAfter(p.key, t), failures: 0, status: 'ok', url: report.url || p.url });
    } catch (e) {
      const had = await getReport(p.key);
      if (e.message === 'not-found' && !had) { await remove(p.key); return; }
      p.failures = (p.failures || 0) + 1;
      p.lastCheck = t.toISOString();
      p.nextCheck = new Date(t.getTime() + 6 * HOUR).toISOString();
      p.status = p.failures >= 5 ? 'unreachable' : had ? 'ok' : 'retrying';
      console.error(`dyson-roost: ${p.key}: ${e.message}`);
    }
    if (projects.has(p.key)) await saveProjects();
  }
  function tick() {
    const t = now().getTime();
    for (const p of projects.values()) if (!p.nextCheck || new Date(p.nextCheck).getTime() <= t) enqueue(p.key);
    for (const s of sites.values()) if (!s.nextCheck || new Date(s.nextCheck).getTime() <= t) enqueue('site:' + s.host);
  }

  // A school's server. Consent is read again at every check; without it the server leaves Dyson-Roost.
  async function runSiteCheck(s) {
    const t = now();
    const consent = await readConsent(cfg.fetch, s.host);
    if (consent.status === 'missing') { await removeSite(s.host); return; }
    if (consent.status !== 'ok') return siteFailed(s, t, 'consent file unreachable');
    // The code part comes from the project's own result; add the project if Dyson-Roost does not know it yet.
    const pk = consent.doc.project;
    if (!projects.has(pk) && projects.size < cfg.maxProjects) { projects.set(pk, newProject(pk, `https://${pk}`)); await saveProjects(); enqueue(pk, true); }
    try {
      const report = await checkInstall(s.host, { fetch: cfg.fetch, now: t.toISOString(), net: cfg.net, consent, projectReport: await getReport(pk) });
      report.code = hash(JSON.stringify({ ...report, code: undefined })).slice(0, 16);
      siteReports.set(s.host, report);
      await writeJSON(srFile(s.host), report);
      const hist = await readJSON(shFile(s.host), []);
      hist.push({ at: report.checkedAt, tier: report.tier, score: report.score });
      await writeJSON(shFile(s.host), hist.slice(-104));
      Object.assign(s, { project: pk, listed: consent.doc.listed, keyHash: consent.doc.keyHash || null, lastCheck: t.toISOString(), lastOk: t.toISOString(), nextCheck: nextAfter('site:' + s.host, t), failures: 0, status: 'ok' });
      await saveSites();
    } catch (e) { await siteFailed(s, t, e.message); }
  }
  async function siteFailed(s, t, why) {
    s.failures = (s.failures || 0) + 1;
    s.lastCheck = t.toISOString();
    s.nextCheck = new Date(t.getTime() + 6 * HOUR).toISOString();
    s.status = s.failures >= 5 ? 'unreachable' : 'retrying';
    console.error(`dyson-roost: site ${s.host}: ${why}`);
    await saveSites();
  }
  async function removeSite(h) {
    sites.delete(h); siteReports.delete(h);
    const i = queue.indexOf('site:' + h); if (i >= 0) queue.splice(i, 1);
    await rm(srFile(h), { force: true }); await rm(shFile(h), { force: true });
    await saveSites();
  }
  async function remove(k) {
    projects.delete(k); reports.delete(k);
    const i = queue.indexOf(k); if (i >= 0) queue.splice(i, 1);
    await rm(rFile(k), { force: true }); await rm(hFile(k), { force: true });
    await saveProjects();
  }

  // ------------------------------------------------------------ http helpers
  const SEC = {
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
  function send(res, status, body, headers = {}) {
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    res.writeHead(status, { ...SEC, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': buf.length, ...headers });
    res.end(res.req.method === 'HEAD' ? undefined : buf);
  }
  // Pages and their scripts: browsers may keep a copy but must ask each time whether it is still current
  // (a cheap 304 when nothing changed), so after an update nobody gets the new page with old scripts.
  function sendFile(req, res, data, headers) {
    const etag = '"' + createHash('sha256').update(data).digest('hex').slice(0, 20) + '"';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' }); return res.end(); }
    return send(res, 200, data, { ...headers, 'Cache-Control': 'no-cache', ETag: etag });
  }
  async function body(req) {
    let n = 0; const parts = [];
    for await (const c of req) { n += c.length; if (n > 4096) throw new Error('too-big'); parts.push(c); }
    return Buffer.concat(parts).toString('utf8');
  }
  function clientId(req) {
    const d = Math.floor(Date.now() / DAY);
    if (d !== saltDay) { salt = randomBytes(16); saltDay = d; limits.clear(); }
    const ip = (cfg.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || '';
    return createHash('sha256').update(salt).update(ip).digest('hex').slice(0, 16);   // never written anywhere
  }
  function limited(req, max) {
    const id = clientId(req), t = Date.now(), e = limits.get(id) || { n: 0, reset: t + HOUR };
    if (t > e.reset) { e.n = 0; e.reset = t + HOUR; }
    e.n++; limits.set(id, e);
    return e.n > max;
  }
  const isAdmin = req => {
    const a = Buffer.from(String(req.headers.authorization || '')), b = Buffer.from('Bearer ' + cfg.adminToken);
    return cfg.adminToken.length >= 24 && a.length === b.length && timingSafeEqual(a, b);
  };
  function summary(p, r) {
    return { key: p.key, url: p.url, added: p.added, status: p.status, lastCheck: p.lastCheck, nextCheck: p.nextCheck,
      checking: (running && running.key === p.key) || queue.includes(p.key),
      tier: r ? (isExpired(r, now()) ? 'expired' : r.tier) : null, score: r ? r.score : null, checkedAt: r ? r.checkedAt : null, expires: r ? r.expires : null, provisional: r ? r.provisional : null };
  }

  // index.html with the right base address, the public URL, and CSP hashes for its inline scripts
  let page = null;
  async function indexPage() {
    if (page) return page;
    let html = await readFile(join(cfg.siteDir, 'index.html'), 'utf8');
    html = html.replace('<head>', '<head>\n<base href="/">').replace(/(<meta name="roost-base" content=")[^"]*(")/, `$1${cfg.publicUrl}/$2`)
      .replace('</head>', '<meta name="roost-server" content="1">\n</head>');
    const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    page = { html: Buffer.from(html), csp: `default-src 'none'; script-src 'self' ${hashes.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; manifest-src 'self'` };
    return page;
  }

  // ------------------------------------------------------------ routes
  async function handle(req, res) {
    const u = new URL(req.url, 'http://x');
    const path = decodeURIComponent(u.pathname);
    let m;
    try {
      if (path === '/healthz') return send(res, 200, { ok: true, version: VERSION, criteria: CRITERIA_VERSION, projects: projects.size, sites: sites.size, queue: queue.length + (running ? 1 : 0) });

      // live badge
      if ((m = path.match(new RegExp(`^/badge/${KEY_RE}\\.svg$`, 'i')))) {
        const k = `${m[1].toLowerCase()}/${m[2]}/${m[3]}`;
        const p = projects.get(k), r = p ? await getReport(k) : null;
        const lang = LANGS.includes(u.searchParams.get('lang')) ? u.searchParams.get('lang') : 'en';
        const state = r ? { tier: r.tier, score: r.score, checkedAt: r.checkedAt, expired: isExpired(r, now()), code: r.code } : { tier: p ? 'working' : 'unlisted', score: null };
        if (p && !r) state.tier = 'unlisted';
        const svg = u.searchParams.get('style') === 'seal' ? sealSVG(state, lang) : badgeSVG(state, lang);
        const etag = '"' + hash(svg).slice(0, 20) + '"';
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); return res.end(); }
        return send(res, 200, svg, { 'Content-Type': MIME['.svg'], 'Cache-Control': 'public, max-age=300', ETag: etag,
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'Cross-Origin-Resource-Policy': 'cross-origin', 'Access-Control-Allow-Origin': '*' });
      }

      // ---------------- school servers
      const HOST_RE = '([a-z0-9.-]+\\.[a-z][a-z0-9-]*)';
      const svgHeaders = etag => ({ 'Content-Type': MIME['.svg'], 'Cache-Control': 'public, max-age=300', ETag: etag,
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'Cross-Origin-Resource-Policy': 'cross-origin', 'Access-Control-Allow-Origin': '*' });
      if ((m = path.match(new RegExp(`^/badge/site/${HOST_RE}\\.svg$`, 'i')))) {
        const h = m[1].toLowerCase();
        const pub = sites.has(h) ? publicSite(await getSiteReport(h), now()) : null;
        const lang = LANGS.includes(u.searchParams.get('lang')) ? u.searchParams.get('lang') : 'en';
        const state = pub ? { tier: pub.tier === 'expired' ? 'gold' : pub.tier, expired: pub.tier === 'expired', score: null, checkedAt: pub.checkedAt, site: true } : { tier: 'unlisted', score: null, site: true };
        const svg = u.searchParams.get('style') === 'seal' ? sealSVG(state, lang) : badgeSVG(state, lang);
        const etag = '"' + hash(svg).slice(0, 20) + '"';
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); return res.end(); }
        return send(res, 200, svg, svgHeaders(etag));
      }
      if (path === '/api/sites' && req.method === 'GET') {
        const list = [];
        for (const s of sites.values()) if (s.listed) { const p = publicSite(await getSiteReport(s.host), now()); if (p) list.push(p); }
        list.sort((a, b) => a.host.localeCompare(b.host));
        return send(res, 200, list, { 'Cache-Control': 'no-cache' });
      }
      if (path === '/api/sites' && req.method === 'POST') {
        if (!/^application\/json/i.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'json-only' });
        let h;
        try { h = parseHost(JSON.parse(await body(req)).url); } catch { return send(res, 400, { error: 'bad-host' }); }
        if (sites.has(h)) return send(res, 200, { host: h, exists: true });
        if (limited(req, cfg.addPerHour)) return send(res, 429, { error: 'rate-limit' }, { 'Retry-After': '3600' });
        if (sites.size >= cfg.maxSites) return send(res, 503, { error: 'full' });
        const consent = await readConsent(cfg.fetch, h).catch(() => ({ status: 'error' }));
        if (consent.status === 'missing') return send(res, 422, { error: 'no-consent', why: consent.why || '' });
        if (consent.status !== 'ok') return send(res, 502, { error: 'unreachable' });
        sites.set(h, { host: h, project: consent.doc.project, listed: consent.doc.listed, keyHash: consent.doc.keyHash || null, added: now().toISOString(), lastCheck: null, nextCheck: now().toISOString(), failures: 0, status: 'queued' });
        await saveSites();
        enqueue('site:' + h, true);
        return send(res, 202, { host: h, queued: true });
      }
      if ((m = path.match(new RegExp(`^/api/sites/${HOST_RE}(/details|/recheck)?$`, 'i')))) {
        const h = m[1].toLowerCase();
        const s = sites.get(h);
        if (req.method === 'DELETE' && !m[2]) {
          if (!isAdmin(req)) return send(res, 401, { error: 'admin-only' });
          if (!s) return send(res, 404, { error: 'not-listed' });
          await removeSite(h);
          return send(res, 204, '');
        }
        if (!s) return send(res, 404, { error: 'not-listed' });
        const checking = (running && running.key === 'site:' + h) || queue.includes('site:' + h);
        const state = { host: h, project: s.project, status: s.status, checking, lastCheck: s.lastCheck, nextCheck: s.nextCheck, hasKey: !!s.keyHash };
        if (req.method === 'GET' && !m[2]) return send(res, 200, { site: state, public: publicSite(await getSiteReport(h), now()) }, { 'Cache-Control': 'no-cache' });
        if (req.method === 'GET' && m[2] === '/details') {
          // The key itself is never stored: the server's consent file publishes only its SHA-256.
          const key = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
          if (!s.keyHash || !/^[\w-]{24,128}$/.test(key)) return send(res, 401, { error: 'key-needed' });
          if (limited(req, 30)) return send(res, 429, { error: 'rate-limit' });
          const a = Buffer.from(hash(key)), b = Buffer.from(s.keyHash);
          if (a.length !== b.length || !timingSafeEqual(a, b)) return send(res, 403, { error: 'wrong-key' });
          return send(res, 200, { site: state, report: await getSiteReport(h), history: await readJSON(shFile(h), []) }, { 'Cache-Control': 'no-store' });
        }
        if (req.method === 'POST' && m[2] === '/recheck') {
          if (checking) return send(res, 202, { queued: true });
          const since = s.lastCheck ? now().getTime() - new Date(s.lastCheck).getTime() : Infinity;
          if (since < cfg.recheckMs) return send(res, 429, { error: 'recheck-wait', retryAfter: Math.ceil((cfg.recheckMs - since) / 1000) });
          enqueue('site:' + h, true);
          return send(res, 202, { queued: true });
        }
        return send(res, 405, { error: 'method' });
      }

      if (path === '/api/projects' && req.method === 'GET') {
        const list = [];
        for (const p of projects.values()) list.push(summary(p, await getReport(p.key)));
        list.sort((a, b) => a.key.localeCompare(b.key));
        return send(res, 200, list, { 'Cache-Control': 'no-cache' });
      }
      if (path === '/api/projects' && req.method === 'POST') {
        if (!/^application\/json/i.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'json-only' });
        let url;
        try { url = JSON.parse(await body(req)).url; } catch { return send(res, 400, { error: 'bad-url' }); }
        let ref;
        try { ref = parseRepo(url); } catch { return send(res, 400, { error: 'bad-url' }); }
        const k = repoKey(ref);
        if (projects.has(k)) return send(res, 200, { key: k, exists: true });
        if (limited(req, cfg.addPerHour)) return send(res, 429, { error: 'rate-limit' }, { 'Retry-After': '3600' });
        if (projects.size >= cfg.maxProjects) return send(res, 503, { error: 'full' });
        projects.set(k, newProject(k, `https://${k}`));
        await saveProjects();
        enqueue(k, true);
        return send(res, 202, { key: k, queued: true });
      }
      if ((m = path.match(new RegExp(`^/api/(projects|hook)/${KEY_RE}(/recheck)?$`, 'i')))) {
        const k = `${m[2].toLowerCase()}/${m[3]}/${m[4]}`;
        const p = projects.get(k);
        if (req.method === 'DELETE' && m[1] === 'projects' && !m[5]) {
          if (!isAdmin(req)) return send(res, 401, { error: 'admin-only' });
          if (!p) return send(res, 404, { error: 'not-listed' });
          await remove(k);
          return send(res, 204, '');
        }
        if (!p) return send(res, 404, { error: 'not-listed' });
        if (req.method === 'GET' && m[1] === 'projects' && !m[5]) {
          return send(res, 200, { project: summary(p, await getReport(k)), report: await getReport(k), history: await readJSON(hFile(k), []) }, { 'Cache-Control': 'no-cache' });
        }
        if (req.method === 'POST' && (m[5] || m[1] === 'hook')) {
          if (m[1] === 'hook') await body(req).catch(() => '');
          const s = summary(p, null);
          if (s.checking) return send(res, 202, { queued: true });
          const since = p.lastCheck ? now().getTime() - new Date(p.lastCheck).getTime() : Infinity;
          if (since < cfg.recheckMs) return send(res, 429, { error: 'recheck-wait', retryAfter: Math.ceil((cfg.recheckMs - since) / 1000) });
          enqueue(k, true);
          return send(res, 202, { queued: true });
        }
        return send(res, 405, { error: 'method' });
      }
      if (path.startsWith('/api/')) return send(res, 404, { error: 'not-found' });

      // pages and files
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method' });
      if (path === '/' || path === '/index.html' || /^\/[rs]\//.test(path)) {
        const pg = await indexPage();
        return sendFile(req, res, pg.html, { 'Content-Type': MIME['.html'], 'Content-Security-Policy': pg.csp });
      }
      const file = resolve(cfg.siteDir, '.' + path);
      if (!file.startsWith(cfg.siteDir + sep) || /(^|[\\/])\.(?!well-known)/.test(path.slice(1)) || /\.htaccess$/.test(file)) return send(res, 404, { error: 'not-found' });
      const ext = extname(file);
      if (!MIME[ext]) return send(res, 404, { error: 'not-found' });
      const data = await readFile(file).catch(() => null);
      if (!data) return send(res, 404, { error: 'not-found' });
      return sendFile(req, res, data, { 'Content-Type': MIME[ext], 'Content-Security-Policy': "default-src 'none'" });
    } catch (e) {
      console.error('dyson-roost: request failed:', e.message);
      if (!res.headersSent) send(res, e.message === 'too-big' ? 413 : 500, { error: 'server' });
    }
  }

  const server = http.createServer((req, res) => { handle(req, res); });
  return {
    server, cfg, projects, queue,
    async start() { await mkdir(cfg.dataDir, { recursive: true }); await load(); tick(); if (cfg.tickMs) timer = setInterval(tick, cfg.tickMs); timer && timer.unref && timer.unref(); },
    async stop() { clearInterval(timer); queue.length = 0; if (running) await running.promise.catch(() => {}); await new Promise(r => server.close(r)); },
    idle: async () => { while (running || queue.length) { if (running) await running.promise.catch(() => {}); else await new Promise(r => setTimeout(r, 5)); } },
    tick, sites,
  };
}
