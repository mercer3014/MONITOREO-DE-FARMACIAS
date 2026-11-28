/**
 * Sirve el web worker de MapLibre 6. El empaquetador no puede localizarlo solo,
 * y copiarlo a `public/` lo dejaría desfasado al actualizar la librería.
 * Se genera como archivo estático durante la compilación.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export function GET() {
  const codigo = readFileSync(
    path.join(
      /* turbopackIgnore: true */ process.cwd(),
      "node_modules",
      "maplibre-gl",
      "dist",
      "maplibre-gl-worker.mjs",
    ),
    "utf-8",
  );
  return new Response(codigo, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
