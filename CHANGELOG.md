<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Changelog



## 0.4.2 – 20 December 2026

- The page and its scripts are sent with `Cache-Control: no-cache` and an ETag. Browsers keep a copy but check it each time (a short "not modified" answer when nothing changed), so after an update nobody gets the new page with last hour's scripts. Before, scripts could be kept for an hour.

## 0.4.1 – 20 December 2026

- Public server pages no longer show the empty "Overall score / Lowest area / Badge" headings and the empty "Check it yourself" heading. Elements marked hidden were being shown by a layout rule; hidden now always wins. (On a server's public page the score is meant to stay private: it appears only through the school's private link.)
- After "Check again now", the "Checking now" message goes away when the check has finished, on project and server pages.

## 0.4.0 – 19 December 2026

Criteria version 1.2 (adds country profiles; a project or server that says nothing is checked against Luxembourg, as before).

- **Country profiles** (`docs/countries.md`): Luxembourg, France, Germany, the United Kingdom, The Gambia and "another country". A project lists them in `roost.json` (`"countries": ["LU", "GM"]`), a school's server in its consent file (`"country": "GM"`).
- The area **"Luxembourg law" becomes "National law"**: `legalNotice` (only where a country requires one), `natAuthority` (each country's data protection authority: CNPD, CNIL, BfDI or the *Land* authority, ICO, the Gambian Information Commission; replaces `cnpd`), `langNational` (the countries' languages besides English; replaces `langFrDe`), `langExtra` (Luxembourgish for Luxembourg; replaces `langLb`). Stored reports from before 0.4.0 still show with their old names.
- GDPR check "right to complain": the CNIL, ICO and Information Commission count too.
- School servers: the privacy notice should name the authority of the server's country; a legal notice is not required in The Gambia or "another country" (checked if given); UK postcodes and P.O. boxes count as an address.
- The report and the result page show which countries' rules were used.
- 48 tests.

## 0.3.0 – 18 December 2026

Criteria version 1.1 (adds the school-server checks; project results are unchanged).

- **Badges for school servers** (`docs/site-check.md`). A school that runs a project on its own server publishes `/.well-known/dyson-roost.json` with its consent, the project, its version and the SHA-256 of a private key. Dyson-Roost then checks that server from outside only, at least once a week: server security, connection and DNS, published privacy and legal notices, nothing loaded from other sites, whether the installed version is current, and the project's own result for the code.
- **Consent and privacy:** nothing is checked or stored without the file; removing it deletes the server's results at the next check. The public sees the level only; the details and the improvement plan need the school's private link (`/s/<host>#key=…`). Servers are unlisted unless they say `"listed": true`.
- New pages and API: `/s/<host>`, `/badge/site/<host>.svg`, `/api/sites` (listed servers), `/api/sites/<host>`, `/api/sites/<host>/details` (with the key), `/api/sites/<host>/recheck`.
- **Request guard:** every request Dyson-Roost makes, for projects and servers, refuses private, local and link-local addresses, also after redirects, and non-standard ports.
- **Round seals redrawn:** the name runs round the top of the ring and the level round the bottom, so no text crosses a circle in any language.
- Projects now record their latest release version (used for "kept up to date").
- 43 tests.

## 0.2.2 – 18 December 2026

- GitHub workflows: actions pinned to exact commits (checkout v7.0.1, setup-node v7.2.0, scorecard-action v2.6.0, codeql-action upload-sarif v4.39.7). The Scorecard workflow failed because scorecard-action has no plain `v2` tag. The Scorecard starter file in the improvement plan is fixed the same way.

## 0.2.1 – 18 December 2026

- Publisher, security and privacy contact filled in (SECURITY.md, PRIVACY.md, legal notice, security.txt, site footer); hosting: Scaleway, Paris.
- Behind a proxy, the client address is read from the last X-Forwarded-For entry (the one the proxy adds), so visitors cannot dodge the rate limit with their own header.

## 0.2.0 – 18 December 2026

Criteria version 1.0.

- **A service that keeps projects.** A project added on the site stays on the list and is checked again at least once a week, and after each push through a webhook (at most once an hour). Badges are drawn live, so they move up, down or expire on their own.
- **Verification page** for every project (`/r/<host>/<owner>/<repo>`), linked from every badge: live result, verification code, history, next check, "check again" button.
- **Five-step scale:** working towards compliance, bronze, silver, gold and platinum (95/90 with nothing missing and a complete check).
- **Improvement plan** on every result: what the next step needs, the shortest set of changes, points per change, and 23 starter files (prose ones in four languages).
- **Independent tests:** OpenSSF Scorecard, OpenSSF Best Practices, MDN HTTP Observatory, REUSE API, Digital Public Goods registry, plus internet.nl-style IPv6, DNSSEC, CAA and TLS 1.3 checks. A service that is down never lowers a score.
- New areas: Independent tests and Digital Public Goods Standard; new check for OpenSSF Security Insights. 71 checks in all.
- Governance, issue forms for proposals and disputed results, and a guide to publishing on Codeberg with a GitHub mirror.
- Deployment files for Caddy, systemd and Docker; `npm run demo` with made-up projects.
- Removed the static weekly workflows; the service replaces them.

## 0.1.0 – 18 December 2026

First version.

- Check engine for GitHub, Codeberg and other Forgejo servers, shared by the website and the command line.
- 59 checks in a gate and nine areas, with bronze, silver and gold tiers and a 35-day expiry.
- Website in English, French, German and Luxembourgish.
- Weekly jobs for Codeberg (Forgejo Actions) and GitHub Actions.
- Badge and seal SVGs in four languages.
