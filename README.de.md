<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Dyson-Roost

[English](README.md) · [Français](README.fr.md) · **Deutsch** · [Lëtzebuergesch](README.lb.md)

Dyson-Roost prüft ein Open-Source-Projekt auf Codeberg oder GitHub und vergibt ein Abzeichen auf fünf Stufen. Es betrachtet elf Bereiche: regelmäßige Updates, Website-Sicherheit, Code- und Lieferkettensicherheit, Informationssicherheit, DSGVO, EU-Recht, nationales Recht der Länder, in denen es genutzt wird (Luxemburg, Frankreich, Deutschland, Vereinigtes Königreich, Gambia; siehe docs/countries.md), klare Dokumentation, weitere Standards, unabhängige Tests und den Standard für digitale öffentliche Güter.

Ein Projekt muss zuerst mindestens 90 Tage alt sein und in mindestens 4 der letzten 13 Wochen aktiv gewesen sein. Einige Prüfungen sind für jedes Abzeichen Pflicht. Die vollständige Liste steht in [docs/criteria.de.md](docs/criteria.de.md).

Nicht mit Dyson Ltd. verbunden.

## So funktioniert es

Fügen Sie ein Repository auf der Website hinzu: Es **bleibt auf der Liste** und Dyson-Roost prüft es **mindestens einmal pro Woche**, und nach jedem Push, wenn das Projekt den Webhook einrichtet. Das Abzeichen in einem README oder auf einer Website wird live erzeugt: Es **steigt oder sinkt von selbst** und läuft 35 Tage nach der letzten erfolgreichen Prüfung ab.

Fünf Stufen: **auf dem Weg zur Konformität**, **Bronze**, **Silber**, **Gold** und **Platin**. Jede Ergebnisseite enthält einen nummerierten **Verbesserungsplan**: was die nächste Stufe braucht, welche Änderungen am schnellsten helfen, wie viele Punkte sie bringen, und Startdateien in vier Sprachen.

Jedes Abzeichen verlinkt auf seine **Prüfseite** (`/r/<host>/<besitzer>/<repo>`) mit dem neuesten Ergebnis, einem Prüfcode, dem Verlauf und Links zu den unabhängigen Tests: OpenSSF Scorecard, OpenSSF Best Practices, MDN HTTP Observatory, REUSE, das Register digitaler öffentlicher Güter und internet.nl.

## Installation

Sie brauchen Node.js 22 oder neuer. Es gibt keine Abhängigkeiten.

```sh
git clone https://codeberg.org/ndovu09/dyson-roost.git
cd dyson-roost
npm test
```

## Verwendung

```sh
node bin/roost.mjs https://codeberg.org/ndovu09/dyson-nestbox
node bin/roost.mjs https://github.com/besitzer/projekt --json
node bin/roost.mjs https://codeberg.org/besitzer/projekt --min bronze
npm start
```

Token sind freiwillig: `GITHUB_TOKEN` für GitHub, `CODEBERG_TOKEN` für Codeberg oder einen anderen Forgejo-Server.

## Website veröffentlichen

Betreiben Sie den Dienst auf einem Server (Caddy, systemd oder Docker): siehe [docs/hosting.md](docs/hosting.md). Mitmachen und Kriterien vorschlagen: [GOVERNANCE.md](GOVERNANCE.md) und [docs/community.md](docs/community.md).

## Server von Schulen

Eine Schule, die die Software auf ihrem eigenen Server betreibt, kann ein Abzeichen für diese Installation bekommen. Der Server veröffentlicht eine Einwilligungsdatei, `/.well-known/dyson-roost.json`; Dyson-Roost prüft ihn dann mindestens einmal pro Woche von außen. Die Öffentlichkeit sieht nur die Stufe; die Schule sieht die Einzelheiten über einen privaten Link. Siehe [docs/site-check.md](docs/site-check.md).

## Grenzen

Dyson-Roost liest Dateien, Einstellungen und Header. Ein Abzeichen ist ein Zeichen guter Praxis, keine Rechtsauskunft und keine Zertifizierung.

## Lizenz

EUPL-1.2. Siehe [LICENSE](LICENSE).
