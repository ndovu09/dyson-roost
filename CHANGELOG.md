<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Changelog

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
