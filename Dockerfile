# syntax=docker/dockerfile:1
# La Guardia as a Docker installation on one machine (ADR 0021) – built and started by docker-compose.app.yml.
#
#   tools   – the whole repository with every dependency: runs the migrations and the one-off scripts
#             (`npm run app:first-technician`), never serves.
#   app     – only Next.js' standalone output (`output: "standalone"`), as an unprivileged user.

FROM node:24-bookworm-slim AS tools
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS app
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=tools --chown=node:node /app/.next/standalone ./
COPY --from=tools --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
