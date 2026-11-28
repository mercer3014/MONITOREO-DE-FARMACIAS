"use client";

import { WarningCircle } from "@phosphor-icons/react";
import { useEffect } from "react";
import { Cabecera } from "@/components/sitio/Cabecera";
import { Boton, EnlaceBoton } from "@/components/ui/Boton";
import { EstadoVacio } from "@/components/ui/EstadoVacio";

export default function ErrorPublico({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Cabecera />
      <main id="contenido" className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
        <EstadoVacio
          nivelTitulo="h1"
          icono={<WarningCircle size={48} />}
          titulo="Esta página no se pudo cargar"
          accion={
            <>
              <Boton onClick={() => retry()}>Volver a intentarlo</Boton>
              <EnlaceBoton href="/" variante="secundario">
                Ir al mapa
              </EnlaceBoton>
            </>
          }
        >
          Puede que el servidor de datos no esté respondiendo. Si el problema sigue, inténtalo de
          nuevo en unos minutos.
        </EstadoVacio>
      </main>
    </>
  );
}
