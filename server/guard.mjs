// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Every request Dyson-Roost makes goes through this guard, because the addresses it visits
// come from other people (a project's roost.json, a school's server address).
// It refuses anything that is not a public address on the internet: loopback, private networks,
// link-local, carrier-grade NAT and the like, also after redirects, and also non-standard ports.

import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';

function v4private(a) {
  const p = a.split('.').map(Number);
  return p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224
    || (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
    || (p[0] === 169 && p[1] === 254)
    || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
    || (p[0] === 192 && p[1] === 0 && (p[2] === 0 || p[2] === 2))
    || (p[0] === 192 && p[1] === 168)
    || (p[0] === 198 && (p[1] === 18 || p[1] === 19))
    || (p[0] === 198 && p[1] === 51 && p[2] === 100)
    || (p[0] === 203 && p[1] === 0 && p[2] === 113);
}
export function isPrivateAddress(addr) {
  const a = String(addr).toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  if (isIP(a) === 4) return v4private(a);
  if (isIP(a) !== 6) return true;
  const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return v4private(mapped[1]);
  return a === '::' || a === '::1' || /^f[cd]/.test(a) || /^fe[89ab]/.test(a) || /^ff/.test(a) || a.startsWith('64:ff9b:') || a.startsWith('2001:db8:') || a.startsWith('2001:db8::');
}

export function guardFetch(fetchImpl, lookup = host => dnsLookup(host, { all: true, verbatim: true })) {
  async function allowed(u) {
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('blocked-scheme');
    if (u.port && !((u.protocol === 'https:' && u.port === '443') || (u.protocol === 'http:' && u.port === '80'))) throw new Error('blocked-port');
    if (u.username || u.password) throw new Error('blocked-credentials');
    const host = u.hostname.replace(/^\[|\]$/g, '');
    if (isIP(host)) { if (isPrivateAddress(host)) throw new Error('blocked-address'); return; }
    if (/(^|\.)(localhost|local|internal|lan|home)$/i.test(host)) throw new Error('blocked-address');
    const addrs = await lookup(host);
    if (!addrs.length || addrs.some(x => isPrivateAddress(x.address))) throw new Error('blocked-address');
  }
  return async function guardedFetch(url, init = {}) {
    let u = new URL(String(url));
    const manual = init.redirect === 'manual';
    for (let hop = 0; hop <= 5; hop++) {
      await allowed(u);
      const r = await fetchImpl(u.href, { ...init, redirect: 'manual', signal: init.signal || AbortSignal.timeout(20000) });
      const loc = r.headers && r.headers.get && r.headers.get('location');
      if (manual || !(r.status >= 300 && r.status < 400 && loc)) {
        if (!manual && hop) try { Object.defineProperty(r, 'url', { value: u.href }); } catch { /* read-only in some runtimes */ }
        return r;
      }
      u = new URL(loc, u);
      if (r.body && r.body.cancel) r.body.cancel().catch(() => {});
    }
    throw new Error('too-many-redirects');
  };
}
