"use client";

import type { ColeccionFarmacias, FarmaciaPublica, FeatureFarmacia } from "@farmacia/shared";
import { ArrowLeft, FadersHorizontal, Info, ListBullets, X } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ControlesMapa } from "@/components/mapa/ControlesMapa";
import { BASE_INICIAL, esBaseValida } from "@/components/mapa/bases";
import { LeyendaRiesgo } from "@/components/mapa/LeyendaRiesgo";
import { COLOR_NEUTRO, type ControlMapa, type PuntoMapa } from "@/components/mapa/tipos";
import { VistaMapa } from "@/components/mapa/VistaMapa";
import { EnlaceMarca } from "@/components/sitio/EnlaceMarca";
import { EnlacesLegales } from "@/components/sitio/EnlacesLegales";
import { Boton, clasesBoton } from "@/components/ui/Boton";
import { Dialogo } from "@/components/ui/Dialogo";
import { HojaInferior } from "@/components/ui/HojaInferior";
import { Pestanas } from "@/components/ui/Pestanas";
import { useConsultaMedia } from "@/hooks/useConsultaMedia";
import { useMiUbicacion } from "@/hooks/useMiUbicacion";
import { usePanelLateral } from "@/hooks/usePanelLateral";
import { usePreferencia } from "@/hooks/usePreferencia";
import { caracteristicasDisponibles, filtrar, type Filtros } from "@/lib/filtros";
import { colorSeguro, entero } from "@/lib/formato";
import { CURVA_SALIDA, DURACION } from "@/lib/movimiento";
import type { Catalogos } from "@/lib/tipos";
import { Buscador } from "./Buscador";
import { FichaFarmacia } from "./FichaFarmacia";
import { ListaResultados } from "./ListaResultados";
import { PanelFiltros } from "./PanelFiltros";
import { PanelLateral } from "./PanelLateral";

type Props = {
  coleccion: ColeccionFarmacias;
  catalogos: Catalogos;
};

type PestanaPanel = "resultados" | "filtros";

/** Cuántos resultados se muestran bajo el buscador en el móvil. */
const MAXIMO_SUGERENCIAS = 6;

function aPunto(f: FeatureFarmacia): PuntoMapa {
  const [longitud, latitud] = f.geometry.coordinates;
  return {
    codigo: f.properties.codigo,
    nombre: f.properties.nombre,
    latitud,
    longitud,
    color: colorSeguro(f.properties.nivelRiesgo?.color) ?? COLOR_NEUTRO,
  };
}

function aFarmacia(f: FeatureFarmacia): FarmaciaPublica {
  const [longitud, latitud] = f.geometry.coordinates;
  return { ...f.properties, latitud, longitud };
}

