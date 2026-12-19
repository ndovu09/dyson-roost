// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Country profiles (0.4.0). Which national rules a project or a school's server is checked against: the data
// protection authority its privacy notice should name, whether a legal notice is required, and the languages its
// people expect. A project says where it is used in roost.json ("countries": ["LU", "GM"]); a school's server says
// where it is in its consent file ("country": "GM"). Without either, Luxembourg is used, as before 0.4.0.
// Facts as of December 2026; docs/countries.md gives the sources. Not legal advice.

export const DEFAULT_COUNTRIES = ['LU'];

export const COUNTRIES = {
  LU: { eu: true, legalNotice: true, langs: ['fr', 'de'], extraLang: 'lb', authorityName: 'CNPD',
    authority: /\bCNPD\b|Commission nationale pour la protection des donn/i },
  FR: { eu: true, legalNotice: true, langs: ['fr'], extraLang: null, authorityName: 'CNIL',
    authority: /\bCNIL\b|Commission nationale de l.informatique et des libert/i },
  DE: { eu: true, legalNotice: true, langs: ['de'], extraLang: null, authorityName: 'BfDI / Landesdatenschutzbehörde',
    authority: /\bBfDI\b|Bundesbeauftragte[nr]? f[üu]r den Datenschutz|Landesbeauftragte[nr]? f[üu]r (den )?Datenschutz|\bLfDI?\b|\bBayLDA\b|Datenschutzaufsichtsbeh[öo]rde|Landesdatenschutz/i },
  GB: { eu: false, legalNotice: true, langs: ['en'], extraLang: null, authorityName: 'ICO',
    authority: /\bICO\b|Information Commissioner/i },
  GM: { eu: false, legalNotice: false, langs: ['en'], extraLang: null, authorityName: 'Information Commission',
    authority: /Information Commission|Personal Data Protection and Privacy (Act|Commission)/i },
  XX: { eu: false, legalNotice: false, langs: [], extraLang: null, authorityName: '', authority: null },
};
export const COUNTRY_CODES = Object.keys(COUNTRIES);

/** The countries a roost.json declares: "countries": [...] or "country": "..", known codes only, each once. */
export function countriesOf(decl) {
  const raw = Array.isArray(decl && decl.countries) ? decl.countries : decl && decl.country != null ? [decl.country] : [];
  const out = [...new Set(raw.map(c => String(c || '').trim().toUpperCase()).filter(c => Object.hasOwn(COUNTRIES, c)))].slice(0, 10);
  return out.length ? out : [...DEFAULT_COUNTRIES];
}
/** One country for a school's server (its consent file). */
export const countryOf = (doc) => countriesOf({ country: doc && doc.country })[0];

export const anyEU = (codes) => codes.some(c => COUNTRIES[c].eu);
export const needsLegalNotice = (codes) => codes.some(c => COUNTRIES[c].legalNotice);
/** Languages other than English the people of these countries expect (English is the README's own language). */
export const nationalLangs = (codes) => [...new Set(codes.flatMap(c => COUNTRIES[c].langs))].filter(l => l !== 'en');
export const extraLangs = (codes) => [...new Set(codes.map(c => COUNTRIES[c].extraLang).filter(Boolean))];
/** For each country with an authority: is it named in this text? → { named: [...], missing: [...] } */
export function authoritiesNamed(codes, text) {
  const named = [], missing = [];
  for (const c of codes) {
    const p = COUNTRIES[c];
    if (!p.authority) continue;
    (p.authority.test(text) ? named : missing).push(c);
  }
  return { named, missing };
}
