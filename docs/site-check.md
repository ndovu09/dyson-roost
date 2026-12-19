<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Badges for school servers (site check)

A project's badge describes its code and the one website its `roost.json` names. A school that runs the software on its own server can also have a badge for **that installation**. This guide explains how it works and what a server must publish.

## What is checked

Only what anyone can see from outside, at the school's address:

- **Server security:** HTTP redirects to HTTPS (required), HSTS, Content Security Policy, nosniff, Referrer-Policy, protection against framing, cookies, `security.txt`, the MDN HTTP Observatory grade.
- **Connection and DNS:** TLS 1.3 and certificate validity, IPv6, DNSSEC, CAA.
- **Privacy and legal notices:** a privacy notice (required) and a legal notice (required) published on the server, nothing loaded from other sites, no trackers, pages that declare their language.
- **Kept up to date:** the installed version against the project's latest release. A release out for less than 30 days counts as partly done; after that an old version counts as missing.
- **The software's own result:** taken from the project's Dyson-Roost check (90 or more passes, 75 or more counts as partly done).

The levels are the same as for projects (working towards compliance, bronze, silver, gold, platinum). A server must first pass the gate: consent published and the server answering over HTTPS. Nothing is ever logged in to, scanned for ports or tested with attacks.

## Consent: `/.well-known/dyson-roost.json`

Dyson-Roost checks a server only while it publishes this file:

```json
{
  "consent": true,
  "project": "https://codeberg.org/ndovu09/dyson-nestbox",
  "version": "1.36.0",
  "listed": false,
  "privacyUrl": "/privacy",
  "legalUrl": "/legal",
  "detailsKeySha256": "SHA-256 of the school's private key, 64 hex characters",
  "contact": "mailto:it@school.example.lu",
  "country": "LU"
}
```

| Field | Meaning |
|---|---|
| `consent` | Must be `true`. Anything else means no consent. |
| `project` | The repository of the software the server runs. Dyson-Roost adds it to its own list if needed and uses its result for the code part. |
| `version` | The installed version, such as `1.36.0`. |
| `listed` | `true` to appear in the public list of servers (level only). Default: not listed. |
| `privacyUrl`, `legalUrl` | Pages on the same server that a program can read (not `#/…` pages drawn by script). |
| `detailsKeySha256` | The SHA-256 of a secret key. Whoever has the key can see the details. |
| `contact` | Optional `mailto:` or `https:` address, shown to the key holder only. |
| `country` | (0.4.0) Where the server is: `LU`, `FR`, `DE`, `GB`, `GM` or `XX` (another country). It decides which data protection authority the privacy notice should name and whether a legal notice is required (not in The Gambia or `XX`; given anyway, it is checked). Default: `LU`. See [countries.md](countries.md). |

- **Adding a server:** anyone can type the address on the site, but nothing is stored unless the file is there.
- **Leaving:** remove the file, or set `"consent": false`. At its next check, Dyson-Roost deletes the server's results and history. The admin can also remove it at once (`DELETE /api/sites/<host>`).
- **How often:** at least once a week; "Check again now" on the page, at most once an hour.

## Who sees what

- **Everyone:** the level, the date, the software it runs, and the badge (`/badge/site/<host>.svg`, `?style=seal`, `?lang=fr|de|lb`). Never the score or the details, because those show where a server is weak.
- **The school:** everything, through its private link `https://<roost>/s/<host>#key=<KEY>`.
  - The key comes after `#`, so browsers never send it in the address.
  - The page sends it to Dyson-Roost only to compare it with `detailsKeySha256`. Dyson-Roost does not store it.

Make a key and its SHA-256 on the server:

```sh
KEY=$(openssl rand -hex 32)
printf %s "$KEY" | sha256sum      # put this value in detailsKeySha256
echo "Private link: https://roost.dyson-nestbox.fr/s/school.example.lu#key=$KEY"
```

Keep the key like a password. To change who can see the details, make a new key and publish its SHA-256.

## For software projects

Software can offer this as a switch for its administrators: generate the key, publish the file, show the private link and the badge code on the admin page. For Dyson-Nestbox this would be a setting under Admin → Security; until then, a school can publish the file by hand (Caddy: `handle /.well-known/dyson-roost.json { root * /etc/dyson-roost-site; file_server }`).
