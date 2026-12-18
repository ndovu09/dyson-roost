#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Dyson-Roost command line.
//
//   node bin/roost.mjs https://codeberg.org/owner/repo            print a summary
//   node bin/roost.mjs <repo> --json                              print the full report
//   node bin/roost.mjs <repo> --min bronze                        exit 1 below bronze (for a project's own CI)
//   node bin/roost.mjs --list repos.txt --out site/reports        the weekly run: reports, badges, index.json
//
// Tokens (optional, avoid rate limits): GITHUB_TOKEN for github.com,
// CODEBERG_TOKEN or FORGEJO_TOKEN for Codeberg and other Forgejo servers.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { check, parseRepo, repoKey, isExpired, TIERS } from '../site/engine.js';
import { badgeSVG, sealSVG } from '../site/badge.js';
import { LANGS } from '../site/i18n.js';

const args = process.argv.slice(2);
const opt = { repos: [], out: null, list: null, json: false, min: null, website: true };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--out') opt.out = args[++i];
  else if (a === '--list') opt.list = args[++i];
  else if (a === '--json') opt.json = true;
  else if (a === '--min') opt.min = args[++i];
  else if (a === '--no-website') opt.website = false;
  else if (a === '-h' || a === '--help') { console.log(await readFile(new URL(import.meta.url), 'utf8').then(t => t.split('\n').slice(4, 16).join('\n').replace(/^\/\/ ?/gm, ''))); process.exit(0); }
  else opt.repos.push(a);
}
if (opt.list) {
  const t = await readFile(opt.list, 'utf8');
  opt.repos.push(...t.split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean));
}
if (!opt.repos.length) { console.error('Give a repository address or --list repos.txt (see --help).'); process.exit(2); }

const tokenFor = ref => ref.host === 'github.com' ? process.env.GITHUB_TOKEN : (process.env.CODEBERG_TOKEN || process.env.FORGEJO_TOKEN);
const rank = t => ({ platinum: 4, gold: 3, silver: 2, bronze: 1 })[t] || 0;
if (opt.min && !TIERS.some(t => t.id === opt.min)) { console.error('--min must be platinum, gold, silver or bronze'); process.exit(2); }

async function writeBadges(dir, report) {
  const state = { tier: report.tier, score: report.score, checkedAt: report.checkedAt, expired: isExpired(report) };
  for (const l of LANGS) {
    const sfx = l === 'en' ? '' : '.' + l;
    await writeFile(join(dir, `badge${sfx}.svg`), badgeSVG(state, l));
    await writeFile(join(dir, `seal${sfx}.svg`), sealSVG(state, l));
  }
}

let index = [];
if (opt.out) {
  await mkdir(opt.out, { recursive: true });
  try { index = JSON.parse(await readFile(join(opt.out, 'index.json'), 'utf8')); } catch { index = []; }
}

let worst = 4, failed = 0;
const seen = new Set();
for (const input of opt.repos) {
  let ref;
  try { ref = parseRepo(input); } catch { console.error(`✗ ${input}: not a repository address`); failed++; continue; }
  const key = repoKey(ref);
  seen.add(key);
  const dir = opt.out ? join(opt.out, ref.host, ref.owner, ref.repo) : null;
  try {
    const report = await check(ref, { token: tokenFor(ref), website: opt.website });
    worst = Math.min(worst, rank(report.tier));
    if (opt.json) console.log(JSON.stringify(report, null, 2));
    else {
      const flag = report.provisional ? ' (provisional)' : '';
      console.log(`${report.tier === 'working' ? '·' : '✓'} ${key}: ${report.tier} ${report.score}${flag}${report.reason ? ' – ' + report.reason : ''}`);
      for (const c of report.categories) console.log(`    ${c.id.padEnd(10)} ${c.score == null ? '  –' : String(c.score).padStart(3)}`);
      const misses = report.results.filter(r => r.status === 'fail' || r.status === 'partial').map(r => r.id + (r.must ? '✱' : ''));
      if (misses.length) console.log('    to improve: ' + misses.join(', '));
    }
    if (dir) {
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
      await writeBadges(dir, report);
      index = index.filter(e => e.repo !== key);
      index.push({ repo: key, url: report.url, tier: report.tier, score: report.score, checkedAt: report.checkedAt, expires: report.expires, provisional: report.provisional });
    }
  } catch (e) {
    failed++;
    worst = 0;
    console.error(`✗ ${key}: ${e.message}`);
    // Keep the last good report, but let its badge expire on time.
    if (dir) {
      try {
        const old = JSON.parse(await readFile(join(dir, 'report.json'), 'utf8'));
        await writeBadges(dir, old);
      } catch { /* never checked */ }
    }
  }
  if (opt.repos.length > 1) await new Promise(r => setTimeout(r, 1500));
}

if (opt.out) {
  if (opt.list) index = index.filter(e => seen.has(e.repo));
  index.sort((a, b) => a.repo.localeCompare(b.repo));
  await writeFile(join(opt.out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log(`\nWrote ${index.length} result(s) to ${opt.out}`);
}
if (opt.min && worst < rank(opt.min)) process.exit(1);
if (failed && !opt.list) process.exit(1);
