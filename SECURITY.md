<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Security policy

## Supported versions

Only the latest release of Dyson-Roost gets security fixes. A release is supported until the next one comes out, and for at least 12 months after it was published if no newer release exists.

## Reporting a vulnerability

Please do not open a public issue. Write to the maintainer at **j.dyson@orange.fr**, with "Dyson-Roost security" in the subject.

- We confirm that we received your report within 3 working days.
- We aim to publish a fix within 30 days, or sooner for a serious problem.
- We publish an advisory in the release notes and credit you if you wish. This is coordinated disclosure.

Dyson-Roost reads only public data and stores nothing about visitors, so most problems will be in how it reports results. A wrong badge (a project rated higher than it should be) is also worth reporting.

## What Dyson-Roost does to stay safe

- No dependencies, so there is no supply chain to attack.
- All text from repositories is escaped before it is shown.
- The website sets no cookies and loads nothing from other sites.
- Tokens used by the weekly job are CI secrets and are never written to reports.
