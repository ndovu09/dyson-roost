# SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors
# SPDX-License-Identifier: EUPL-1.2
FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json repos.txt ./
COPY site ./site
COPY server ./server
COPY bin ./bin
RUN mkdir -p /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
VOLUME /data
EXPOSE 8080
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/start.mjs"]
