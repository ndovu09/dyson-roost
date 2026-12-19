<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Dyson-Roost

**English** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Lëtzebuergesch](README.lb.md)

Dyson-Roost checks an open-source project on Codeberg or GitHub and awards a badge on a five-step scale: working towards compliance, bronze, silver, gold and platinum. It looks at eleven areas:

- regular updates,
- website security,
- code and supply-chain security,
- safety of information,
- the GDPR,
- EU law (licence, Cyber Resilience Act, accessibility),
- national law of the countries it is used in – Luxembourg, France, Germany, the UK or The Gambia (legal notice, data protection authority, languages; see [docs/countries.md](docs/countries.md)),
- clear documentation,
- other standards (publiccode.yml, Security Insights, WCAG basics),
- independent tests (OpenSSF Scorecard and Best Practices, MDN Observatory, REUSE),
- the Digital Public Goods Standard.

A project must first be at least 90 days old and active in at least 4 of the last 13 weeks. Some checks are required for any badge, such as a security policy, an open-source licence and no committed secrets. The full list is in [docs/criteria.en.md](docs/criteria.en.md).

Dyson-Roost is part of the same family as Dyson-Nestbox. It is not affiliated with Dyson Ltd.

## How it works

Add a repository on the site. From then on it **stays on the list** and Dyson-Roost checks it **at least once a week**, and after every push if the project adds the webhook. The badge in a README or on a website is drawn live by the service, so it **moves up or down by itself** and expires 35 days after the last successful check.

There are five steps: **working towards compliance**, **bronze**, **silver**, **gold** and **platinum**. Each result page has a numbered **improvement plan**: what the next step needs, which changes get there fastest, how many points each one is worth, and starter files (security policy, privacy notice, headers, workflows…) in four languages.

Every badge links to its **verification page** (`/r/<host>/<owner>/<repo>`). It shows the latest result, a verification code, the history, and links to the independent tests Dyson-Roost reads: OpenSSF Scorecard, OpenSSF Best Practices, MDN HTTP Observatory, REUSE, the Digital Public Goods registry and internet.nl.

## Install

You need Node.js 22 or later. There are no dependencies to install.

```sh
git clone https://codeberg.org/ndovu09/dyson-roost.git
cd dyson-roost
npm test
npm run demo        # the site with made-up projects at http://localhost:8099
```

## Usage

Run the service (see [docs/hosting.md](docs/hosting.md) for a server with Caddy, systemd or Docker):

```sh
PUBLIC_URL=https://roost.example.lu npm start
```

Check one project from the command line:

```sh
node bin/roost.mjs https://codeberg.org/ndovu09/dyson-nestbox
node bin/roost.mjs https://github.com/owner/project --json
node bin/roost.mjs https://codeberg.org/owner/project --min silver   # fail a project's own CI below silver
```

Tokens are optional. They avoid rate limits. Set `GITHUB_TOKEN` for GitHub and `CODEBERG_TOKEN` for Codeberg or another Forgejo server.

## School servers

A school that runs the software on its own server can have its own badge for that installation. Its server publishes a consent file, `/.well-known/dyson-roost.json`, and Dyson-Roost then checks it from outside at least once a week: HTTPS and headers, DNS, the privacy and legal notices it publishes, nothing loaded from other sites, and whether it runs the latest version. The public sees the level only; the school sees the details through a private link. See [docs/site-check.md](docs/site-check.md).

## What a project can declare

A `roost.json` file says what cannot be seen from outside:

```json
{
  "website": "https://example.org",
  "personalData": true,
  "userInterface": true,
  "mirror": "https://github.com/owner/project",
  "bestPracticesId": 18089,
  "sdgs": [4],
  "dpgApplication": "GID0094906",
  "dpg": true,
  "optOut": false
}
```

`personalData: false` means only that declaration is needed for the GDPR area. `dpg: false` leaves out the Digital Public Goods area. `optOut: true` removes the project from Dyson-Roost.

## Showing the badge

Copy the code from the project's page. It looks like this:

```md
[![Dyson-Roost](https://roost.example.lu/badge/codeberg.org/owner/project.svg)](https://roost.example.lu/r/codeberg.org/owner/project)
```

The image is drawn live, and the link lets anyone verify it. If a website must load nothing from other servers, copy the SVG into the site when you build it instead; it then changes only when you rebuild.

## Taking part

Suggestions are welcome: use the "Propose a check" or "A result looks wrong" issue forms. Changes to the criteria stay open for comment for 14 days; see [GOVERNANCE.md](GOVERNANCE.md) and [docs/community.md](docs/community.md).

## Limits

Dyson-Roost reads files, settings and headers. It cannot see whether a project really follows its own policies. A badge is a sign of good practice. It is not a legal opinion or a certification.

Some checks are heuristics. For example, the privacy notice check looks for words such as "legal basis", "base légale" or "Rechtsgrundlage". The weights and words are in `site/engine.js`, so anyone can read and question them.

## Privacy and security

The website sets no cookies and loads nothing from other sites. See [PRIVACY.md](PRIVACY.md). To report a security problem, read [SECURITY.md](SECURITY.md).

## Supported versions

Only the latest release gets fixes. The checks may change between releases. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Every user-facing text must exist in English, French, German and Luxembourgish.

## Licence

EUPL-1.2. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
