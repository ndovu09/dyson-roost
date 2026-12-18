<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Running the Dyson-Roost service

Dyson-Roost is one small Node.js program with no dependencies. It serves the website, keeps the list of projects, checks each one at least once a week and draws the badges live.

## What it does by itself

- **Projects stay added.** Anyone can add a public repository on the site. It stays on the list until the project opts out (`"optOut": true` in `roost.json`) or an admin removes it. A repository that does not exist is not kept.
- **Weekly checks.** Every project is checked again 6 days plus a fixed spread of up to 20 hours after its last check, so never more than 7 days apart. A failed check is retried after 6 hours; after 5 failures in a row the project is marked "unreachable".
- **After a push.** If a project adds the webhook address shown on its page (`/api/hook/<host>/<owner>/<repo>`), it is checked again after each push, at most once an hour. The "Check again now" button follows the same limit.
- **Live badges.** `/badge/<host>/<owner>/<repo>.svg` (add `?style=seal` and `?lang=fr|de|lb`) is drawn from the latest result each time it is asked for. It moves up or down as soon as a check changes the level, and shows "expired" 35 days after the last successful check. Browsers and GitHub's image proxy may keep it for up to 5 minutes.
- **Verification.** Every badge links to `/r/<host>/<owner>/<repo>`, which always shows the latest result, its verification code (the first 16 characters of the SHA-256 of the report), the history and links to the independent tests so anyone can check them.

## School servers

The same service checks school servers that publish the consent file described in [site-check.md](site-check.md). They are stored in `sites.json`, `site-reports/` and `site-history/` in the data folder, rechecked at least once a week, and deleted when their consent file disappears. Remove one at once with `DELETE /api/sites/<host>` and the admin token.

## Independent tests it reads

| Service | What | Needs |
|---|---|---|
| OpenSSF Scorecard (api.scorecard.dev) | supply-chain security score | GitHub or GitLab repository; Codeberg projects give their GitHub mirror as `"mirror"` in `roost.json` |
| OpenSSF Best Practices (bestpractices.dev) | passing / silver / gold | the badge link in the README, or `"bestPracticesId"` |
| MDN HTTP Observatory | header grade | a website |
| REUSE API (FSFE) | licensing compliance | the repository registered at api.reuse.software |
| Digital Public Goods registry | DPG or nominee | — (an application number in `"dpgApplication"` counts as partly done) |
| DNS and TLS, like internet.nl | IPv6, DNSSEC (through Cloudflare's DNS-over-HTTPS resolver), CAA, TLS 1.3 | a website |

Internet.nl's own results need an account for its batch API, so Dyson-Roost runs the same kind of checks itself and links to the internet.nl report for a full test. A service that is down never lowers a score: the check is shown as "not checked yet" and the result is provisional until it answers.

## Install on a server (Debian/Ubuntu with Caddy)

```sh
sudo adduser --system --group roost
sudo git clone https://codeberg.org/ndovu09/dyson-roost.git /opt/dyson-roost
sudo cp /opt/dyson-roost/deploy/dyson-roost.env.example /etc/dyson-roost.env
sudo chmod 600 /etc/dyson-roost.env && sudo nano /etc/dyson-roost.env   # set PUBLIC_URL, tokens, ADMIN_TOKEN
sudo cp /opt/dyson-roost/deploy/dyson-roost.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now dyson-roost
# Add the block from deploy/Caddyfile to /etc/caddy/Caddyfile, then:
sudo systemctl reload caddy
curl https://roost.example.lu/healthz
```

It can run on the same server as Dyson-Nestbox. It needs about 60 MB of memory.

**Updating:** `cd /opt/dyson-roost && sudo git pull && sudo systemctl restart dyson-roost`. Projects, reports and history are in `/var/lib/dyson-roost` and are kept.

**Docker:** `docker build -t dyson-roost . && docker run -d -p 127.0.0.1:8080:8080 -v roost-data:/data -e PUBLIC_URL=https://roost.example.lu dyson-roost`

**Removing a project** (for example at its owner's request):

```sh
curl -X DELETE -H "Authorization: Bearer $ADMIN_TOKEN" https://roost.example.lu/api/projects/codeberg.org/owner/repo
```

## Privacy and security of the service

- No access log, no cookies, nothing loaded from other sites. Rate limits use a salted hash of the address that changes every day and is kept only in memory.
- The server's own pages pass its own website checks: strict CSP with hashes for its two small inline scripts, HSTS, nosniff, no-referrer, frame-ancestors 'none'.
- Checks send only the repository and website addresses to the services in the table above.

## Try it on your computer

`npm run demo` starts the service with three made-up projects and no network: open http://localhost:8099.
