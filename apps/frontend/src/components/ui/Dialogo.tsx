"use client";

import { X } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { clases } from "@/lib/clases";
import { CURVA_SALIDA, DURACION } from "@/lib/movimiento";
import { Boton } from "./Boton";

type Props = {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  children: ReactNode;
  /** Barra fija inferior, normalmente con las acciones. */
  pie?: ReactNode;
  className?: string;
};

/**
 * Ventana modal sobre `<dialog>` nativo: el navegador gestiona el foco, la tecla
 * Escape y el bloqueo del resto de la página.
 */
export function Dialogo({ abierto, alCerrar, titulo, children, pie, className }: Props) {
  const referencia = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const sinMovimiento = useReducedMotion();

  useEffect(() => {
    const dialogo = referencia.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  // Next.js conserva las páginas ocultas: hay que cerrar el modal al salir.
  useEffect(() => {
    const dialogo = referencia.current;
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={referencia}
      aria-labelledby={idTitulo}
      onClose={alCerrar}
      onClick={(evento) => {
        // Clic en el fondo oscurecido.
        if (evento.target === evento.currentTarget) alCerrar();
      }}
      className={clases(
        "dialogo m-auto w-[min(32rem,calc(100vw-1.5rem))] max-h-[min(40rem,90dvh)] overflow-hidden rounded-hoja border-0 bg-blanco p-0 shadow-flotante",
        className,
      )}
    >
      {abierto ? (
        <motion.div
          initial={sinMovimiento ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURACION.media, ease: CURVA_SALIDA }}
          className="flex max-h-[min(40rem,90dvh)] flex-col"
        >
          <div className="flex items-center justify-between gap-3 border-b border-gris-200 py-2 pr-2 pl-5">
            <h2 id={idTitulo} className="text-titulo-3 font-bold">
              {titulo}
            </h2>
            <Boton variante="fantasma" tamano="icono" onClick={alCerrar} aria-label="Cerrar">
              <X size={20} aria-hidden="true" />
            </Boton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            {children}
          </div>
          {pie ? (
            <div className="border-t border-gris-200 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {pie}
            </div>
          ) : null}
        </motion.div>
      ) : null}
    </dialog>
  );
}
