# Contexto de build: raíz del monorepo
#   docker build -f apps/frontend/Dockerfile --build-arg API_INTERNAL_URL=http://farmacias-api:3010 .
FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.18.3 --activate

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile --filter frontend...
COPY packages/shared packages/shared
COPY apps/frontend apps/frontend
# Destino de los rewrites de /api (se fija al compilar). En producción Traefik
# envía /api directo al backend; esto cubre las llamadas del propio servidor Next.
ARG API_INTERNAL_URL=http://farmacias-api:3010
ENV API_INTERNAL_URL=${API_INTERNAL_URL}
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @farmacia/shared build && pnpm --filter frontend build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/frontend/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --from=build --chown=node:node /app/apps/frontend/public ./apps/frontend/public
USER node
EXPOSE 3000
CMD ["node", "apps/frontend/server.js"]
