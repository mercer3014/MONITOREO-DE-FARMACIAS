# Monitoreo de Farmacias — Santa Cruz de la Sierra

Mapa web de farmacias relevadas en terreno por estudiantes voluntarios, dentro de una investigación sobre el contrabando de medicamentos en Bolivia. Tiene un sitio público (mapa, fichas) y un panel administrativo para marcar puntos pegando un enlace de Google Maps o una coordenada.

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | Next.js 16, React 19, Tailwind 4, MapLibre GL (mapas base libres) |
| Backend | NestJS 12 (ESM), arquitectura en capas: controllers → services → repositories |
| Base de datos | PostgreSQL 17 + PostGIS, Drizzle ORM, migraciones SQL |
| Contrato compartido | `packages/shared` (Zod): esquemas y lector de enlaces/coordenadas |

Detalle en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y [docs/sistema-de-diseno.md](docs/sistema-de-diseno.md).

## Desarrollo local

Requisitos: Node 22+, pnpm 10, Docker.

```bash
pnpm install
docker compose up -d db                 # PostGIS en localhost:5433
cp apps/backend/.env.example apps/backend/.env   # completar valores locales
pnpm --filter @farmacia/shared build
pnpm --filter backend db:migrar
pnpm --filter backend semilla           # requiere database/seeds/farmacias-iies-jom.json (no está en Git)
pnpm dev:backend                        # http://localhost:3010/api/v1
pnpm dev:frontend                       # http://localhost:5180
```

Pruebas: `pnpm -r test`. Tipos: `pnpm -r typecheck`.

## Despliegue

Docker Swarm + Traefik en un servidor propio: ver `deploy/` (`stack.yml`, `desplegar.sh`, `crear-admin.sh`, `.env.example`). Las imágenes se construyen en el servidor (funciona en ARM64).

## Datos

Los datos del relevamiento (exportaciones de chat, planillas y la semilla) no forman parte de este repositorio.
