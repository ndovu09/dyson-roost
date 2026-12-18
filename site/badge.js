// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Badge and seal SVGs. No fonts or images are loaded: the SVGs are self-contained.

export const COLORS = {
  wood: '#5C3219', woodMid: '#7E4828', woodLight: '#B8743F', cream: '#FFF4DE',
  comb: '#D7263D', beak: '#F4A300', ink: '#2A211A',
  platinum: '#DCE4EA', gold: '#E0A526', silver: '#5E6A75', bronze: '#9A5B2A', working: '#5F5F5F', expired: '#767676', unlisted: '#767676',
};

const WORDS = {
  en: { server: 'server', platinum: 'platinum', gold: 'gold', silver: 'silver', bronze: 'bronze', working: 'working towards', expired: 'expired', unlisted: 'not listed', checked: 'checked' },
  fr: { server: 'serveur', platinum: 'platine', gold: 'or', silver: 'argent', bronze: 'bronze', working: 'en progression', expired: 'expiré', unlisted: 'non listé', checked: 'vérifié' },
  de: { server: 'Server', platinum: 'Platin', gold: 'Gold', silver: 'Silber', bronze: 'Bronze', working: 'auf dem Weg', expired: 'abgelaufen', unlisted: 'nicht gelistet', checked: 'geprüft' },
  lb: { server: 'Server', platinum: 'Platin', gold: 'Gold', silver: 'Sëlwer', bronze: 'Bronze', working: 'um Wee', expired: 'ofgelaf', unlisted: 'net gelëscht', checked: 'gepréift' },
};
export const tierWord = (tier, lang = 'en') => (WORDS[lang] || WORDS.en)[tier] || tier;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The Dyson-Roost mark: a black quail perched on a nest box with a tick in its entrance.
export function logoPaths() {
  return `<path d="M32 14 58 31h-6v17c0 7-9 12-20 15-11-3-20-8-20-15V31H6z" fill="${COLORS.woodMid}"/>`
    + `<path d="M32 14 58 31H6z" fill="${COLORS.wood}"/>`
    + `<path d="M12 33h40" stroke="${COLORS.woodLight}" stroke-width="2"/>`
    + `<circle cx="32" cy="45" r="9" fill="${COLORS.cream}"/>`
    + `<path d="m27.5 45 3.3 3.3 6.4-6.6" fill="none" stroke="${COLORS.comb}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M22.5 10.5 17 7.5l2.2 5.6z" fill="#1d1a17"/>`
    + `<ellipse cx="29" cy="11" rx="7.5" ry="5.2" fill="#1d1a17"/>`
    + `<circle cx="36.5" cy="7" r="3.8" fill="#1d1a17"/>`
    + `<path d="m40 6.2 3.6 1.2-3.6 1.3z" fill="${COLORS.beak}"/>`
    + `<circle cx="35.6" cy="2.6" r="1.5" fill="${COLORS.comb}"/>`
    + `<circle cx="37.6" cy="6.4" r=".9" fill="${COLORS.cream}"/>`
    + `<path d="M28 16v-1.5M31 16v-1.5" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round"/>`;
}
export function logoSVG(size = 64, title = 'Dyson-Roost') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${logoPaths()}</svg>`;
}

// Rough Verdana 11px advance widths, enough to size the boxes.
function textWidth(s) {
  let w = 0;
  for (const ch of s) w += /[il.,:;'|!]/.test(ch) ? 3.4 : /[fjrt ]/.test(ch) ? 4.4 : /[mwMW%]/.test(ch) ? 9.6 : /[A-Z0-9]/.test(ch) ? 7.4 : /[ëéèàäöüß]/.test(ch) ? 6.7 : 6.6;
  return Math.round(w * 1.12);
}

// state: { tier, score, expired, checkedAt }
export function badgeSVG(state, lang = 'en') {
  const tier = state.expired ? 'expired' : state.tier;
  const scored = ['platinum', 'gold', 'silver', 'bronze', 'working'].includes(tier) && state.score != null;
  const right = scored ? `${tierWord(tier, lang)} ${state.score}` : tierWord(tier, lang);
  const left = state.site ? `Dyson-Roost · ${tierWord('server', lang)}` : 'Dyson-Roost';
  const lw = 22 + textWidth(left) + 8, rw = textWidth(right) + 18, W = lw + rw;
  const bg = COLORS[tier] || COLORS.working;
  const fg = tier === 'gold' || tier === 'platinum' ? COLORS.ink : '#fff';
  const date = state.checkedAt ? state.checkedAt.slice(0, 10) : '';
  const label = `${left}: ${right}${date ? ` (${tierWord('checked', lang)} ${date}${state.code ? ', ' + state.code : ''})` : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="20" viewBox="0 0 ${W} 20" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>`
    + `<clipPath id="roost${W}${tier[0]}"><rect width="${W}" height="20" rx="3"/></clipPath><g clip-path="url(#roost${W}${tier[0]})">`
    + `<rect width="${lw}" height="20" fill="${COLORS.wood}"/><rect x="${lw}" width="${rw}" height="20" fill="${bg}"/></g>`
    + `<svg x="4" y="2" width="16" height="16" viewBox="0 0 64 64">${logoPaths()}</svg>`
    + `<g font-family="Verdana,DejaVu Sans,Geneva,sans-serif" font-size="11" text-rendering="geometricPrecision">`
    + `<text x="22" y="14" fill="${COLORS.cream}">${esc(left)}</text>`
    + `<text x="${lw + rw / 2}" y="14" fill="${fg}" text-anchor="middle"${tier === 'expired' ? ' text-decoration="line-through"' : ''}>${esc(right)}</text></g></svg>`;
}

// A round seal for websites and READMEs that want something bigger (120 x 120).
// The name runs round the top of the coloured ring and the level round the bottom, so no text
// crosses a circle. Inside: the logo, then the score (or the word "server") and the month.
export function sealSVG(state, lang = 'en') {
  const tier = state.expired ? 'expired' : state.tier;
  const ring = COLORS[tier] || COLORS.working;
  const onRing = tier === 'gold' || tier === 'platinum' ? COLORS.ink : '#fff';
  const scored = ['platinum', 'gold', 'silver', 'bronze', 'working'].includes(tier) && state.score != null;
  const month = state.checkedAt ? state.checkedAt.slice(0, 7) : '';
  const label = `Dyson-Roost${state.site ? ' (' + tierWord('server', lang) + ')' : ''}: ${tierWord(tier, lang)}${scored ? ' ' + state.score : ''}${month ? ` (${tierWord('checked', lang)} ${month})` : ''}`;
  const id = 'roost' + Math.abs([...label].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
  const word = tierWord(tier, lang).toUpperCase();
  // Arc length available for the bottom word is about 120 px; squeeze only when a word is longer.
  const fit = (text, size, max) => { const w = textWidth(text) * size / 11; return w > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : ''; };
  const inner = state.site
    ? `<text x="60" y="77" font-size="9" fill="${COLORS.woodMid}">${esc(tierWord('server', lang))}</text>`
    : scored ? `<text x="60" y="79" font-size="14" font-weight="700" fill="${COLORS.ink}">${state.score}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>`
    + `<defs>`
    + (tier === 'platinum' ? `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F5F8FA"/><stop offset=".5" stop-color="#B9C8D3"/><stop offset="1" stop-color="#E8EEF2"/></linearGradient>` : '')
    + `<path id="${id}t" d="M13.5 60a46.5 46.5 0 0 1 93 0"/><path id="${id}b" d="M6.5 60a53.5 53.5 0 0 0 107 0"/></defs>`
    + `<circle cx="60" cy="60" r="59" fill="${tier === 'platinum' ? `url(#${id}g)` : ring}"/>`
    + (tier === 'platinum' ? `<circle cx="60" cy="60" r="58" fill="none" stroke="#8FA3B3" stroke-width="1.5"/>` : '')
    + `<circle cx="60" cy="60" r="43" fill="${COLORS.cream}"/>`
    + `<circle cx="60" cy="60" r="40" fill="none" stroke="${COLORS.woodLight}" stroke-width="1" stroke-dasharray="2 3"/>`
    + `<svg x="43" y="22" width="34" height="34" viewBox="0 0 64 64">${logoPaths()}</svg>`
    + `<g font-family="Verdana,DejaVu Sans,Geneva,sans-serif" text-anchor="middle">`
    + `<text font-size="9.5" font-weight="700" letter-spacing=".6" fill="${onRing}"><textPath href="#${id}t" xlink:href="#${id}t" startOffset="50%">DYSON-ROOST</textPath></text>`
    + `<text font-size="9" font-weight="700" letter-spacing=".3" fill="${onRing}"${tier === 'expired' ? ' text-decoration="line-through"' : ''}><textPath href="#${id}b" xlink:href="#${id}b" startOffset="50%"${fit(word, 9, 118)}>${esc(word)}</textPath></text>`
    + inner
    + (month ? `<text x="60" y="${state.site ? 88 : 90}" font-size="7.5" fill="${COLORS.woodMid}">${esc(month)}</text>` : '')
    + `</g></svg>`;
}
