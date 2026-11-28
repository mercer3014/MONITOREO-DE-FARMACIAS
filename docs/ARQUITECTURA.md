# Monitoreo de Farmacias — Arquitectura (v0.2)

Estado: **aceptada por el dueño del proyecto el 2026-11-28** (stack y capas), con los ajustes de esta versión.

## 1. Qué resuelve

Mapa web de farmacias de Santa Cruz de la Sierra relevadas por voluntarios del grupo
de WhatsApp «Contrabando de Medicamentos en Bolivia - IIES JOM».

- **Lado público:** sitio para cualquier visitante: mapa con los puntos, ficha de cada farmacia, cifras, acerca de, privacidad y términos.
- **Lado administrativo:** panel con inicio de sesión para marcar puntos pegando un enlace de Google Maps o una coordenada, editarlos y eliminarlos.
- **Después:** colorear puntos por nivel de riesgo (rojo / amarillo / verde) cuando el equipo defina los parámetros; la base ya tiene el catálogo `nivel_riesgo`.

No se guardan teléfonos ni nombres de voluntarios.

## 2. Stack

| Capa | Tecnología |
| --- | --- |
| Lenguaje | TypeScript en todo el monorepo (pnpm workspaces) |
| Frontend | Next.js 16 (App Router) + React 19 + Tailwind 4 + motion + Phosphor Icons → Vercel |
| Mapas | MapLibre GL (gratis, sin llave) con mapas base OpenFreeMap (calles/claro) y Esri (satélite). Google Maps como capa opcional si se configura una llave. Cada punto tiene "Abrir en Google Maps" |
| Backend | NestJS 12 (ESM) → VPS Oracle con Dokploy |
| Validación | Zod en `packages/shared`, mismo esquema en navegador y servidor |
| Base | PostgreSQL 17 + PostGIS 3.5 + pg_trgm + unaccent |
| Acceso a datos | Drizzle ORM (esquema en TypeScript, migraciones SQL en `database/migrations`) |
| Seguridad | argon2id, JWT corto en cookie httpOnly + token de renovación rotativo, bloqueo por intentos, rate limit, helmet, verificación de Origin, auditoría |

Por qué Drizzle y no Prisma: Prisma 6 queda viejo para Nest 12 (ESM) y Prisma 8 aún es versión candidata; Drizzle soporta PostGIS y columnas generadas sin trucos. Ver ADR-002 en la bóveda.

