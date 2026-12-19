// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Starter files offered in the improvement plan. Prose files come in four languages
// (Luxembourgish still needs a native speaker's review); configuration files are the same in every language.
// Replace the CAPITALISED words before committing.

// Which starter file helps with which check.
export const FOR_CHECK = {
  secPolicy: 'security', craVuln: 'security', craSupport: 'security',
  privacy: 'privacy', controller: 'privacy', basis: 'privacy', retention: 'privacy', rights: 'privacy', authority: 'privacy', transfers: 'privacy', cnpd: 'privacy', natAuthority: 'privacy', dataExport: 'privacy',
  legalNotice: 'legal', sitePrivacy: 'privacy', siteLegal: 'legal', a11y: 'a11y', contributing: 'contributing', conduct: 'conduct', harmPolicy: 'conduct', ownership: 'governance',
  changelog: 'changelog', gitignore: 'gitignore', depUpdates: 'renovate',
  https: 'headers', hsts: 'headers', csp: 'headers', nosniff: 'headers', referrer: 'headers', framing: 'headers', cookies: 'headers', observatory: 'headers',
  secTxt: 'securitytxt', repoSecTxt: 'securitytxt', scanning: 'scanning', secretScan: 'secrets', sbom: 'sbom',
  reuse: 'reuse', reuseApi: 'reuse', publiccode: 'publiccode', insights: 'insights', sdg: 'roost', dpgListed: 'roost',
  signed: 'signing', scorecardScore: 'scorecard', ipv6: 'dns', dnssec: 'dns', caa: 'dns', htmlLang: 'lang', tls13: 'headers',
};

const L = (en, fr, de, lb) => ({ en, fr, de, lb });