export function ExploradorMapa({ coleccion, catalogos }: Props) {
  const farmacias = coleccion.features;
  const total = farmacias.length;

  const esMovil = useConsultaMedia("(max-width: 767.98px)");
  const sinMovimiento = useReducedMotion();
  const mapa = useRef<ControlMapa>(null);
  const lista = useRef<HTMLUListElement>(null);

  const [texto, setTexto] = useState("");
  const [filtros, setFiltros] = useState<Filtros>({});
  const [pestana, setPestana] = useState<PestanaPanel>("resultados");
  const [capaMovil, setCapaMovil] = useState<"lista" | "filtros" | "leyenda" | null>(null);
  const [sugerencias, setSugerencias] = useState(false);
  const [altoMapa, setAltoMapa] = useState(0);
  // El panel no se anima en la primera carga, solo al cambiar entre lista y ficha.
  const [huboCambio, setHuboCambio] = useState(false);
  const [hojaMinimizada, setHojaMinimizada] = useState(false);
  const [alturaHoja, setAlturaHoja] = useState("52%");
  const alCambiarAlturaHoja = useCallback((altura: string) => {
    setAlturaHoja(altura);
  }, []);
  const volverA = useRef<string | null>(null);

  const [baseGuardada, guardarBase] = usePreferencia("farmacias.mapa-base");
  const base = esBaseValida(baseGuardada) ? baseGuardada : BASE_INICIAL;

  // La farmacia elegida vive en la URL (?f=F-001): se puede enlazar y compartir.
  const codigo = useSearchParams().get("f");
  const elegida = useMemo(
    () => farmacias.find((f) => f.properties.codigo === codigo) ?? null,
    [farmacias, codigo],
  );

  // Un enlace a una farmacia muestra el panel aunque se hubiera dejado oculto.
  const [llegoConEnlace] = useState(() => codigo !== null);
  const panel = usePanelLateral(llegoConEnlace);
  const { abierto: panelAbierto, fijarAbierto: fijarPanelAbierto } = panel;
  const redimensionarMapa = useCallback(() => mapa.current?.redimensionar(), []);

  const seleccionar = useCallback(
    (nuevo: string | null) => {
      const url = new URL(window.location.href);
      if (nuevo) url.searchParams.set("f", nuevo);
      else url.searchParams.delete("f");
      window.history.replaceState(null, "", url);
      setHuboCambio(true);
      setHojaMinimizada(false);
      if (nuevo) {
        setCapaMovil(null);
        setSugerencias(false);
        // La ficha vive en el panel: si estaba oculto, se muestra.
        if (!panelAbierto && !esMovil) fijarPanelAbierto(true);
      }
    },
    [panelAbierto, fijarPanelAbierto, esMovil],
  );

  // Foco de teclado: al abrir la ficha va a «Volver»; al volver, a la fila de origen.
  const enfocarAlMontar = useCallback((nodo: HTMLButtonElement | null) => {
    nodo?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (codigo || !volverA.current) return;
    const filas = lista.current?.querySelectorAll<HTMLButtonElement>("button[data-codigo]");
    Array.from(filas ?? [])
      .find((fila) => fila.dataset.codigo === volverA.current)
      ?.focus();
    volverA.current = null;
  }, [codigo]);

  function volverALaLista() {
    volverA.current = codigo;
    seleccionar(null);
  }

  const textoDiferido = useDeferredValue(texto);
  const visibles = useMemo(
    () => filtrar(farmacias, textoDiferido, filtros),
    [farmacias, textoDiferido, filtros],
  );
  const puntos = useMemo(() => visibles.map(aPunto), [visibles]);
  const seleccionado = useMemo(() => (elegida ? aPunto(elegida) : null), [elegida]);
  const caracteristicas = useMemo(
    () => caracteristicasDisponibles(farmacias, catalogos.caracteristicas),
    [farmacias, catalogos.caracteristicas],
  );
  const riesgoEnUso = farmacias.some((f) => f.properties.nivelRiesgo);
  const filtrosActivos = Object.values(filtros).filter((v) => v !== "todas").length;

  const ubicacion = useMiUbicacion(
    useCallback((posicion) => mapa.current?.centrar(posicion, 15), []),
  );

  const medirMapa = useCallback((nodo: HTMLDivElement | null) => {
    if (!nodo) return;
    const observador = new ResizeObserver(([entrada]) => setAltoMapa(entrada.contentRect.height));
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  function limpiar() {
    setTexto("");
    setFiltros({});
  }

  function elegirPrimera() {
    if (!texto.trim()) return;
    const primera = filtrar(farmacias, texto, filtros)[0];
    if (primera) seleccionar(primera.properties.codigo);
  }

  const conteo =
    visibles.length === total
      ? `${entero(total)} farmacias`
      : `${entero(visibles.length)} de ${entero(total)} farmacias`;

  const panelFiltros = (
    <PanelFiltros
      farmacias={farmacias}
      caracteristicas={caracteristicas}
      texto={textoDiferido}
      filtros={filtros}
      alCambiar={setFiltros}
    />
  );

  const leyenda = <LeyendaRiesgo niveles={catalogos.nivelesRiesgo} enUso={riesgoEnUso} />;

  const entradaPanel = {
    initial: huboCambio ? { opacity: 0, x: -16 } : (false as const),
    animate: { opacity: 1, x: 0 },
    transition: { duration: sinMovimiento ? 0 : DURACION.media, ease: CURVA_SALIDA },
  };

  return (
    <div className="relative flex h-dvh min-h-80 w-full flex-col overflow-hidden md:flex-row">
      <h1 className="sr-only">Mapa de farmacias de Santa Cruz de la Sierra</h1>
      <p role="status" className="sr-only">
        {conteo} en el mapa
      </p>

      {/* Cabecera mínima del móvil: en pantallas anchas va dentro del panel. */}
      <header className="flex h-12 shrink-0 items-center border-b border-gris-200 bg-blanco px-3 md:hidden">
        <EnlaceMarca tamano={30} />
      </header>

      {/* Panel lateral (tableta y escritorio) */}
      <PanelLateral
        panel={panel}
        alRedimensionar={redimensionarMapa}
        pie={
          <div className="shrink-0 border-t border-gris-200 px-4">
            <EnlacesLegales />
          </div>
        }
      >
        {elegida ? (
          <motion.div
            key={elegida.properties.codigo}
            {...entradaPanel}
            className="flex min-h-0 flex-1 flex-col"
            onKeyDown={(evento) => {
              if (evento.key === "Escape") volverALaLista();
            }}
          >
            <div className="shrink-0 border-b border-gris-200 p-2">
              <Boton ref={enfocarAlMontar} variante="fantasma" onClick={volverALaLista}>
                <ArrowLeft size={18} aria-hidden="true" />
                Volver a los resultados
              </Boton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              <FichaFarmacia farmacia={aFarmacia(elegida)} enlazarFicha />
            </div>
          </motion.div>
        ) : (
          <motion.div key="resultados" {...entradaPanel} className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 flex-col gap-2 p-4 pb-2">
              <Buscador
                valor={texto}
                alCambiar={(valor) => {
                  setTexto(valor);
                  setPestana("resultados");
                }}
                alConfirmar={elegirPrimera}
                alBajar={() => lista.current?.querySelector("button")?.focus()}
              />
              <p className="text-sm font-semibold tabular-nums">{conteo}</p>
            </div>
            <Pestanas<PestanaPanel>
              nombre="Secciones del panel"
              className="flex-1"
              activa={pestana}
              alCambiar={setPestana}
              pestanas={[
                {
                  valor: "resultados",
                  etiqueta: "Resultados",
                  contenido: (
                    <ListaResultados
                      ref={lista}
                      farmacias={visibles}
                      seleccionada={codigo}
                      alElegir={seleccionar}
                      alLimpiar={limpiar}
                    />
                  ),
                },
                {
                  valor: "filtros",
                  etiqueta: filtrosActivos ? `Filtros (${filtrosActivos})` : "Filtros",
                  contenido: <div className="p-4">{panelFiltros}</div>,
                },
              ]}
            />
          </motion.div>
        )}
      </PanelLateral>

      {/* Mapa y controles flotantes */}
      <div
        ref={medirMapa}
        className="relative isolate min-h-0 min-w-0 flex-1"
        style={
          {
            "--margen-atribucion":
              esMovil && (elegida || capaMovil === "lista")
                ? `calc(${alturaHoja} + 0.75rem)`
                : "5.25rem",
          } as CSSProperties
        }
      >
        {/* Tocar el mapa cierra las sugerencias del buscador. */}
        <div className="absolute inset-0" onPointerDown={() => setSugerencias(false)}>
          <VistaMapa
            base={base}
            control={mapa}
            puntos={puntos}
            seleccionado={seleccionado}
            alSeleccionar={seleccionar}
            miUbicacion={ubicacion.posicion}
            margenInferior={esMovil && elegida ? Math.round(altoMapa * 0.52) : 0}
            atribucionMovil={esMovil}
          />
        </div>

        {/* Buscador del móvil */}
        <div
          className="absolute inset-x-2 top-2 z-20 md:hidden"
          onKeyDown={(evento) => {
            if (evento.key === "Escape") setSugerencias(false);
          }}
        >
          <div className="flex gap-2">
            <Buscador
              className="min-w-0 flex-1 rounded-control shadow-flotante"
              valor={texto}
              alCambiar={(valor) => {
                setTexto(valor);
                setSugerencias(true);
              }}
              alEnfocar={() => setSugerencias(true)}
              alConfirmar={elegirPrimera}
            />
            <button
              type="button"
              onClick={() => {
                setSugerencias(false);
                setCapaMovil("filtros");
              }}
              aria-label={
                filtrosActivos ? `Filtros, ${filtrosActivos} activos` : "Abrir los filtros"
              }
              className={clasesBoton("secundario", "icono", "relative shadow-flotante")}
            >
              <FadersHorizontal size={22} aria-hidden="true" />
              {filtrosActivos ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-pleno bg-rojo-600 text-xs font-bold text-blanco"
                >
                  {filtrosActivos}
                </span>
              ) : null}
            </button>
          </div>
          {sugerencias && texto ? (
            <div className="mt-2 max-h-[45dvh] overflow-y-auto overscroll-contain rounded-superficie border border-gris-200 bg-blanco shadow-flotante">
              <ListaResultados
                farmacias={visibles.slice(0, MAXIMO_SUGERENCIAS)}
                seleccionada={codigo}
                alElegir={(elegido) => {
                  (document.activeElement as HTMLElement | null)?.blur();
                  seleccionar(elegido);
                }}
                alLimpiar={limpiar}
              />
              {visibles.length > MAXIMO_SUGERENCIAS ? (
                <Boton
                  variante="fantasma"
                  className="w-full"
                  onClick={() => {
                    setSugerencias(false);
                    setHojaMinimizada(false);
                    setCapaMovil("lista");
                  }}
                >
                  Ver los {entero(visibles.length)} resultados
                </Boton>
              ) : null}
            </div>
          ) : null}
        </div>

        <ControlesMapa
          className="absolute top-27 right-2 z-10 md:top-3 md:right-3"
          base={base}
          alCambiarBase={guardarBase}
          alAcercar={() => mapa.current?.acercar()}
          alAlejar={() => mapa.current?.alejar()}
          alUbicar={ubicacion.solicitar}
          buscandoUbicacion={ubicacion.buscando}
        />

        {ubicacion.error ? (
          <div
            role="alert"
            className="absolute inset-x-2 bottom-20 z-40 mx-auto flex max-w-md items-start gap-2 rounded-superficie bg-marino-900 py-2 pr-2 pl-4 text-sm text-blanco shadow-flotante sobre-marino md:bottom-10"
          >
            <p className="min-w-0 flex-1 py-2">{ubicacion.error}</p>
            <button
              type="button"
              onClick={ubicacion.descartarError}
              aria-label="Cerrar el aviso"
              className="flex size-11 shrink-0 items-center justify-center rounded-control hover:bg-marino-700"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {/* Leyenda fija en escritorio */}
        <div className="absolute bottom-8 left-3 z-10 hidden w-60 rounded-superficie border border-gris-200 bg-blanco p-3 shadow-flotante lg:block">
          {leyenda}
        </div>

        {/* Acciones inferiores en móvil y tableta */}
        {!esMovil || (!elegida && capaMovil !== "lista") ? (
          <div className="pointer-events-none absolute inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 flex justify-center gap-2 md:justify-start lg:hidden">
            <Boton
              variante="secundario"
              className="pointer-events-auto shadow-flotante md:hidden"
              onClick={() => {
                setSugerencias(false);
                setHojaMinimizada(false);
                setCapaMovil("lista");
              }}
            >
              <ListBullets size={18} aria-hidden="true" />
              Lista ({entero(visibles.length)})
            </Boton>
            <Boton
              variante="secundario"
              className="pointer-events-auto shadow-flotante"
              onClick={() => setCapaMovil("leyenda")}
            >
              <Info size={18} aria-hidden="true" />
              Leyenda
            </Boton>
          </div>
        ) : null}

        {/* Hojas inferiores del móvil */}
        <div className="md:hidden">
          <AnimatePresence>
            {esMovil && elegida ? (
              <HojaInferior
                key="ficha"
                etiqueta={`Ficha de la farmacia ${elegida.properties.codigo}`}
                alCerrar={() => seleccionar(null)}
                titulo={
                  <p className="font-titular text-titulo-3 font-bold">
                    Farmacia {elegida.properties.codigo}
                  </p>
                }
                minimizada={hojaMinimizada}
                alCambiarMinimizada={setHojaMinimizada}
                pie={<EnlacesLegales />}
                alCambiarAltura={alCambiarAlturaHoja}
              >
                <div key={elegida.properties.codigo} className="pt-1">
                  <FichaFarmacia farmacia={aFarmacia(elegida)} enlazarFicha />
                </div>
              </HojaInferior>
            ) : null}
            {esMovil && !elegida && capaMovil === "lista" ? (
              <HojaInferior
                key="lista"
                etiqueta="Lista de farmacias"
                alturaInicial="70%"
                alCerrar={() => setCapaMovil(null)}
                titulo={<h2 className="text-titulo-3 font-bold tabular-nums">{conteo}</h2>}
                minimizada={hojaMinimizada}
                alCambiarMinimizada={setHojaMinimizada}
                pie={<EnlacesLegales />}
                alCambiarAltura={alCambiarAlturaHoja}
              >
                <div className="-mx-4">
                  <ListaResultados
                    farmacias={visibles}
                    seleccionada={codigo}
                    alElegir={seleccionar}
                    alLimpiar={limpiar}
                  />
                </div>
              </HojaInferior>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <Dialogo
        abierto={capaMovil === "filtros"}
        alCerrar={() => setCapaMovil(null)}
        titulo="Filtros"
        pie={
          <Boton className="w-full" onClick={() => setCapaMovil(null)}>
            Ver {entero(visibles.length)} en el mapa
          </Boton>
        }
      >
        {panelFiltros}
      </Dialogo>

      <Dialogo
        abierto={capaMovil === "leyenda"}
        alCerrar={() => setCapaMovil(null)}
        titulo="Leyenda"
      >
        {leyenda}
      </Dialogo>
    </div>
  );
}
