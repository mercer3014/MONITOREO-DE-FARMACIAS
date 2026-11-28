# Contexto de build: raíz del monorepo
#   docker build -f apps/backend/Dockerfile .
FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.18.3 --activate

# La etapa build sirve también como imagen de herramientas:
#   docker build -f apps/backend/Dockerfile --target build -t farmacias-api-herramientas .
FROM base AS build
RUN apk add --no-cache python3 make g++
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile --filter backend...
COPY packages/shared packages/shared
COPY apps/backend apps/backend
# Migraciones SQL: las usa la etapa de herramientas (drizzle-kit migrate). La semilla se monta al ejecutar.
COPY database/migrations database/migrations
RUN pnpm --filter @farmacia/shared build && pnpm --filter backend build
RUN pnpm --filter=backend deploy --prod --legacy /prod
# pnpm deploy omite dist/ porque está en .gitignore; se copia el resultado del build.
# Con --legacy, @farmacia/shared puede quedar como enlace: se reemplaza por una copia real.
RUN rm -rf /prod/node_modules/@farmacia/shared \
 && mkdir -p /prod/dist /prod/node_modules/@farmacia/shared \
 && cp -a /app/apps/backend/dist/. /prod/dist/ \
 && cp -a /app/packages/shared/dist /prod/node_modules/@farmacia/shared/dist \
 && cp /app/packages/shared/package.json /prod/node_modules/@farmacia/shared/package.json
RUN test -f /prod/dist/main.js && test -f /prod/node_modules/@farmacia/shared/dist/index.js

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3010
COPY --from=build --chown=node:node /prod /app
USER node
EXPOSE 3010
CMD ["node", "dist/main.js"]
