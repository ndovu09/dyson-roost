#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
// SPDX-License-Identifier: EUPL-1.2
//
// Starts the Dyson-Roost service. Settings come from the environment:
//
//   PORT=8080  HOST=127.0.0.1           where to listen (put Caddy or nginx in front for HTTPS)
//   PUBLIC_URL=https://roost.example.lu the address people use; badge links are built from it
//   DATA_DIR=/var/lib/dyson-roost        projects, reports and history (JSON files)
//   GITHUB_TOKEN=…  CODEBERG_TOKEN=…     optional, avoid rate limits (read-only tokens are enough)
//   ADMIN_TOKEN=…                        optional, 24+ characters, allows DELETE /api/projects/<key>
//   TRUST_PROXY=1                        read the client address from the last X-Forwarded-For entry (only behind your own proxy)
//   SEED_FILE=repos.txt                  projects to start with when the data folder is empty

import { createRoost } from './roost.mjs';

const env = process.env;
const roost = createRoost({
  dataDir: env.DATA_DIR || 'data',
  publicUrl: env.PUBLIC_URL || `http://localhost:${env.PORT || 8080}`,
  tokens: { github: env.GITHUB_TOKEN, codeberg: env.CODEBERG_TOKEN || env.FORGEJO_TOKEN },
  adminToken: env.ADMIN_TOKEN || '',
  trustProxy: env.TRUST_PROXY === '1',
  seedFile: env.SEED_FILE || new URL('../repos.txt', import.meta.url).pathname,
});
await roost.start();
roost.server.listen(+(env.PORT || 8080), env.HOST || '127.0.0.1', () => {
  console.log(`Dyson-Roost listening on ${env.HOST || '127.0.0.1'}:${env.PORT || 8080} for ${roost.cfg.publicUrl} (${roost.projects.size} projects)`);
});
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { await roost.stop(); process.exit(0); });
