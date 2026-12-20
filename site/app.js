// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
import { parseRepo, repoKey, isExpired, plan, CHECKS, CATEGORIES, TIERS, LEVELS, VERSION } from './engine.js';
import { badgeSVG, sealSVG, logoPaths, tierWord } from './badge.js';
import { LANGS, UI, CATS, CHECK_TEXT, REFS } from './i18n.js';
import { templateFor } from './templates.js';
import { SITE_CHECKS, SITE_CATEGORIES, parseHost, CONSENT_PATH } from './sitecheck.js';

{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SERVER = !!document.querySelector('meta[name=roost-server]');
  const BASE = (document.querySelector('meta[name=roost-base]')?.content || location.origin + '/').replace(/\/?$/, '/');
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  const LINK_NAMES = { scorecard: 'OpenSSF Scorecard', bestPractices: 'OpenSSF Best Practices', observatory: 'MDN HTTP Observatory', internetnl: 'Internet.nl', reuse: 'REUSE (FSFE)', dpg: 'Digital Public Goods Registry' };

  let lang = store.get('roost_lang') || (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2)).find(l => LANGS.includes(l)) || 'en';
  let view = null;        // { report, project, history, sample }
  let list = [];
  let poll = null;
  const t = () => UI[lang];
  const cat = id => CATS[id][lang];
  const ctext = id => CHECK_TEXT[id][lang];
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  const fmt = iso => { if (!iso) return '–'; try { return lang === 'lb' ? new Intl.DateTimeFormat('de-LU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)) : new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)); } catch { return String(iso).slice(0, 10); } };
  const pts = n => { const x = fill(t().points, { n }); return n === 1 ? x.replace(/Punkten?$/, 'Punkt').replace(/points$/, 'point') : x; };
  const levelName = id => (id === 'working' ? t().workingLong : tierWord(id, lang).replace(/^./, c => c.toUpperCase()));
  const shown = r => (r.sample ? r.tier : isExpired(r) ? 'expired' : r.tier);

  $('logoTop').innerHTML = logoPaths();
  $('ver').textContent = VERSION;

  // ------------------------------------------------------------ text that does not depend on a result
  function applyStatic() {
    document.documentElement.lang = lang;
    for (const el of document.querySelectorAll('[data-t]')) { const v = t()[el.dataset.t]; if (typeof v === 'string') el.textContent = v; }
    for (const el of document.querySelectorAll('[data-tp]')) el.placeholder = t()[el.dataset.tp];
    $('langs').innerHTML = LANGS.map(l => `<button type="button" data-l="${l}" aria-pressed="${l === lang}" lang="${l}">${l.toUpperCase()}</button>`).join('');
    $('langs').setAttribute('aria-label', t().lang);
    renderLadder(); renderCriteria(); renderList(); renderSites(); renderConsentTpl();
    if (view) render();
  }
  $('langs').addEventListener('click', e => {
    const b = e.target.closest('button[data-l]');
    if (!b) return;
    lang = b.dataset.l; store.set('roost_lang', lang); applyStatic();
  });

  // ------------------------------------------------------------ one result
  function render() {
    const r = view.report;
    if (!r) return renderNotListed();
    $('result').hidden = false; $('embed').hidden = false;
    document.querySelector('#result .figs').hidden = false;
    const tier = shown(r);
    const isSite = r.kind === 'site';
    const state = { tier: r.tier, score: isSite ? null : r.score, checkedAt: r.checkedAt, expired: tier === 'expired', code: r.code, site: isSite };
    $('seal').innerHTML = sealSVG(state, lang);
    $('sealRepo').textContent = isSite ? r.host : r.repo;
    $('sealWhen').textContent = `${t().checkedOn} ${fmt(r.checkedAt)} · ${t().validUntil} ${fmt(r.expires)}`;
    // 0.4.0: which country's rules were used
    if (r.countries) $('sealWhen').textContent += ` · ${t().countries}: ${r.countries.map(c => t().countryNames[c] || c).join(', ')}`;
    $('sampleNote').textContent = view.sample ? t().sample : '';

    // verification bar
    const p = view.project;
    $('verify').innerHTML = p ? `<span><b>${esc(isSite ? t().siteDetails : t().verify)}</b> · ${esc(t().live)}</span>`
      + (isSite && r.project ? `<span>${esc(fill(t().siteRuns, { project: r.project + (r.installed ? ' ' + r.installed : '') }))}</span>` : '')
      + (r.code ? `<span>${esc(t().code)}: <code>${esc(r.code)}</code></span>` : '')
      + `<span>${esc(t().nextCheck)}: ${esc(p.checking ? t().queued : fmt(p.nextCheck))}</span>`
      + (p.status === 'unreachable' ? `<span>${esc(t().unreachable)}</span>` : '')
      + `<button type="button" id="recheck"${p.checking ? ' disabled' : ''}>${esc(t().recheck)}</button>` : '';

    // why + levels + figures
    const sc = r.categories.filter(c => c.score != null);
    const low = sc.reduce((a, c) => (!a || c.score < a.score ? c : a), null);
    $('why').textContent = r.tier === 'working'
      ? (t().tierWhy[r.reason] || '') + (r.reason === 'must' ? ' ' + r.mustFailed.map(id => ctext(id)[0]).join(' · ') : '')
      : `${levelName(tier)} · ${t().overall} ${r.score} · ${t().lowest} ${r.floor}${low && low.score < 100 ? ' (' + cat(low.id) + ')' : ''}`;
    const notes = [];
    if (r.provisional) notes.push(t().provisional);
    if (!view.sample && isExpired(r)) notes.push(t().expiredNote);
    $('notes').textContent = notes.join(' ');
    const at = LEVELS.indexOf(r.tier);
    const req = { working: '', ...Object.fromEntries(TIERS.map(x => [x.id, `${x.score} · ${x.floor}+`])) };
    $('levels').innerHTML = LEVELS.map((l, i) => `<li class="${i <= at ? 'done' : ''}${i === at ? ' now' : ''}"${i === at ? ' aria-current="step"' : ''} style="${i <= at && i ? `background:${{ bronze: '#9A5B2A', silver: '#5E6A75', gold: '#E0A526', platinum: '#DCE4EA' }[l]};color:${l === 'gold' || l === 'platinum' ? '#2A211A' : '#fff'};border-color:transparent` : ''}">${esc(l === 'working' ? tierWord('working', lang) : tierWord(l, lang))}<small>${esc(req[l])}</small></li>`).join('');
    $('figScore').textContent = r.score;
    $('figFloor').textContent = r.floor;
    $('figTier').textContent = levelName(tier);

    renderPlan(r);

    const lowMark = low && low.score < 100 ? low.id : null;
    $('bars').innerHTML = r.categories.map(c => `<div class="bar${c.id === lowMark ? ' low' : ''}${c.score == null ? ' na' : ''}"><span class="name">${esc(cat(c.id))}</span>`
      + `<span class="track"><span class="fill" style="display:block;width:${c.score ?? 0}%"></span></span><span class="num">${c.score ?? '–'}</span></div>`).join('');

    const icon = { pass: '✓', partial: '◐', fail: '✗', na: '–', unknown: '?' };
    $('cats').innerHTML = ['gate', ...r.categories.map(c => c.id)].map(g => {
      const rs = r.results.filter(x => x.cat === g);
      if (!rs.length) return '';
      const c = r.categories.find(x => x.id === g);
      return `<details class="cat"><summary>${esc(cat(g === 'gate' && r.kind === 'site' ? 'sitegate' : g))}<span class="sc">${c ? (c.score ?? '–') : rs.every(x => x.status === 'pass') ? '✓' : '✗'}</span></summary><ul class="checks">`
        + rs.map(x => `<li><span class="ic ${x.status}" aria-hidden="true">${icon[x.status]}</span><span class="ck"><b>${esc(ctext(x.id)[0])}</b>${x.must ? ` <span class="must" title="${esc(t().required)}">✱</span>` : ''}`
          + `<span class="meta">${esc(t()[x.status])}${x.detail ? ' · ' + esc(x.detail) : ''} · ${esc(REFS[x.id])}</span>`
          + ((x.status === 'fail' || x.status === 'partial') ? `<span class="fix">${esc(ctext(x.id)[1])}</span>` : '') + '</span></li>').join('') + '</ul></details>';
    }).join('');

    $('linksHead').hidden = !(r.links || []).length;
    $('links').innerHTML = (r.links || []).map(l => `<a href="${esc(l.url)}" rel="noopener">${esc(LINK_NAMES[l.id] || l.id)} ↗</a>`).join('');

    const h = view.history || [];
    $('histBox').hidden = h.length < 1;
    $('hist').innerHTML = h.slice(-26).map(e => `<span class="${esc(e.tier)}" style="height:${Math.max(3, e.score)}%" title="${esc(fmt(e.at))}: ${esc(tierWord(e.tier, lang))} ${esc(e.score)}"></span>`).join('');
    $('histNote').textContent = h.length ? `${fmt(h[0].at)} – ${fmt(h[h.length - 1].at)}` : '';

    renderEmbed(r, state);
  }

  function renderNotListed() {
    $('result').hidden = false; $('embed').hidden = true;
    for (const id of ['why', 'notes', 'figScore', 'figFloor', 'figTier', 'bars', 'cats', 'links', 'levels', 'plan']) $(id).textContent = '';
    $('histBox').hidden = true;
    $('seal').innerHTML = sealSVG({ tier: 'unlisted' }, lang);
    $('sealRepo').textContent = view.key; $('sealWhen').textContent = ''; $('sampleNote').textContent = '';
    $('verify').innerHTML = `<span>${esc(t().notListed)}</span><button type="button" id="addBtn">${esc(t().add)}</button>`;
  }

  function renderPlan(r) {
    const p = plan(r);
    let h = `<h3>${esc(t().plan)}</h3>`;
    if (!p.next) { $('plan').innerHTML = h + `<p class="target">${esc(t().top)}</p>`; return; }
    const parts = [];
    if (p.needs) {
      if (p.needs.now < p.needs.score) parts.push(fill(t().planScore, { need: p.needs.score, now: p.needs.now }));
      for (const a of p.needs.areas) parts.push(fill(t().planArea, { area: cat(a.id), need: a.need, now: a.score }));
      if (p.needs.noFail) parts.push(t().planNoFail);
      if (p.needs.noFail && r.provisional) parts.push(t().planComplete);
    }
    if (parts.length || p.wait.length) h += `<p class="target"><b>${esc(fill(t().planNext, { tier: levelName(p.next) }))}${parts.length ? ':' : ''}</b> ${esc(parts.join(' · '))}</p>`;
    if (p.wait.length) h += '<ul class="waits">' + p.wait.map(w => `<li>${esc(w.id === 'age' ? fill(t().planWaitAge, { date: fmt(w.date) }) : fill(t().planWaitActive, { n: w.weeks }))}</li>`).join('') + '</ul>';
    const step = s => {
      const [label, fix] = ctext(s.id);
      const tpl = templateFor(s.id, lang);
      return `<li class="${s.needed ? '' : 'extra'}"><div class="st">`
        + (s.gain > 0 ? `<span class="gain">${esc(pts(s.gain))}</span>` : '')
        + (s.must ? `<span class="tag req">${esc(t().required)}</span>` : s.needed ? `<span class="tag">${esc(fill(t().needed, { tier: tierWord(p.next, lang) }))}</span>` : '')
        + `<b>${esc(label)}</b><p>${esc(fix)}</p><span class="meta">${esc(cat(s.cat))} · ${esc(t()[s.status])} · ${esc(REFS[s.id])}</span>`
        + (tpl ? `<details><summary>${esc(t().template)}${lang === 'fr' ? ' : ' : ': '}${esc(tpl.file)}</summary><pre><code>${esc(tpl.body)}</code></pre><button type="button" class="cp" data-copy="${esc(tpl.body)}">${esc(t().copy)}</button></details>` : '')
        + '</div></li>';
    };
    const need = p.steps.filter(s => s.needed), more = p.steps.filter(s => !s.needed);
    if (need.length) h += '<ol class="steps">' + need.map(step).join('') + '</ol>';
    if (more.length) h += `<h4 class="grp">${esc(t().alsoHelps)}</h4><ol class="steps">` + more.map(step).join('') + '</ol>';
    $('plan').innerHTML = h;
  }

  function snippet(code) {
    return `<div class="snip"><code>${esc(code)}</code><button type="button" data-copy="${esc(code)}">${esc(t().copy)}</button></div>`;
  }
  function renderEmbed(r, state) {
    const q = lang === 'en' ? '' : '?lang=' + lang;
    const isSite = r.kind === 'site';
    const path = isSite ? `badge/site/${r.host}` : `badge/${r.repo}`;
    const img = `${BASE}${path}.svg${q}`, seal = `${BASE}${path}.svg?style=seal${lang === 'en' ? '' : '&lang=' + lang}`;
    const link = isSite ? `${BASE}s/${r.host}` : `${BASE}r/${r.repo}`;
    const pubState = isSite ? { ...state, score: null } : state;
    $('pvFlat').innerHTML = badgeSVG(pubState, lang);
    $('pvSeal').innerHTML = sealSVG(pubState, lang);
    $('hookBox').hidden = isSite;
    $('snFlat').innerHTML = snippet(`[![Dyson-Roost](${img})](${link})`) + snippet(`<a href="${link}"><img src="${img}" alt="Dyson-Roost badge – verify at ${link}"></a>`);
    $('snSeal').innerHTML = snippet(`<a href="${link}"><img src="${seal}" width="120" height="120" alt="Dyson-Roost badge – verify at ${link}"></a>`);
    $('embedNote').textContent = t().embedNote;
    $('snHook').innerHTML = snippet(`${BASE}api/hook/${r.repo}`);
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('button[data-copy]');
    if (b) {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = t().copied; }
      catch { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      setTimeout(() => { b.textContent = t().copy; }, 1600);
      return;
    }
    if (e.target.id === 'recheck') recheck();
    if (e.target.id === 'addBtn') add(view.key);
  });

  // ------------------------------------------------------------ levels + criteria (static parts)
  function renderLadder() {
    const rows = [{ id: 'working', score: 0, floor: 0 }, ...TIERS.slice().reverse()];
    $('ladder').innerHTML = rows.map(x => {
      const bg = { working: '#5F5F5F', bronze: '#9A5B2A', silver: '#5E6A75', gold: '#E0A526', platinum: '#DCE4EA' }[x.id], fg = x.id === 'gold' || x.id === 'platinum' ? '#2A211A' : '#fff';
      return `<div class="rung"><span>${esc(tierWord(x.id, lang))}</span><span class="t" style="width:${Math.max(x.score, 18)}%;background:${bg};color:${fg}">${x.score ? `≥ ${x.score} · ${x.floor}+` : '–'}</span></div>`;
    }).join('');
  }
  function renderCriteria() {
    const block = (checks, groups, prefix = '') => groups.map(g => `<div><h3>${esc(prefix + cat(g === 'gate' && prefix ? 'sitegate' : g))}</h3><ol>`
      + checks.filter(c => c.cat === g).map(c => `<li>${esc(ctext(c.id)[0])}${c.must ? ' <span style="color:var(--comb)" title="' + esc(t().required) + '">✱</span>' : ''}<small>${esc(REFS[c.id])}</small></li>`).join('')
      + '</ol></div>').join('');
    $('crit').innerHTML = block(CHECKS, ['gate', ...CATEGORIES.map(c => c.id)])
      + block(SITE_CHECKS, ['gate', ...SITE_CATEGORIES.map(c => c.id)], t().schools + ' · ');
  }

  // ------------------------------------------------------------ all projects
  function renderList() {
    if (!list.length) { $('reg').innerHTML = `<p class="note">${esc(SERVER ? t().registryEmpty : t().preview)}</p>`; return; }
    $('reg').innerHTML = `<div class="scroll"><table class="stack"><thead><tr><th>${esc(t().project)}</th><th>${esc(t().tier)}</th><th>${esc(t().score)}</th><th>${esc(t().when)}</th></tr></thead><tbody>`
      + list.map(e => {
        const tier = e.tier || 'unlisted';
        return `<tr><td><a href="r/${esc(e.key)}" data-key="${esc(e.key)}">${esc(e.key)}</a></td><td><span class="pill ${esc(tier)}">${esc(tierWord(tier, lang))}</span></td><td>${esc(e.score ?? '–')}</td><td>${esc(e.checking ? t().queued : fmt(e.checkedAt))}</td></tr>`;
      }).join('') + '</tbody></table></div>';
  }
  $('reg').addEventListener('click', e => {
    const a = e.target.closest('a[data-key]');
    if (!a || !SERVER) return;
    e.preventDefault(); go(a.dataset.key, true);
  });

  // ------------------------------------------------------------ school servers
  const siteMsg = s => { $('siteMsg').textContent = s || ''; };
  let siteList = [];
  function renderSitePublic(pub, siteState, note) {
    $('result').hidden = false; $('embed').hidden = !pub;
    document.querySelector('#result .figs').hidden = true;
    for (const id of ['figScore', 'figFloor', 'figTier', 'bars', 'cats', 'links', 'levels', 'plan', 'notes']) $(id).textContent = '';
    $('linksHead').hidden = true;
    $('histBox').hidden = true;
    const host = view.siteHost;
    const tier = pub ? pub.tier : 'unlisted';
    const state = { tier: tier === 'expired' ? 'gold' : tier, expired: tier === 'expired', score: null, checkedAt: pub && pub.checkedAt, site: true };
    $('seal').innerHTML = sealSVG(state, lang);
    $('sealRepo').textContent = host;
    $('sealWhen').textContent = pub && pub.checkedAt ? `${t().checkedOn} ${fmt(pub.checkedAt)} · ${t().validUntil} ${fmt(pub.expires)}` : '';
    $('sampleNote').textContent = '';
    $('why').textContent = pub ? `${levelName(tier)} · ${fill(t().siteRuns, { project: pub.project || '' })}` : t().siteNotListed;
    $('notes').textContent = note || (pub ? t().sitePublic : '');
    $('verify').innerHTML = siteState ? `<span><b>${esc(t().verify)}</b> · ${esc(t().live)}</span>`
      + `<span>${esc(t().nextCheck)}: ${esc(siteState.checking ? t().queued : fmt(siteState.nextCheck))}</span>`
      + `<button type="button" id="recheck"${siteState.checking ? ' disabled' : ''}>${esc(t().recheck)}</button>` : '';
    if (pub) renderEmbed({ kind: 'site', host }, state);
  }
  async function loadSite(host) {
    const key = (location.hash.match(/(?:^#|&)key=([\w-]{24,128})/) || [])[1];
    const { status, body } = await api(`api/sites/${host}`);
    view = { siteHost: host };
    if (status === 404) { renderSitePublic(null, null); return; }
    let note = '';
    if (key && body.site.hasKey) {
      const d = await api(`api/sites/${host}/details`, { headers: { Authorization: 'Bearer ' + key } });
      if (d.status === 200 && d.body.report) {
        view = { siteHost: host, report: d.body.report, project: d.body.site, history: d.body.history };
        render();
        schedulePoll(d.body.site.checking, () => loadSite(host));
        return;
      }
      note = t().siteKeyWrong;
    }
    renderSitePublic(body.public, body.site, note);
    schedulePoll(body.site.checking, () => loadSite(host));
  }
  // Polls while a check runs; when it has finished, the "Checking now" message goes away.
  function schedulePoll(on, fn) { clearTimeout(poll); if (on) poll = setTimeout(fn, 4000); else if ($('msg').textContent === t().queued) $('msg').textContent = ''; }
  async function goSite(host, push) {
    if (push) try { history.pushState(null, '', `s/${host}`); } catch { /* sandboxed */ }
    await loadSite(host);
    $('result').scrollIntoView({ behavior: 'smooth' });
  }
  async function addSite(input) {
    let host;
    try { host = parseHost(input); } catch { siteMsg(t().errors['bad-url']); return; }
    if (!SERVER) { siteMsg(t().preview); return; }
    try {
      const { status, body } = await api('api/sites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: host }) });
      if (status === 422) { siteMsg(t().siteNoConsent); return; }
      if (status === 502) { siteMsg(t().siteUnreachable); return; }
      if (status !== 200 && status !== 202) { siteMsg(t().errors[body.error] || t().errors.network); return; }
      siteMsg(status === 202 ? t().siteAdded : '');
      await goSite(host, true);
      refreshSites();
    } catch { siteMsg(t().errors.network); }
  }
  $('siteForm').addEventListener('submit', e => { e.preventDefault(); addSite($('siteHost').value.trim()); });
  function renderSites() {
    if (!siteList.length) { $('siteReg').innerHTML = `<p class="note">${esc(SERVER ? t().siteListEmpty : t().preview)}</p>`; return; }
    $('siteReg').innerHTML = `<div class="scroll"><table class="stack"><thead><tr><th>${esc(tierWord('server', lang).replace(/^./, c => c.toUpperCase()))}</th><th>${esc(t().tier)}</th><th>${esc(t().when)}</th></tr></thead><tbody>`
      + siteList.map(e => `<tr><td><a href="s/${esc(e.host)}" data-host="${esc(e.host)}">${esc(e.host)}</a><br><small>${esc(e.project || '')}</small></td><td><span class="pill ${esc(e.tier)}">${esc(tierWord(e.tier, lang))}</span></td><td>${esc(fmt(e.checkedAt))}</td></tr>`).join('')
      + '</tbody></table></div>';
  }
  $('siteReg').addEventListener('click', e => {
    const a = e.target.closest('a[data-host]');
    if (!a || !SERVER) return;
    e.preventDefault(); goSite(a.dataset.host, true);
  });
  async function refreshSites() {
    if (!SERVER) return renderSites();
    try { const { body } = await api('api/sites'); siteList = Array.isArray(body) ? body : []; } catch { siteList = []; }
    renderSites();
  }
  function renderConsentTpl() {
    const tpl = JSON.stringify({ consent: true, project: 'https://codeberg.org/ndovu09/dyson-nestbox', version: '1.36.0', listed: false,
      privacyUrl: '/privacy', legalUrl: '/legal', detailsKeySha256: 'SHA-256 OF YOUR PRIVATE KEY', contact: 'mailto:it@school.example.lu' }, null, 2);
    $('consentTpl').innerHTML = `<p class="note"><code>${esc(CONSENT_PATH)}</code></p>` + snippet(tpl);
  }

  // ------------------------------------------------------------ talking to the server
  const msg = s => { $('msg').textContent = s || ''; };
  async function api(path, init) {
    const r = await fetch(path, init);
    const j = await r.json().catch(() => ({}));
    return { status: r.status, body: j };
  }
  async function loadProject(key) {
    const { status, body } = await api(`api/projects/${key}`);
    if (status === 404) { view = { key, report: null }; render(); return; }
    view = { key, report: body.report, project: body.project, history: body.history };
    render();
    schedulePoll(body.project.checking, () => loadProject(key));
  }
  async function go(key, push) {
    if (push) try { history.pushState(null, '', `r/${key}`); } catch { /* sandboxed */ }
    await loadProject(key);
    $('result').scrollIntoView({ behavior: 'smooth' });
  }
  async function add(input) {
    let ref;
    try { ref = parseRepo(input); } catch { msg(t().errors['bad-url']); return; }
    const key = repoKey(ref);
    if (!SERVER) { msg(t().preview); return; }
    $('go').disabled = true;
    try {
      const { status, body } = await api('api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: input }) });
      if (status === 202) msg(t().added);
      else if (status === 200) msg('');
      else { msg(t().errors[body.error] || t().errors.network); return; }
      await go(key, true);
      refreshList();
    } catch { msg(t().errors.network); } finally { $('go').disabled = false; }
  }
  async function recheck() {
    const { status } = await api(view.siteHost ? `api/sites/${view.siteHost}/recheck` : `api/projects/${view.key}/recheck`, { method: 'POST' });
    msg(status === 429 ? t().recheckWait : status === 202 ? t().queued : t().errors.network);
    if (view.siteHost) await loadSite(view.siteHost); else await loadProject(view.key);
  }
  async function refreshList() {
    if (!SERVER) return;
    try { const { body } = await api('api/projects'); list = Array.isArray(body) ? body : []; } catch { list = []; }
    renderList();
  }
  $('form').addEventListener('submit', e => { e.preventDefault(); add($('repo').value.trim()); });
  addEventListener('popstate', () => { const h = routeSite(); if (h) return loadSite(h); const k = routeKey(); if (k) loadProject(k); });

  function routeSite() {
    const m = location.pathname.match(/\/s\/([a-z0-9.-]+\.[a-z][a-z0-9-]*)\/?$/i);
    return m ? m[1].toLowerCase() : null;
  }
  function routeKey() {
    const m = location.pathname.match(/\/r\/([a-z0-9.-]+\.[a-z]{2,}\/[\w.-]+\/[\w.-]+)\/?$/i);
    if (m) return m[1];
    const q = new URLSearchParams(location.search);
    const v = q.get('uri') || q.get('repo');
    if (v) { try { return repoKey(parseRepo(v)); } catch { return null; } }
    return null;
  }

  // ------------------------------------------------------------ start
  (async () => {
    applyStatic();
    if (SERVER) {
      await refreshList();
      refreshSites();
      const sh = routeSite();
      if (sh) { await loadSite(sh); return; }
      const k = routeKey();
      if (k) { await loadProject(k); return; }
      if (list.length) { const best = list.filter(e => e.score != null).sort((a, b) => b.score - a.score)[0]; if (best) { await loadProject(best.key); return; } }
      $('result').hidden = true; $('embed').hidden = true;
      return;
    }
    // Preview without a server: show the labelled sample.
    try { const r = await fetch('reports/sample.json'); if (r.ok) { view = { report: await r.json(), sample: true, history: [] }; render(); } } catch { /* none */ }
    msg(t().preview);
  })();
}
