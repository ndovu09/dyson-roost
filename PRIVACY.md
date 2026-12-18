<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Privacy notice for the Dyson-Roost website

**Controller:** James Dyson, 25 Rue Saint-Pierre, 57480 Manderen-Ritzing, France. Contact: j.dyson@orange.fr.

## What happens when you use the site

- The site sets **no cookies** and uses no analytics, fonts or scripts from other sites.
- Your language choice is kept in your browser's local storage (`roost_lang`). It never leaves your device.
- Checks run on the Dyson-Roost server. It contacts the forge (GitHub, Codeberg or another Forgejo server), the project's website and the independent test services (OpenSSF Scorecard and Best Practices, MDN HTTP Observatory, REUSE API, Digital Public Goods API, Cloudflare's DNS resolver). It sends them only the repository and website addresses, never anything about you.
- **The server keeps no access log.** To limit how often one visitor can add projects, it keeps a hash of the visitor's address, salted with a random value that changes every day, in memory only.
- **Badges on other websites:** when a website shows a Dyson-Roost badge, its visitors' browsers fetch the image from this server. They send their IP address and browser details like for any image; Dyson-Roost does not record them. A website that prefers to avoid this can copy the badge into its own files.
- The web server in front of Dyson-Roost (Caddy) is configured without an access log.

## Legal basis

Serving pages and badges and limiting abuse: legitimate interest in running a secure, reliable service (Article 6(1)(f) GDPR). The language setting is strictly necessary for the service you asked for, so it needs no consent (ePrivacy Directive Article 5(3); Luxembourg law of 30 May 2005).

## Retention

Dyson-Roost keeps nothing about visitors. The in-memory rate-limit entries disappear within a day.

## Your rights

You have the right of access, rectification, erasure, restriction, objection and portability. Contact the controller to use them.

## Complaints

You can complain to the CNIL (Commission nationale de l'informatique et des libertés), the supervisory authority in France where the controller is based, to the CNPD in Luxembourg, or to the authority where you live.

## Transfers

The server is hosted by Scaleway in Paris, France. Dyson-Roost transfers no personal data outside the EU or EEA; the services it asks about a project receive repository addresses only.

## School servers

When a school's server publishes the Dyson-Roost consent file, Dyson-Roost keeps the server's address, the software and version it runs, the check results and their history. It reads only public pages of that server. The public sees the level only; the details are shown to whoever has the school's private key, which Dyson-Roost never stores. When the consent file is removed, Dyson-Roost deletes these data at its next check. The contact address in the consent file, if any, is shown only to the key holder.

## Weekly reports

Reports describe public repositories, not people. They contain the repository address, dates and check results. They do not contain commit authors' names or e-mail addresses. A project can leave the list at any time with `"optOut": true` in its `roost.json`, or by asking the maintainer.
