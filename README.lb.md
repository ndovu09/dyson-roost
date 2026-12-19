<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
<!-- Luxembourgish: needs a native speaker's review. -->
# Dyson-Roost

[English](README.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Lëtzebuergesch**

Dyson-Roost iwwerpréift en Open-Source-Projet op Codeberg oder GitHub a gëtt e Badge op fënnef Stufen. Et kuckt eelef Beräicher: regelméisseg Updates, Sécherheet vun der Websäit, Sécherheet vum Code an den Ofhängegkeeten, Sécherheet vun der Informatioun, DSGVO, EU-Recht, nationaalt Recht vun de Länner, wou et benotzt gëtt (Lëtzebuerg, Frankräich, Däitschland, Groussbritannien, Gambia; kuckt docs/countries.md), kloer Dokumentatioun, aner Standarden, onofhängeg Tester an de Standard fir digital ëffentlech Gidder.

E Projet muss als éischt mindestens 90 Deeg al sinn an an op d’mannst 4 vun de leschten 13 Wochen aktiv gewiescht sinn. E puer Iwwerpréiwunge si fir all Badge Flicht. Déi komplett Lëscht steet an [docs/criteria.lb.md](docs/criteria.lb.md).

Net mat Dyson Ltd. verbonnen.

## Wéi et funktionéiert

Setzt e Repository op der Websäit derbäi: E **bleift op der Lëscht** an Dyson-Roost iwwerpréift en **op d’mannst eemol d’Woch**, an no all Push, wann de Projet de Webhook ariicht. De Badge an engem README oder op enger Websäit gëtt live gezeechent: E **klëmmt oder fält vum selwen** a leeft 35 Deeg no der leschter gelongener Iwwerpréiwung of.

Fënnef Stufen: **um Wee zur Konformitéit**, **Bronze**, **Sëlwer**, **Gold** a **Platin**. All Resultatsäit huet en nummeréierte **Verbesserungsplang**: wat déi nächst Stuf brauch, wéi eng Ännerungen am séiersten hëllefen, wéi vill Punkte se bréngen, a Startdateien a véier Sproochen.

All Badge verlinkt op seng **Iwwerpréiwungssäit** (`/r/<host>/<besëtzer>/<repo>`) mam neiste Resultat, engem Iwwerpréiwungscode, dem Verlaf a Linken op déi onofhängeg Tester: OpenSSF Scorecard, OpenSSF Best Practices, MDN HTTP Observatory, REUSE, de Register vun den digitalen ëffentleche Gidder an internet.nl.

## Installatioun

Dir braucht Node.js 22 oder méi nei. Et gëtt keng Ofhängegkeeten.

```sh
git clone https://codeberg.org/ndovu09/dyson-roost.git
cd dyson-roost
npm test
```

## Notzung

```sh
node bin/roost.mjs https://codeberg.org/ndovu09/dyson-nestbox
node bin/roost.mjs https://github.com/besëtzer/projet --json
node bin/roost.mjs https://codeberg.org/besëtzer/projet --min bronze
npm start
```

Token si fräiwëlleg: `GITHUB_TOKEN` fir GitHub, `CODEBERG_TOKEN` fir Codeberg oder en anere Forgejo-Server.

## D’Websäit publizéieren

Bedreift de Service op engem Server (Caddy, systemd oder Docker): kuckt [docs/hosting.md](docs/hosting.md). Matmaachen a Critèren virschloen: [GOVERNANCE.md](GOVERNANCE.md) an [docs/community.md](docs/community.md).

## Server vu Schoulen

Eng Schoul, déi d’Software op hirem eegene Server bedreift, kann e Badge fir dës Installatioun kréien. De Server publizéiert eng Zoustëmmungsdatei, `/.well-known/dyson-roost.json`; Dyson-Roost iwwerpréift en dann op d’mannst eemol d’Woch vu bausse. D’Ëffentlechkeet gesäit just d’Stuf; d’Schoul gesäit d’Detailer iwwer e private Link. Kuckt [docs/site-check.md](docs/site-check.md).

## Grenzen

Dyson-Roost liest Dateien, Astellungen an Headeren. E Badge ass en Zeeche fir gutt Praxis, keng juristesch Meenung a keng Zertifikatioun.

## Lizenz

EUPL-1.2. Kuckt [LICENSE](LICENSE).
