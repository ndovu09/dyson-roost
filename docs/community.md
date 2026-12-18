<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Publishing Dyson-Roost and growing it into a community standard

## 1. Put the code online (Codeberg first, GitHub as a mirror)

This is the same set-up as Dyson-Nestbox: Codeberg is the main home (EU, non-profit), GitHub is a mirror where more people find it and where OpenSSF Scorecard can run.

1. On Codeberg, create the empty repository `ndovu09/dyson-roost` (no README, no licence; they are in the code).
2. Upload the code. From a computer:
   ```sh
   unzip dyson-roost-0.2.0.zip && cd dyson-roost
   git init -b main && git add -A && git commit -s -m "Dyson-Roost 0.2.0"
   git remote add origin https://codeberg.org/ndovu09/dyson-roost.git
   git push -u origin main && git tag v0.2.0 && git push --tags
   ```
   From a phone, use Codeberg's "Upload file" page, which accepts many files at once; keep the folder names.
3. On GitHub, create the empty repository `ndovu09/dyson-roost`. Make a fine-grained GitHub token that can write to that one repository.
4. On Codeberg: **Settings → Repository → Mirror settings → Push mirror**, address `https://github.com/ndovu09/dyson-roost.git`, your GitHub user name and the token, "sync when commits are pushed". Every change on Codeberg now appears on GitHub within minutes.
5. On GitHub, Actions runs `test.yml` and `scorecard.yml`. Add `"mirror": "https://github.com/ndovu09/dyson-roost"` to `roost.json` (already there).

## 2. Updating regularly

- Work in small releases: change, `npm test`, a CHANGELOG line, a tag (`v0.2.1`). The weekly Dyson-Roost check of itself (add it on the site) shows whether the project still earns its own badge.
- Renovate is not needed (no dependencies), but Codeberg's and GitHub's security alerts should stay on.
- Review open issues once a week. Label them `criteria`, `result`, `translation` or `bug`.

## 3. Letting people make suggestions

- **Issues** on Codeberg (main) and GitHub (mirror) with two forms: "Propose a check" and "A result looks wrong". Answer on Codeberg; if one arrives on GitHub, link it across.
- **Pull requests:** contributors sign off (DCO). Translations of check texts are the easiest first contribution, so tag them `good first issue`.
- **Discussion:** turn on GitHub Discussions, or use a Codeberg issue labelled `discussion`, for bigger ideas such as new areas.
- **Public comment period:** every criteria change stays open 14 days (GOVERNANCE.md), and changes that can lower a level are announced 30 days ahead.

## 4. Becoming a community standard

A badge becomes a standard when other people trust how it is made and can influence it. In order:

1. **Be transparent.** The criteria, weights and sources are versioned in `docs/criteria.*.md` and shown on every report. Keep it that way.
2. **Earn its own badges.** Get Dyson-Roost to OpenSSF Best Practices passing, register it with the REUSE API, and keep it at gold on its own scale.
3. **List it where public bodies look:** `publiccode.yml` makes it eligible for the EU's Open Source Software catalogue (OSOR / interoperable-europe.ec.europa.eu) and Developers Italia-style catalogues. Consider applying to the DPG registry once it is 90 days old, as you did for Dyson-Nestbox.
4. **Find early adopters.** Add your own projects (Dyson-Nestbox, ValueDash, SoundBrief, the school tools), then invite Luxembourg projects: SCRIPT and IFEN for education tools, GovTech Lab and the NC3 (which runs Fit4Cybersecurity and Fit4Privacy) for public-sector software, and the CNPD for feedback on the GDPR checks. Their comments improve the criteria and their use gives the badge weight.
5. **Align, do not compete.** Dyson-Roost reads Scorecard, Best Practices, the Observatory, REUSE and the DPG registry rather than replacing them. Tell those projects about it (OpenSSF Slack, FSFE REUSE forum, DPGA community) and offer the Luxembourg/EU-law checks back to them as ideas.
6. **Widen the maintainers.** When two or three regular contributors exist, add them to MAINTAINERS.md so the standard does not depend on one person. Later, an association (asbl) or a foundation such as the OpenSSF or the FSFE could host it.
7. **Get an outside review** of the legal checks (a lawyer or the CNPD) and of the service's security, and publish the results.