export const TEMPLATES = {
  security: { file: 'SECURITY.md', text: L(
`# Security policy

## Supported versions

The latest release gets security fixes for at least 12 months after the next release.

## Reporting a vulnerability

Please do not open a public issue. Write to SECURITY@YOUR-DOMAIN or use a private security advisory.

- We confirm receipt within 3 working days.
- We aim to publish a fix within 30 days.
- We publish an advisory (with a CVE when relevant) and credit you if you wish. This is coordinated disclosure.
- Under the EU Cyber Resilience Act we report actively exploited vulnerabilities to the CSIRT and ENISA when it applies to us.
`,
`# Politique de sécurité

## Versions prises en charge

La dernière version reçoit des correctifs de sécurité pendant au moins 12 mois après la suivante.

## Signaler une vulnérabilité

N’ouvrez pas de ticket public. Écrivez à SECURITY@VOTRE-DOMAINE ou utilisez un avis de sécurité privé.

- Nous accusons réception sous 3 jours ouvrés.
- Nous visons un correctif sous 30 jours.
- Nous publions un avis (avec un CVE si besoin) et vous créditons si vous le souhaitez. C’est une divulgation coordonnée.
- Au titre du règlement européen sur la cyberrésilience (CRA), nous signalons les vulnérabilités activement exploitées au CSIRT et à l’ENISA lorsque cela nous concerne.
`,
`# Sicherheitsrichtlinie

## Unterstützte Versionen

Die neueste Version erhält mindestens 12 Monate nach dem nächsten Release Sicherheitskorrekturen.

## Schwachstellen melden

Bitte kein öffentliches Issue eröffnen. Schreiben Sie an SECURITY@IHRE-DOMAIN oder nutzen Sie ein privates Security Advisory.

- Wir bestätigen den Eingang innerhalb von 3 Arbeitstagen.
- Wir streben eine Korrektur innerhalb von 30 Tagen an.
- Wir veröffentlichen einen Hinweis (bei Bedarf mit CVE) und nennen Sie auf Wunsch. Das ist koordinierte Offenlegung.
- Nach dem Cyber Resilience Act melden wir aktiv ausgenutzte Schwachstellen an das CSIRT und die ENISA, wenn er für uns gilt.
`,
`# Sécherheetsrichtlinn

## Ënnerstëtzt Versiounen

Déi neist Versioun kritt op d’mannst 12 Méint no der nächster Versioun Sécherheetskorrekturen.

## Eng Schwachstell mellen

Maacht w.e.g. keen ëffentlechen Issue op. Schreift un SECURITY@ÄR-DOMAIN oder benotzt e privat Security Advisory.

- Mir confirméieren den Empfang bannent 3 Aarbechtsdeeg.
- Mir wëllen eng Korrektur bannent 30 Deeg publizéieren.
- Mir publizéieren en Hiweis (wann néideg mat CVE) an nennen Iech, wann Dir dat wëllt. Dat ass koordinéiert Offenlegung.
- Nom Cyber Resilience Act mellen mir aktiv ausgenotzt Schwachstellen un de CSIRT an d’ENISA, wann en op eis zoutrëfft.
`) },

  privacy: { file: 'PRIVACY.md', text: L(
`# Privacy notice

**Controller:** YOUR NAME OR ORGANISATION, ADDRESS. Contact: PRIVACY@YOUR-DOMAIN.

**What we process and why:** LIST EACH KIND OF DATA AND ITS PURPOSE.

**Legal basis:** for each purpose, the basis under Article 6 GDPR (for example public task, contract, legitimate interest or consent).

**Retention:** HOW LONG EACH KIND OF DATA IS KEPT, or the rule that decides it.

**Hosting and transfers:** data is hosted in COUNTRY. There is no transfer outside the EU or EEA / transfers to COUNTRY rely on SAFEGUARD.

**Your rights:** access, rectification, erasure, restriction, objection and data portability. You can export your data from WHERE IN THE APP. Contact us to use your rights.

**Complaints:** you can complain to the CNPD (Commission nationale pour la protection des données, Luxembourg) or to the authority where you live.
`,
`# Politique de confidentialité

**Responsable du traitement :** VOTRE NOM OU ORGANISATION, ADRESSE. Contact : PRIVACY@VOTRE-DOMAINE.

**Données traitées et finalités :** LISTEZ CHAQUE TYPE DE DONNÉES ET SA FINALITÉ.

**Base légale :** pour chaque finalité, la base de l’article 6 du RGPD (mission d’intérêt public, contrat, intérêt légitime ou consentement).

**Durée de conservation :** DURÉE POUR CHAQUE TYPE DE DONNÉES, ou la règle qui la fixe.

**Hébergement et transferts :** les données sont hébergées en PAYS. Aucun transfert hors UE ou EEE / les transferts vers PAYS reposent sur GARANTIE.

**Vos droits :** accès, rectification, effacement, limitation, opposition et portabilité. Vous pouvez exporter vos données depuis ENDROIT DANS L’APPLICATION. Contactez-nous pour exercer vos droits.

**Réclamations :** vous pouvez saisir la CNPD (Commission nationale pour la protection des données, Luxembourg) ou l’autorité de votre lieu de résidence.
`,
`# Datenschutzerklärung

**Verantwortlicher:** IHR NAME ODER IHRE ORGANISATION, ANSCHRIFT. Kontakt: PRIVACY@IHRE-DOMAIN.

**Welche Daten wir wozu verarbeiten:** JEDE DATENART MIT IHREM ZWECK.

**Rechtsgrundlage:** für jeden Zweck die Grundlage nach Artikel 6 DSGVO (öffentliche Aufgabe, Vertrag, berechtigtes Interesse oder Einwilligung).

**Speicherdauer:** WIE LANGE JEDE DATENART GESPEICHERT WIRD oder die Regel dafür.

**Hosting und Übermittlungen:** Die Daten liegen in LAND. Keine Übermittlung außerhalb von EU/EWR / Übermittlungen nach LAND stützen sich auf GARANTIE.

**Ihre Rechte:** Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und Datenübertragbarkeit. Sie können Ihre Daten unter ORT IN DER ANWENDUNG exportieren. Kontaktieren Sie uns, um Ihre Rechte auszuüben.

**Beschwerden:** bei der CNPD (Commission nationale pour la protection des données, Luxemburg) oder der Behörde Ihres Wohnorts.
`,
`# Dateschutzerklärung

**Verantwortlechen:** ÄRE NUMM ODER ÄR ORGANISATIOUN, ADRESS. Kontakt: PRIVACY@ÄR-DOMAIN.

**Wat fir Donnéeë mir firwat veraarbechten:** ALL DONNÉENART MAT HIREM ZWECK.

**Rechtsgrondlag:** fir all Zweck d’Grondlag no Artikel 6 DSGVO (ëffentlech Aufgab, Kontrakt, berechtegten Interessi oder Zoustëmmung).

**Späicherdauer:** WÉI LAANG ALL DONNÉENART GEHALE GËTT, oder d’Regel dofir.

**Hosting an Iwwermëttlungen:** D’Donnéeë leien a(n) LAND. Keng Iwwermëttlung baussent der EU oder dem EWR / Iwwermëttlungen an LAND stëtze sech op GARANTIE.

**Är Rechter:** Auskunft, Berichtegung, Läschung, Aschränkung, Widdersproch an Iwwerdroung vun den Donnéeën. Dir kënnt Är Donnéeën ënner PLAZ AN DER APP exportéieren. Kontaktéiert eis, fir Är Rechter auszeüben.

**Reklamatiounen:** bei der CNPD (Commission nationale pour la protection des données, Lëtzebuerg) oder bei der Autoritéit wou Dir wunnt.
`) },

  legal: { file: 'docs/legal-notice.md', text: L(
`# Legal notice

**Publisher:** YOUR NAME OR ORGANISATION
**Address:** POSTAL ADDRESS
**E-mail:** CONTACT@YOUR-DOMAIN
**Company register (RCS) and VAT number:** IF A BUSINESS
**Hosting:** HOST NAME AND ADDRESS
`,
`# Mentions légales

**Éditeur :** VOTRE NOM OU ORGANISATION
**Adresse :** ADRESSE POSTALE
**E-mail :** CONTACT@VOTRE-DOMAINE
**Numéro RCS et numéro de TVA :** POUR UNE ENTREPRISE
**Hébergement :** NOM ET ADRESSE DE L’HÉBERGEUR
`,
`# Impressum

**Herausgeber:** IHR NAME ODER IHRE ORGANISATION
**Anschrift:** POSTANSCHRIFT
**E-Mail:** KONTAKT@IHRE-DOMAIN
**Handelsregister (RCS) und USt-IdNr.:** BEI UNTERNEHMEN
**Hosting:** NAME UND ANSCHRIFT DES HOSTERS
`,
`# Impressum

**Editeur:** ÄRE NUMM ODER ÄR ORGANISATIOUN
**Adress:** POSTADRESS
**E-Mail:** KONTAKT@ÄR-DOMAIN
**Handelsregister (RCS) an TVA-Nummer:** FIR ENG FIRMA
**Hosting:** NUMM AN ADRESS VUM HOSTER
`) },

  a11y: { file: 'docs/accessibility.md', text: L(
`# Accessibility statement

PROJECT aims to meet WCAG 2.2 level AA (EN 301 549).

**Status:** partly conformant. **Known gaps:** LIST THEM, with a date for each fix.
**How we checked:** self-assessment on DATE (keyboard, contrast, screen reader NAME).
**Contact:** report a barrier to ACCESSIBILITY@YOUR-DOMAIN. We reply within 10 working days.
`,
`# Déclaration d’accessibilité

PROJET vise la conformité WCAG 2.2 niveau AA (EN 301 549).

**État :** partiellement conforme. **Lacunes connues :** LISTEZ-LES, avec une date de correction pour chacune.
**Méthode :** auto-évaluation du DATE (clavier, contrastes, lecteur d’écran NOM).
**Contact :** signalez un obstacle à ACCESSIBILITE@VOTRE-DOMAINE. Réponse sous 10 jours ouvrés.
`,
`# Erklärung zur Barrierefreiheit

PROJEKT strebt WCAG 2.2 Stufe AA (EN 301 549) an.

**Stand:** teilweise konform. **Bekannte Lücken:** AUFLISTEN, jeweils mit Datum der Behebung.
**Prüfmethode:** Selbstbewertung vom DATUM (Tastatur, Kontraste, Screenreader NAME).
**Kontakt:** Barrieren an BARRIEREFREIHEIT@IHRE-DOMAIN melden. Antwort innerhalb von 10 Arbeitstagen.
`,
`# Erklärung zur Accessibilitéit

PROJET zielt op WCAG 2.2 Niveau AA (EN 301 549).

**Stand:** deelweis konform. **Bekannte Lücken:** OPZIELEN, all mat engem Datum fir d’Behiewen.
**Method:** Selbstevaluatioun vum DATUM (Tastatur, Kontraster, Screenreader NUMM).
**Kontakt:** mellt eng Barrière un ACCESSIBILITE@ÄR-DOMAIN. Äntwert bannent 10 Aarbechtsdeeg.
`) },

  contributing: { file: 'CONTRIBUTING.md', text: L(
`# Contributing

Thank you for helping. Open an issue before large changes. Every change needs a test and a CHANGELOG line. Sign off your commits (git commit -s) to agree to the Developer Certificate of Origin. A maintainer reviews every pull request.
`,
`# Contribuer

Merci de votre aide. Ouvrez un ticket avant un grand changement. Chaque modification demande un test et une ligne dans le CHANGELOG. Signez vos commits (git commit -s) pour accepter le Developer Certificate of Origin. Un mainteneur relit chaque demande de fusion.
`,
`# Mitwirken

Danke für Ihre Hilfe. Eröffnen Sie vor großen Änderungen ein Issue. Jede Änderung braucht einen Test und eine Zeile im CHANGELOG. Zeichnen Sie Commits ab (git commit -s), um dem Developer Certificate of Origin zuzustimmen. Jeder Pull-Request wird von einer Maintainerin oder einem Maintainer geprüft.
`,
`# Matmaachen

Merci fir Är Hëllef. Maacht virun enger grousser Ännerung en Issue op. All Ännerung brauch en Test an eng Linn am CHANGELOG. Ënnerschreift Är Commits (git commit -s), fir dem Developer Certificate of Origin zouzestëmmen. All Pull-Request gëtt vun engem Maintainer nogekuckt.
`) },

  conduct: { file: 'CODE_OF_CONDUCT.md', text: L(
`# Code of conduct

We follow the Contributor Covenant 2.1: https://www.contributor-covenant.org/version/2/1/code_of_conduct/

Report harassment or harmful content to CONDUCT@YOUR-DOMAIN. Reports are handled in confidence within 5 working days. Content that breaks the law is removed and, where required, reported to the authorities.
`,
`# Code de conduite

Nous suivons le Contributor Covenant 2.1 : https://www.contributor-covenant.org/version/2/1/code_of_conduct/

Signalez le harcèlement ou un contenu nuisible à CONDUITE@VOTRE-DOMAINE. Les signalements sont traités en toute confidentialité sous 5 jours ouvrés. Un contenu illégal est retiré et, si nécessaire, signalé aux autorités.
`,
`# Verhaltenskodex

Wir folgen dem Contributor Covenant 2.1: https://www.contributor-covenant.org/version/2/1/code_of_conduct/

Melden Sie Belästigung oder schädliche Inhalte an VERHALTEN@IHRE-DOMAIN. Meldungen werden vertraulich innerhalb von 5 Arbeitstagen bearbeitet. Rechtswidrige Inhalte werden entfernt und, wo nötig, den Behörden gemeldet.
`,
`# Verhalenskodex

Mir halen eis un de Contributor Covenant 2.1: https://www.contributor-covenant.org/version/2/1/code_of_conduct/

Mellt Belästegung oder schiedlech Inhalter un VERHALEN@ÄR-DOMAIN. Meldunge ginn vertraulech bannent 5 Aarbechtsdeeg behandelt. Illegal Inhalter ginn ewechgeholl an, wann néideg, den Autoritéite gemellt.
`) },

  governance: { file: 'GOVERNANCE.md', text: L(
`# Governance

**Owner:** YOUR NAME OR ORGANISATION owns the project and its name.
**Maintainers:** listed in MAINTAINERS.md. They review and merge changes.
**Decisions:** proposals are discussed in public issues for at least 14 days. Maintainers decide by consensus; if there is none, the owner decides and explains why.
**Becoming a maintainer:** after sustained, reviewed contributions, by agreement of the existing maintainers.
`,
`# Gouvernance

**Propriétaire :** VOTRE NOM OU ORGANISATION possède le projet et son nom.
**Mainteneurs :** listés dans MAINTAINERS.md. Ils relisent et fusionnent les modifications.
**Décisions :** les propositions sont discutées dans des tickets publics pendant au moins 14 jours. Les mainteneurs décident par consensus ; à défaut, le propriétaire tranche et explique pourquoi.
**Devenir mainteneur :** après des contributions régulières et relues, avec l’accord des mainteneurs.
`,
`# Steuerung

**Eigentümer:** IHR NAME ODER IHRE ORGANISATION besitzt das Projekt und seinen Namen.
**Maintainer:** in MAINTAINERS.md aufgeführt. Sie prüfen und übernehmen Änderungen.
**Entscheidungen:** Vorschläge werden mindestens 14 Tage in öffentlichen Issues besprochen. Die Maintainer entscheiden im Konsens; gibt es keinen, entscheidet der Eigentümer und begründet es.
**Maintainer werden:** nach anhaltenden, geprüften Beiträgen, mit Zustimmung der Maintainer.
`,
`# Gouvernance

**Proprietär:** ÄRE NUMM ODER ÄR ORGANISATIOUN besëtzt de Projet a säin Numm.
**Maintainer:** an MAINTAINERS.md opgezielt. Si kucken Ännerungen no an iwwerhuelen se.
**Decisiounen:** Virschléi ginn op d’mannst 14 Deeg an ëffentlechen Issues diskutéiert. D’Maintainer decidéieren am Konsens; wann et keen gëtt, decidéiert de Proprietär a seet firwat.
**Maintainer ginn:** no reegelméissegen, nogekuckte Bäiträg, mat der Zoustëmmung vun de Maintainer.
`) },

  changelog: { file: 'CHANGELOG.md', same:
`# Changelog

All notable changes are listed here (format: https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
### Changed
### Fixed
### Security
` },

  gitignore: { file: '.gitignore', same: `.env\n.env.*\n!.env.example\n*.pem\n*.key\nnode_modules/\n*.log\n.DS_Store\n` },

  renovate: { file: 'renovate.json', same: `{\n  "$schema": "https://docs.renovatebot.com/renovate-schema.json",\n  "extends": ["config:recommended"],\n  "schedule": ["before 6am on monday"],\n  "vulnerabilityAlerts": { "enabled": true }\n}\n` },

  headers: { file: 'Caddyfile (or nginx / .htaccess)', same:
`# Caddy (TLS 1.3, HTTPS redirect and certificates are automatic)
example.org {
  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "no-referrer"
    Permissions-Policy "camera=(), microphone=(), geolocation=()"
    -Server
  }
  root * /srv/site
  file_server
}

# nginx
# add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
# add_header Content-Security-Policy "default-src 'self'; frame-ancestors 'none'" always;
# add_header X-Content-Type-Options "nosniff" always;
# add_header Referrer-Policy "no-referrer" always;
# ssl_protocols TLSv1.2 TLSv1.3;

# Apache .htaccess
# Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
# Header always set Content-Security-Policy "default-src 'self'; frame-ancestors 'none'"
# Header always set X-Content-Type-Options "nosniff"
# Header always set Referrer-Policy "no-referrer"
# Cookies: Set-Cookie: name=value; Secure; HttpOnly; SameSite=Lax
` },

  securitytxt: { file: '.well-known/security.txt', same:
`Contact: mailto:SECURITY@YOUR-DOMAIN
Expires: 2027-12-31T23:00:00.000Z
Preferred-Languages: en, fr, de, lb
Policy: https://YOUR-FORGE/OWNER/REPO/src/branch/main/SECURITY.md
Canonical: https://YOUR-DOMAIN/.well-known/security.txt
` },

  scanning: { file: '.forgejo/workflows/scan.yml', same:
`name: scan
on: [push, pull_request]
jobs:
  osv:
    runs-on: codeberg-tiny
    container: { image: ghcr.io/google/osv-scanner:latest }
    steps:
      - run: git clone --depth=1 "\${{ github.server_url }}/\${{ github.repository }}" /src
      - run: osv-scanner scan source -r /src
# On GitHub: turn on CodeQL in Settings → Code security, or use google/osv-scanner-action.
` },

  secrets: { file: '.forgejo/workflows/secrets.yml', same:
`name: secrets
on: [push, pull_request]
jobs:
  gitleaks:
    runs-on: codeberg-tiny
    container: { image: ghcr.io/gitleaks/gitleaks:latest }
    steps:
      - run: git clone "\${{ github.server_url }}/\${{ github.repository }}" /src
      - run: gitleaks git /src --redact
` },

  sbom: { file: 'CI step', same:
`# Node.js
npx --yes @cyclonedx/cyclonedx-npm --output-file sbom.cdx.json
# Any language (Syft)
syft dir:. -o cyclonedx-json=sbom.cdx.json
# Attach sbom.cdx.json to each release.
` },

  reuse: { file: 'REUSE.toml', same:
`version = 1

[[annotations]]
path = "**"
precedence = "closest"
SPDX-FileCopyrightText = "2026 YOUR NAME"
SPDX-License-Identifier = "EUPL-1.2"

# Then: put the licence text in LICENSES/EUPL-1.2.txt, run "reuse lint",
# and register the repository at https://api.reuse.software/register
` },

  publiccode: { file: 'publiccode.yml', same:
`publiccodeYmlVersion: "0.4"
name: PROJECT
url: "https://YOUR-FORGE/OWNER/REPO"
softwareVersion: "1.0.0"
releaseDate: "2026-12-18"
platforms: [web]
categories: [it-development]
developmentStatus: stable
softwareType: "standalone/web"
description:
  en:
    shortDescription: "ONE SENTENCE"
    longDescription: "A FEW SENTENCES (at least 150 characters)."
    features: [FEATURE]
legal:
  license: EUPL-1.2
  repoOwner: YOUR NAME OR ORGANISATION
maintenance:
  type: community
  contacts: [{ name: YOUR NAME }]
localisation:
  localisationReady: true
  availableLanguages: [en, fr, de, lb]
` },

  insights: { file: 'security-insights.yml', same:
`# OpenSSF Security Insights 2.0 – see https://github.com/ossf/security-insights-spec
header:
  schema-version: 2.0.0
  last-updated: '2026-12-18'
  last-reviewed: '2026-12-18'
  url: https://YOUR-FORGE/OWNER/REPO
project:
  name: PROJECT
  vulnerability-reporting:
    reports-accepted: true
    bug-bounty-available: false
    policy: https://YOUR-FORGE/OWNER/REPO/src/branch/main/SECURITY.md
repository:
  url: https://YOUR-FORGE/OWNER/REPO
  status: active
  accepts-change-request: true
  accepts-automated-change-request: true
  license:
    url: https://YOUR-FORGE/OWNER/REPO/src/branch/main/LICENSE
    expression: EUPL-1.2
` },

  roost: { file: 'roost.json', same:
`{
  "website": "https://YOUR-DOMAIN",
  "personalData": true,
  "userInterface": true,
  "mirror": "https://github.com/OWNER/REPO",
  "bestPracticesId": 12345,
  "sdgs": [4],
  "dpgApplication": "GID0000000"
}
` },

  signing: { file: 'terminal', same:
`# Sign every commit with your SSH key
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
# Then add the same public key as a signing key in Codeberg or GitHub settings.
` },

  scorecard: { file: '.github/workflows/scorecard.yml', same:
`name: scorecard
on:
  schedule: [{ cron: '30 1 * * 1' }]
  push: { branches: [main] }
permissions: read-all
jobs:
  analysis:
    runs-on: ubuntu-latest
    permissions: { security-events: write, id-token: write }
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with: { persist-credentials: false }
      - uses: ossf/scorecard-action@23f22cd43608bae7a1f1fa2603d7314dee9538a5 # v2.6.0
        with: { results_file: results.sarif, results_format: sarif, publish_results: true }
      - uses: github/codeql-action/upload-sarif@536ab0cf61cdc964bbc218ac93b5274e7c297b2c # v4.39.7
        with: { sarif_file: results.sarif }
# Codeberg projects: set up a push mirror to GitHub and add "mirror" to roost.json.
` },

  dns: { file: 'DNS zone', same:
`; IPv6 – ask your host for the address
example.org.   3600  IN  AAAA  2001:db8::10
; Only Let's Encrypt may issue certificates
example.org.   3600  IN  CAA   0 issue "letsencrypt.org"
example.org.   3600  IN  CAA   0 iodef "mailto:SECURITY@YOUR-DOMAIN"
; DNSSEC: switch it on in your registrar's or DNS host's control panel
` },

  lang: { file: 'index.html', same: `<!DOCTYPE html>\n<html lang="en">  <!-- fr, de, lb … for pages in other languages -->\n` },
};

export function templateFor(checkId, lang) {
  const k = FOR_CHECK[checkId];
  const t = k && TEMPLATES[k];
  if (!t) return null;
  return { key: k, file: t.file, body: t.same || t.text[lang] || t.text.en };
}
