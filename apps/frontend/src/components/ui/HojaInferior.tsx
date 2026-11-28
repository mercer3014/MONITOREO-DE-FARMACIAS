"use client";

import { CaretDown, CaretUp, X } from "@phosphor-icons/react";
import { motion, useDragControls, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { clases } from "@/lib/clases";
import { RESORTE_HOJA } from "@/lib/movimiento";
import { Boton } from "./Boton";

type Props = {
  /** Nombre accesible de la hoja. */
  etiqueta: string;
  alCerrar: () => void;
  children: ReactNode;
  /** Altura inicial; al arrastrar hacia arriba se amplía. */
  alturaInicial?: string;
  alturaAmpliada?: string;
  className?: string;
  /** Fila siempre visible, con los botones de minimizar y cerrar. */
  titulo?: ReactNode;
  /** Con `titulo` y `alCambiarMinimizada`, la hoja se puede reducir a esa fila. */
  minimizada?: boolean;
  alCambiarMinimizada?: (minimizada: boolean) => void;
  /** Franja fija al final de la hoja. Se oculta al minimizar. */
  pie?: ReactNode;
  /** Altura CSS actual, para no tapar controles del mapa. */
  alCambiarAltura?: (altura: string) => void;
};

/** Asa (44 px) más la fila del título. */
const ALTURA_MINIMIZADA = 100;

/**
 * Hoja deslizable para móvil. No es modal: el mapa sigue siendo utilizable.
 * Se monta y desmonta con <AnimatePresence> para animar la salida.
 * Arrastrar el asa hacia arriba la amplía; hacia abajo la reduce, la minimiza
 * (si se puede) o la cierra.
 */
export function HojaInferior({
  etiqueta,
  alCerrar,
  children,
  alturaInicial = "52%",
  alturaAmpliada = "92%",
  className,
  titulo,
  minimizada = false,
  alCambiarMinimizada,
  pie,
  alCambiarAltura,
}: Props) {
  const [ampliada, setAmpliada] = useState(false);
  const controles = useDragControls();
  const sinMovimiento = useReducedMotion();
  const referencia = useRef<HTMLElement>(null);
  // Un arrastre que termina sobre el asa no debe contar además como pulsación.
  const arrastrada = useRef(false);
  const minimizable = Boolean(titulo && alCambiarMinimizada);
  const reducida = minimizable && minimizada;
  const altura = reducida ? ALTURA_MINIMIZADA : ampliada ? alturaAmpliada : alturaInicial;
  const alturaCss =
    typeof altura === "number"
      ? `calc(${altura}px + env(safe-area-inset-bottom))`
      : altura;

  useLayoutEffect(() => {
    alCambiarAltura?.(alturaCss);
  }, [alCambiarAltura, alturaCss]);

  // Lleva el foco a la hoja al abrirla y lo devuelve al cerrarla.
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    const hoja = referencia.current;
    hoja?.focus({ preventScroll: true });
    return () => {
      if (anterior?.isConnected && hoja?.contains(document.activeElement)) {
        anterior.focus({ preventScroll: true });
      }
    };
  }, []);

  function minimizar(valor: boolean) {
    if (valor) setAmpliada(false);
    alCambiarMinimizada?.(valor);
  }

  function alSoltar(_evento: unknown, info: PanInfo) {
    const haciaAbajo = info.offset.y > 80 || info.velocity.y > 500;
    const haciaArriba = info.offset.y < -60 || info.velocity.y < -500;
    if (haciaArriba) {
      if (reducida) minimizar(false);
      else setAmpliada(true);
    } else if (haciaAbajo) {
      if (ampliada) setAmpliada(false);
      else if (minimizable && !reducida) minimizar(true);
      else alCerrar();
    }
  }

  return (
    <motion.section
      ref={referencia}
      role="dialog"
      aria-label={etiqueta}
      tabIndex={-1}
      onKeyDown={(evento) => {
        if (evento.key === "Escape") alCerrar();
      }}
      initial={{ y: sinMovimiento ? 0 : "100%", height: alturaInicial }}
      animate={{ y: 0, height: altura }}
      exit={sinMovimiento ? { opacity: 0 } : { y: "100%" }}
      transition={sinMovimiento ? { duration: 0 } : RESORTE_HOJA}
      drag="y"
      dragControls={controles}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.12, bottom: 0.6 }}
      onDrag={(_evento, info) => {
        if (Math.abs(info.offset.y) > 10) arrastrada.current = true;
      }}
      onDragEnd={alSoltar}
      className={clases(
        "absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-hoja bg-blanco shadow-hoja outline-none",
        reducida && "box-content pb-[env(safe-area-inset-bottom)]",
        className,
      )}
    >
      <button
        type="button"
        onPointerDown={(evento) => {
          arrastrada.current = false;
          controles.start(evento);
        }}
        onClick={(evento) => {
          // `detail` es 0 cuando se activa con el teclado.
          if (arrastrada.current && evento.detail > 0) return;
          if (reducida) minimizar(false);
          else setAmpliada((valor) => !valor);
        }}
        aria-expanded={ampliada}
        aria-label={
          reducida ? "Mostrar el contenido" : ampliada ? "Reducir la hoja" : "Ampliar la hoja"
        }
        className="flex h-11 w-full shrink-0 cursor-grab touch-none items-center justify-center rounded-t-hoja -outline-offset-3 active:cursor-grabbing"
      >
        <span aria-hidden="true" className="h-1.5 w-11 rounded-pleno bg-gris-300" />
      </button>
      {titulo ? (
        <div className="flex shrink-0 items-center gap-1 pr-2 pb-1 pl-4">
          <div className="min-w-0 flex-1">{titulo}</div>
          {minimizable ? (
            <Boton
              variante="fantasma"
              tamano="icono"
              aria-label={reducida ? "Restaurar la hoja" : "Minimizar la hoja"}
              onClick={() => minimizar(!reducida)}
            >
              {reducida ? (
                <CaretUp size={20} aria-hidden="true" />
              ) : (
                <CaretDown size={20} aria-hidden="true" />
              )}
            </Boton>
          ) : null}
          <Boton variante="fantasma" tamano="icono" aria-label="Cerrar" onClick={alCerrar}>
            <X size={20} aria-hidden="true" />
          </Boton>
        </div>
      ) : null}
      <div
        inert={reducida}
        className={clases(
          "min-h-0 flex-1",
          reducida ? "invisible overflow-hidden" : "overflow-y-auto overscroll-contain px-4",
          !reducida && (pie ? "pb-4" : "pb-[max(1rem,env(safe-area-inset-bottom))]"),
        )}
      >
        {children}
      </div>
      {pie && !reducida ? (
        <div className="shrink-0 border-t border-gris-200 px-4 pb-[env(safe-area-inset-bottom)]">
          {pie}
        </div>
      ) : null}
    </motion.section>
  );
}
