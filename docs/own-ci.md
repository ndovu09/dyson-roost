<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Checking your own project in CI

A project can run Dyson-Roost in its own pipeline, for example to stop a release that would drop below silver.

## Forgejo Actions (Codeberg)

```yaml
# .forgejo/workflows/roost.yml
name: roost
on:
  schedule: [{ cron: '41 5 * * 1' }]
  workflow_dispatch:
jobs:
  roost:
    runs-on: codeberg-tiny
    container: { image: node:22-bookworm }
    steps:
      - run: git clone --depth=1 https://codeberg.org/ndovu09/dyson-roost.git /tmp/roost
      - run: node /tmp/roost/bin/roost.mjs "${{ github.server_url }}/${{ github.repository }}" --min silver
        env:
          CODEBERG_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

## GitHub Actions

```yaml
# .github/workflows/roost.yml
name: roost
on:
  schedule: [{ cron: '41 5 * * 1' }]
  workflow_dispatch:
permissions: { contents: read }
jobs:
  roost:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with: { node-version: 22 }
      - run: git clone --depth=1 https://codeberg.org/ndovu09/dyson-roost.git /tmp/roost
      - run: node /tmp/roost/bin/roost.mjs "https://github.com/${{ github.repository }}" --min silver
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

For the public badge, add the project on the Dyson-Roost website instead: a badge built by the project's own CI is not independent.
