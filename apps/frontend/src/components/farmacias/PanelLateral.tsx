"use client";

import { CaretDoubleLeft, CaretDoubleRight } from "@phosphor-icons/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { EnlaceMarca } from "@/components/sitio/EnlaceMarca";
import { ANCHO_PANEL_MINIMO, type EstadoPanel } from "@/hooks/usePanelLateral";
import { clases } from "@/lib/clases";

type Props = {
  panel: EstadoPanel;
  /** Se llama cuando termina de cambiar el espacio que ocupa el panel. */
  alRedimensionar: () => void;
  children: ReactNode;
  pie: ReactNode;
};

/**
 * Panel lateral de tableta y escritorio: se oculta, se muestra y se ensancha
 * arrastrando su borde derecho o con las flechas sobre el tirador.
 */
export function PanelLateral({ panel, alRedimensionar, children, pie }: Props) {
  const id = useId();
  const { abierto, maximo } = panel;
  const [arrastre, setArrastre] = useState<number | null>(null);
  const origen = useRef<{ x: number; inicial: number; actual: number } | null>(null);
  const botonOcultar = useRef<HTMLButtonElement>(null);
  const botonMostrar = useRef<HTMLButtonElement>(null);
  const moverFoco = useRef(false);
  const ancho = arrastre ?? panel.ancho;

  // Tras ocultar o mostrar, el foco pasa al botón que deshace la acción.
  useEffect(() => {
    if (!moverFoco.current) return;
    moverFoco.current = false;
    (abierto ? botonOcultar : botonMostrar).current?.focus({ preventScroll: true });
  }, [abierto]);

  // Los cambios de ancho (arrastre, teclado, ventana) no tienen transición que avise.
  useEffect(() => {
    const cuadro = requestAnimationFrame(alRedimensionar);
    return () => cancelAnimationFrame(cuadro);
  }, [ancho, alRedimensionar]);

  function alternar() {
    moverFoco.current = true;
    panel.fijarAbierto(!abierto);
  }

  function alBajar(evento: PointerEvent<HTMLDivElement>) {
    if (evento.button !== 0) return;
    evento.preventDefault();
    evento.currentTarget.focus({ preventScroll: true });
    evento.currentTarget.setPointerCapture(evento.pointerId);
    origen.current = { x: evento.clientX, inicial: panel.ancho, actual: panel.ancho };
    setArrastre(panel.ancho);
  }

  function alMover(evento: PointerEvent<HTMLDivElement>) {
    const inicio = origen.current;
    if (!inicio) return;
    inicio.actual = panel.limitar(inicio.inicial + evento.clientX - inicio.x);
    setArrastre(inicio.actual);
  }

  function alFinalizar() {
    const inicio = origen.current;
    if (!inicio) return;
    origen.current = null;
    if (inicio.actual !== inicio.inicial) panel.fijarAncho(inicio.actual);
    setArrastre(null);
  }

  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    const paso = evento.shiftKey ? 48 : 16;
    const destinos: Record<string, number> = {
      ArrowLeft: panel.ancho - paso,
      ArrowRight: panel.ancho + paso,
      Home: ANCHO_PANEL_MINIMO,
      End: maximo,
    };
    if (!(evento.key in destinos)) return;
    evento.preventDefault();
    panel.fijarAncho(destinos[evento.key]);
  }

  return (
    <div
      className={clases(
        "relative z-20 hidden shrink-0 md:block",
        panel.animar &&
          arrastre === null &&
          "transition-[width] duration-[var(--duracion-media)] ease-salida",
      )}
      style={{ width: abierto ? ancho : 0 }}
      onTransitionEnd={(evento) => {
        if (evento.target === evento.currentTarget) alRedimensionar();
      }}
    >
      {/* El contenido conserva su ancho y se desliza hacia fuera al ocultarse. */}
      <div className="absolute inset-0 overflow-hidden">
        <aside
          id={id}
          aria-label="Búsqueda y ficha de farmacias"
          inert={!abierto}
          className="absolute inset-y-0 right-0 flex flex-col border-r border-gris-200 bg-blanco"
          style={{ width: ancho }}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gris-200 py-1.5 pr-2 pl-3">
            <EnlaceMarca tamano={32} />
            <button
              ref={botonOcultar}
              type="button"
              onClick={alternar}
              aria-label="Ocultar el panel"
              title="Ocultar el panel"
              aria-expanded={abierto}
              aria-controls={id}
              className="flex size-11 shrink-0 items-center justify-center rounded-control hover:bg-gris-100"
            >
              <CaretDoubleLeft size={20} aria-hidden="true" />
            </button>
          </div>
          {children}
          {pie}
        </aside>
      </div>

      {abierto ? (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Ancho del panel"
          aria-controls={id}
          aria-valuenow={ancho}
          aria-valuemin={ANCHO_PANEL_MINIMO}
          aria-valuemax={maximo}
          aria-valuetext={`${ancho} píxeles`}
          onPointerDown={alBajar}
          onPointerMove={alMover}
          onLostPointerCapture={alFinalizar}
          onKeyDown={alTeclear}
          className="group absolute inset-y-0 -right-1.5 flex w-3 cursor-col-resize touch-none items-center justify-center"
        >
          <span
            aria-hidden="true"
            className={clases(
              "absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 group-hover:bg-marino-900",
              arrastre !== null && "bg-marino-900",
            )}
          />
          {/* En pantallas táctiles el asidero central mide 44 px de ancho. */}
          <span
            aria-hidden="true"
            className="relative flex h-14 w-3 shrink-0 items-center justify-center pointer-coarse:w-11"
          >
            <span className="h-10 w-1.5 rounded-pleno bg-gris-400 group-hover:bg-marino-900" />
          </span>
        </div>
      ) : (
        <button
          ref={botonMostrar}
          type="button"
          onClick={alternar}
          aria-expanded={abierto}
          aria-controls={id}
          className="absolute top-3 left-3 flex h-11 items-center gap-2 rounded-control bg-blanco px-3 text-sm font-semibold whitespace-nowrap text-marino-900 shadow-flotante hover:bg-gris-100"
        >
          <CaretDoubleRight size={18} aria-hidden="true" />
          Mostrar panel
        </button>
      )}
    </div>
  );
}
