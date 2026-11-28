#!/usr/bin/env bash
# Crea (o deja como está, si ya existe) el administrador del panel en producción.
# Se ejecuta EN el servidor, desde la raíz del código:  bash deploy/crear-admin.sh
# La contraseña se escribe a mano y no queda guardada en ningún archivo ni en el historial.
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
cd "$RAIZ"
set -a; . deploy/.env; set +a

read -rp "Correo del administrador: " CORREO
read -rp "Nombre visible: " NOMBRE
read -rsp "Contraseña (mínimo 12 caracteres): " CLAVE; echo
read -rsp "Repite la contraseña: " CLAVE2; echo
[ "$CLAVE" = "$CLAVE2" ] || { echo "Las contraseñas no coinciden."; exit 1; }
[ "${#CLAVE}" -ge 12 ] || { echo "Usa al menos 12 caracteres."; exit 1; }

docker run --rm --network farmacias_farmacias-interna \
  -e "DATABASE_URL=postgres://farmacia:${DB_PASSWORD}@farmacias-db:5432/farmacia_monitoreo" \
  -e "SEMILLA_ADMIN_CORREO=$CORREO" -e "SEMILLA_ADMIN_NOMBRE=$NOMBRE" -e "SEMILLA_ADMIN_CONTRASENA=$CLAVE" \
  -v "$RAIZ/database/seeds:/app/database/seeds:ro" \
  farmacias-api-herramientas sh -c "cd apps/backend && pnpm semilla"
unset CLAVE CLAVE2
