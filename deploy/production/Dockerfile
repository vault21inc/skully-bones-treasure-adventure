FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS base
WORKDIR /game
COPY package*.json ./
FROM base AS build
RUN npm ci --ignore-scripts --no-fund --no-audit
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts --no-fund --no-audit
FROM base
ENV NODE_ENV=production
COPY --from=build /game/node_modules node_modules
COPY --from=build /game/dist dist
COPY server server
COPY src src
COPY docs docs
USER node
CMD ["node","server/web.mjs"]
