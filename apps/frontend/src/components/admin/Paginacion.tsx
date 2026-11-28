"use client";

import { Boton } from "@/components/ui/Boton";

type Props = {
  pagina: number;
  paginas: number;
  cargando?: boolean;
  alCambiar: (pagina: number) => void;
};

export function Paginacion({ pagina, paginas, cargando, alCambiar }: Props) {
  if (paginas <= 1) return null;
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="Paginación">
      <Boton
        type="button"
        variante="secundario"
        disabled={pagina <= 1 || cargando}
        onClick={() => alCambiar(pagina - 1)}
      >
        Anterior
      </Boton>
      <span className="text-sm tabular-nums text-gris-700">
        Página {pagina} de {paginas}
      </span>
      <Boton
        type="button"
        variante="secundario"
        disabled={pagina >= paginas || cargando}
        onClick={() => alCambiar(pagina + 1)}
      >
        Siguiente
      </Boton>
    </nav>
  );
}
