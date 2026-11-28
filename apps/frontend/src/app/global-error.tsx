"use client";

import "./globals.css";

/** Último recurso: reemplaza al layout raíz si este falla. */
export default function ErrorGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-BO">
      <body>
        <title>Error | Monitoreo de Farmacias</title>
        <main className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-20">
          <h1 className="text-titulo-2 font-extrabold">El sitio no se pudo cargar</h1>
          <p>Ocurrió un error inesperado. Vuelve a intentarlo en unos minutos.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="min-h-11 rounded-control bg-rojo-600 px-4 text-sm font-semibold text-blanco"
          >
            Volver a intentarlo
          </button>
        </main>
      </body>
    </html>
  );
}
