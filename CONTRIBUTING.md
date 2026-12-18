<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Contributing

Thank you for helping.

1. Open an issue first for a new check, so we can agree on its source and weight.
2. Every check needs a test in `tests/engine.test.mjs`, a reference in `REFS` and text in all four languages (`site/i18n.js`): English, French, German and Luxembourgish. Mark Luxembourgish for native review if you are not sure.
3. Run `npm test` and `node scripts/make-criteria.mjs`, then commit the updated `docs/criteria.*.md`.
4. Do not add dependencies. The website must load nothing from other sites.
5. Sign off your commits (`git commit -s`) to agree to the Developer Certificate of Origin.

To add a project, use the form on the Dyson-Roost website; it then stays on the list. `repos.txt` only lists the projects a new server starts with.
