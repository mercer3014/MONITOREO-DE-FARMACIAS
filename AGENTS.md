# Instrucciones para agentes — Monitoreo de Farmacias

- Responde en español.
- Arquitectura vigente: `docs/ARQUITECTURA.md` (el repositorio es la fuente de verdad). Sistema de diseño: `docs/sistema-de-diseno.md`.
- Si existe `CLAUDE.local.md` / `AGENTS.local.md` en tu copia local, léelo: tiene el contexto privado del equipo (no está en Git).
- Backend en capas: `x.controller.ts` → `x.service.ts` → `x.repository.ts`; solo el repository toca la base.
- Diseño: sin Inter/Geist/Space Grotesk, sin degradados agresivos, sin emojis, sin pasteles ni cremas, responsive de 360 a 1920 px.
- `data/` y `database/seeds/*.json` son datos del relevamiento: nunca se suben al repositorio ni se envían a servicios externos.
- No escribir claves en código ni en documentación.
