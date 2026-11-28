"use client";

import { Check, ShareNetwork } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Boton } from "@/components/ui/Boton";

/** Comparte con el menú del sistema; si no existe, copia el enlace. */
export function BotonCompartir({ codigo, titulo }: { codigo: string; titulo: string }) {
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => setAviso(""), 4000);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  async function compartir() {
    const url = `${window.location.origin}/farmacias/${encodeURIComponent(codigo)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: titulo, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setAviso("Enlace copiado");
    } catch (error) {
      // Cerrar el menú de compartir no es un fallo.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setAviso(`Copia este enlace: ${url}`);
    }
  }

  const copiado = aviso === "Enlace copiado";

  return (
    <>
      <Boton variante="secundario" onClick={compartir}>
        {copiado ? (
          <Check size={18} weight="bold" aria-hidden="true" />
        ) : (
          <ShareNetwork size={18} aria-hidden="true" />
        )}
        {copiado ? "Enlace copiado" : "Compartir"}
      </Boton>
      <p role="status" className={copiado || !aviso ? "sr-only" : "w-full text-xs break-all"}>
        {aviso}
      </p>
    </>
  );
}
