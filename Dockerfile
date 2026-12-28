FROM node:24.22.3-bookworm-slim AS build
WORKDIR /srv
COPY . .
RUN npm install --global npm@11.19.1 && npm ci && npm run build && npm prune --omit=dev \
    && mkdir -p /release/apps/web /release/apps/server \
    && cp -r node_modules packages /release/ \
    && cp -r apps/server/package.json apps/server/dist /release/apps/server/ \
    && cp -r apps/web/package.json apps/web/dist /release/apps/web/

FROM node:24.22.3-bookworm-slim
WORKDIR /srv
ENV NODE_ENV=production
COPY --from=build --chown=node:node /release/ ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1))"]
CMD ["node","apps/server/dist/index.js"]