Por qué MapLibre por defecto: la API JavaScript de Google Maps exige cuenta de facturación con tarjeta (aunque tenga cuota gratuita mensual). MapLibre con mapas base libres no cuesta nada. Si más adelante se configura `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, aparece Google como mapa base extra.

## 3. Arquitectura en capas

```
Navegador ── Next.js (Vercel) ── rewrite /api/* ──► API NestJS (Dokploy) ──► PostgreSQL + PostGIS
                                                    controllers → services → repositories → base
```

- **Controller:** recibe HTTP y valida. Sin lógica.
- **Service:** reglas de negocio. Sin SQL.
- **Repository:** único lugar con SQL/Drizzle/PostGIS.
- **Model / DTO:** tipos de dominio y de entrada.
- **Module:** solo cableado de Nest.
- **Security:** guards, decoradores y cookies.
- El frontend llama a la API por el mismo dominio (rewrite de Next), así las cookies de sesión son de primera parte.
- Rutas `/api/v1/publico/*` (solo lectura, solo farmacias confirmadas, sin datos internos) separadas de `/api/v1/admin/*` (sesión y rol).

## 4. Estructura de carpetas

```
farmacia-monitoreo/
├─ apps/
│  ├─ backend/src/
│  │  ├─ main.ts, app.module.ts
│  │  ├─ config/          env.config.ts
│  │  ├─ database/        database.module.ts, database.provider.ts, schema/*.schema.ts
│  │  ├─ models/          farmacia.model.ts, usuario.model.ts, sesion.model.ts, catalogo.model.ts
│  │  ├─ dtos/            farmacia.dto.ts, auth.dto.ts, ubicacion.dto.ts
│  │  ├─ repositories/    farmacia.repository.ts, usuario.repository.ts, sesion.repository.ts,
│  │  │                   catalogo.repository.ts, auditoria.repository.ts
│  │  ├─ services/        farmacia.service.ts, auth.service.ts, token.service.ts,
│  │  │                   ubicacion.service.ts, catalogo.service.ts, auditoria.service.ts
│  │  ├─ controllers/
│  │  │  ├─ publico/      farmacia-publica.controller.ts, catalogo-publico.controller.ts
│  │  │  ├─ admin/        farmacia-admin.controller.ts, ubicacion-admin.controller.ts
│  │  │  ├─ auth.controller.ts
│  │  │  └─ salud.controller.ts
│  │  ├─ modules/         farmacia.module.ts, auth.module.ts, ubicacion.module.ts, ...
│  │  ├─ security/        guards/, decorators/, cookies.ts
│  │  ├─ common/          filters/, pipes/
│  │  └─ scripts/         semilla.ts
│  └─ frontend/src/
│     ├─ app/(publico)/   page.tsx, mapa/, farmacias/[codigo]/, acerca/, privacidad/, terminos/
│     ├─ app/admin/       iniciar-sesion/, page.tsx, farmacias/, farmacias/nueva/, farmacias/[id]/
│     ├─ components/      ui/, mapa/, publico/, admin/
│     ├─ services/        clientes HTTP (services/admin/ para el panel)
│     ├─ hooks/, lib/
│     └─ proxy.ts         protege /admin
├─ packages/shared/src/   coordenadas.ts (lector de enlaces y coordenadas), esquemas.ts
├─ database/
│  ├─ migrations/         SQL generado por drizzle-kit (0000_extensiones, 0001_nucleo, ...)
│  └─ seeds/              farmacias-iies-jom.json (273 farmacias verificadas contra el chat, sin datos personales)
├─ data/raw/              chat y Excel originales (fuera de Git)
├─ docs/                  ARQUITECTURA.md, sistema-de-diseno.md, encargos/
└─ docker-compose.yml     base local (puerto 5433)
```

## 5. Modelo de datos normalizado

Catálogos: `departamento` → `municipio`; `estado_farmacia`; `fuente_ubicacion`; `nivel_riesgo`; `caracteristica`; `rol`.
Seguridad: `usuario` (rol), `sesion` (hash del token de renovación), `auditoria`.
Núcleo:
- `farmacia`: código `F-001`, nombre, dirección, latitud/longitud, `ubicacion` geography generada (índice GIST), FK a municipio, estado, fuente, nivel de riesgo, importación y usuario; borrado lógico.
- `farmacia_caracteristica` (farmacia × característica → sí/no/sin dato): agregar un parámetro nuevo de campo es insertar una fila en `caracteristica`, sin tocar tablas.
- `observacion`, `foto`, `importacion`.

## 6. Lector de ubicaciones

`packages/shared/src/coordenadas.ts` reconoce: coordenadas decimales, grados-minutos-segundos, `geo:`, enlaces de Google Maps con `?q=`, `@lat,lng` y pin `!3d…!4d…`. Los enlaces cortos `maps.app.goo.gl` los resuelve el backend siguiendo redirecciones solo hacia dominios de Google (protección SSRF). Probado con 9 casos reales del chat.

## 7. Despliegue

| Pieza | Dónde | Local |
| --- | --- | --- |
| Frontend | Vercel (subdominio por definir) | `localhost:5180` |
| Backend | Dokploy, `apps/backend/Dockerfile` | `localhost:3010` |
| Base | Dokploy, PostGIS, sin puerto público | `localhost:5433` (Docker) |

Pendiente: verificar imagen PostGIS ARM64 en el VPS, subdominios, respaldos diarios.
