#!/usr/bin/env bash
# Despliegue en el VPS (Docker Swarm + Traefik). Se ejecuta EN el servidor, desde la raíz del código:
#   bash deploy/desplegar.sh
# Requiere deploy/.env (ver deploy/.env.example). Si existe database/seeds/farmacias-iies-jom.json,
# carga la semilla (idempotente). La semilla NO está en Git: se copia aparte al servidor.
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
cd "$RAIZ"
set -a; . deploy/.env; set +a
: "${DOMINIO:?}" "${DB_PASSWORD:?}" "${JWT_SECRET:?}"
export TAG="${TAG:-$(date +%Y%m%d%H%M)}"

echo "== Imágenes (TAG=$TAG)"
docker build -q -f database/docker/Dockerfile.postgis -t farmacias-db:17-postgis database/docker
docker build -q -f apps/backend/Dockerfile -t "farmacias-api:$TAG" .
docker build -q -f apps/backend/Dockerfile --target build -t farmacias-api-herramientas .
docker build -q -f apps/frontend/Dockerfile -t "farmacias-web:$TAG" .

echo "== Stack"
docker stack deploy -c deploy/stack.yml farmacias

echo "== Esperando la base"
for i in $(seq 1 60); do
  CID="$(docker ps -q -f name=farmacias_farmacias-db | head -1)"
  if [ -n "$CID" ] && docker exec "$CID" pg_isready -U farmacia -d farmacia_monitoreo >/dev/null 2>&1; then break; fi
  sleep 2
done
[ -n "${CID:-}" ] || { echo "La base no arrancó"; exit 1; }

URL_DB="postgres://farmacia:${DB_PASSWORD}@farmacias-db:5432/farmacia_monitoreo"
HERRAMIENTA=(docker run --rm --network farmacias_farmacias-interna -e "DATABASE_URL=$URL_DB" farmacias-api-herramientas)

echo "== Migraciones"
"${HERRAMIENTA[@]}" sh -c "cd apps/backend && pnpm exec drizzle-kit migrate"

if [ -f database/seeds/farmacias-iies-jom.json ]; then
  echo "== Semilla"
  docker run --rm --network farmacias_farmacias-interna -e "DATABASE_URL=$URL_DB" \
    -v "$RAIZ/database/seeds:/app/database/seeds:ro" \
    farmacias-api-herramientas sh -c "cd apps/backend && pnpm semilla"
fi

echo "== Listo: https://$DOMINIO"
