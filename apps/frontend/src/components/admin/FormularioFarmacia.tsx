"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  ESTADOS_FARMACIA,
  esquemaActualizarFarmacia,
  esquemaCrearFarmacia,
  type ActualizarFarmacia,
  type CrearFarmacia,
  type EstadoFarmacia,
  type CampoAdicional,
  type FarmaciaAdmin,
  type FuenteUbicacion,
} from "@farmacia/shared";
import { MapPin } from "@phosphor-icons/react";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoArea } from "@/components/ui/CampoArea";
import { GrupoOpciones } from "@/components/ui/GrupoOpciones";
import { clases } from "@/lib/clases";
import { AvisoCercanas } from "@/components/admin/AvisoCercanas";
import { SeccionCamposAdicionales } from "@/components/admin/SeccionCamposAdicionales";
import { SelectorCaracteristica } from "@/components/admin/SelectorCaracteristica";
import { cambiosDeCampos, valoresInicialesCampos } from "@/lib/campos-farmacia";
import { ETIQUETAS_ESTADO } from "@/lib/estados-farmacia";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { textoCoordenadas } from "@/lib/formato";
import {
  etiquetaOrigen,
  interpretarEntrada,
  origenAFuente,
} from "@/lib/ubicacion-admin";
import type { CaracteristicaCatalogo } from "@/lib/tipos";
import {
  actualizarFarmacia,
  crearFarmacia,
  type FarmaciaCercana,
} from "@/services/admin/farmacia.service";
import { listarCampos } from "@/services/admin/campos.service";
import { resolverUbicacion } from "@/services/admin/ubicacion.service";
import { PegadoMultiple } from "@/components/admin/PegadoMultiple";

const MiniMapaAdmin = dynamic(
  () => import("@/components/admin/MiniMapaAdmin").then((m) => m.MiniMapaAdmin),
  { ssr: false, loading: () => <div className="h-55 animate-pulse rounded-superficie bg-gris-100" /> },
);

type Props = {
  catalogo: CaracteristicaCatalogo[];
  farmacia?: FarmaciaAdmin;
  alGuardado?: (farmacia: FarmaciaAdmin) => void;
};

type UbicacionActiva = {
  latitud: number;
  longitud: number;
  fuente: FuenteUbicacion;
  origenEtiqueta: string;
  enlaceOriginal: string | null;
  fueraDeBolivia: boolean;
  cercanas: FarmaciaCercana[];
};

function texto(valor: string | null | undefined): string | null {
  const limpio = valor?.trim() ?? "";
  return limpio === "" ? null : limpio;
}

function mismaCoord(a: number, b: number): boolean {
  return Math.round(a * 1e7) === Math.round(b * 1e7);
}

function valoresIniciales(
  farmacia: FarmaciaAdmin | undefined,
  catalogo: CaracteristicaCatalogo[],
): {
  nombre: string;
  direccion: string;
  observacion: string;
  estado: EstadoFarmacia;
  caracteristicas: Record<string, boolean | null>;
  ubicacion: UbicacionActiva | null;
} {
  const caracteristicas: Record<string, boolean | null> = {};
  for (const c of catalogo) {
    const hallada = farmacia?.caracteristicas.find((x) => x.codigo === c.codigo);
    caracteristicas[c.codigo] = hallada?.valor ?? null;
  }
  return {
    nombre: farmacia?.nombre ?? "",
    direccion: farmacia?.direccion ?? "",
    observacion: "",
    estado: farmacia?.estado ?? "confirmada",
    caracteristicas,
    ubicacion: farmacia
      ? {
          latitud: farmacia.latitud,
          longitud: farmacia.longitud,
          fuente: farmacia.fuente,
          origenEtiqueta: "Ubicación guardada",
          enlaceOriginal: farmacia.enlaceOriginal,
          fueraDeBolivia: false,
          cercanas: [],
        }
      : null,
  };
}

export function FormularioFarmacia({ catalogo, farmacia, alGuardado }: Props) {
  const idPegado = useId();
  const edicion = Boolean(farmacia);
  const [valores, setValores] = useState(() => valoresIniciales(farmacia, catalogo));
  const [guardada, setGuardada] = useState(farmacia);
  const [textoUbicacion, setTextoUbicacion] = useState(farmacia?.enlaceOriginal ?? "");
  const [errorUbicacion, setErrorUbicacion] = useState<string>();
  const [resolviendo, setResolviendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string>();
  const [exito, setExito] = useState<string>();
  const [modo, setModo] = useState<"individual" | "multiple">("individual");
  const originalesCampos = useRef(valoresInicialesCampos(farmacia?.campos));
  const [definicionesCampo, setDefinicionesCampo] = useState<CampoAdicional[]>([]);
  const [valoresCampo, setValoresCampo] = useState(() => valoresInicialesCampos(farmacia?.campos));
  const [avisoCampos, setAvisoCampos] = useState<string>();

  useEffect(() => {
    let activo = true;
    listarCampos()
      .then((lista) => {
        if (!activo || !Array.isArray(lista)) return;
        setDefinicionesCampo(
          lista
            .filter((campo) => campo.activo)
            .sort((a, b) => a.orden - b.orden || a.etiqueta.localeCompare(b.etiqueta, "es")),
        );
      })
      .catch(() => {
        if (activo) setAvisoCampos("No se pudieron cargar los campos adicionales.");
      });
    return () => {
      activo = false;
    };
  }, []);

  const aplicarUbicacion = useCallback(
    (
      latitud: number,
      longitud: number,
      fuente: FuenteUbicacion,
      origenEtiqueta: string,
      enlaceOriginal: string | null,
      fueraDeBolivia: boolean,
      cercanas: FarmaciaCercana[],
    ) => {
      setValores((prev) => ({
        ...prev,
        ubicacion: {
          latitud,
          longitud,
          fuente,
          origenEtiqueta,
          enlaceOriginal,
          fueraDeBolivia,
          cercanas,
        },
      }));
    },
    [],
  );

  const procesarTexto = useCallback(
    async (texto: string) => {
      const entrada = texto.trim();
      if (!entrada) return;
      setErrorUbicacion(undefined);
      const local = interpretarEntrada(entrada);
      if (local.ok) {
        aplicarUbicacion(
          local.latitud,
          local.longitud,
          origenAFuente(local.origen),
          etiquetaOrigen(local.origen),
          entrada.startsWith("http") ? entrada : null,
          local.fueraDeBolivia,
          [],
        );
        return;
      }
      if (local.motivo === "requiere_resolucion") {
        setResolviendo(true);
        try {
          const remota = await resolverUbicacion(entrada);
          aplicarUbicacion(
            remota.latitud,
            remota.longitud,
            origenAFuente(remota.origen, true),
            etiquetaOrigen(remota.origen),
            remota.urlResuelta ?? entrada,
            remota.fueraDeBolivia,
            remota.cercanas,
          );
        } catch (error) {
          const mensaje =
            error instanceof ErrorClienteApi
              ? error.error.mensaje
              : "No se pudo resolver el enlace.";
          setErrorUbicacion(mensaje);
        } finally {
          setResolviendo(false);
        }
        return;
      }
      setErrorUbicacion(local.mensaje);
    },
    [aplicarUbicacion],
  );

  useEffect(() => {
    if (!textoUbicacion.trim() || edicion) return;
    const manejador = window.setTimeout(() => {
      void procesarTexto(textoUbicacion);
    }, 350);
    return () => window.clearTimeout(manejador);
  }, [textoUbicacion, edicion, procesarTexto]);

  const moverEnMapa = useCallback(
    (latitud: number, longitud: number) => {
      setValores((prev) => {
        if (!prev.ubicacion) return prev;
        return {
          ...prev,
          ubicacion: {
            ...prev.ubicacion,
            latitud,
            longitud,
            fuente: "clic_en_mapa",
            origenEtiqueta: "Ajuste en el mapa",
          },
        };
      });
    },
    [],
  );

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!valores.ubicacion) {
      setErrorUbicacion("Marca un punto en el mapa antes de guardar.");
      return;
    }
    setGuardando(true);
    setErrorGuardar(undefined);
    setExito(undefined);
    const cuerpo: CrearFarmacia = {
      nombre: valores.nombre,
      direccion: valores.direccion,
      latitud: valores.ubicacion.latitud,
      longitud: valores.ubicacion.longitud,
      fuente: valores.ubicacion.fuente,
      enlaceOriginal: valores.ubicacion.enlaceOriginal,
      estado: valores.estado,
      observacion: valores.observacion || undefined,
      caracteristicas: valores.caracteristicas,
      campos: cambiosDeCampos(definicionesCampo, {}, valoresCampo, true),
    };
    const validado = esquemaCrearFarmacia.safeParse(cuerpo);
    if (!validado.success) {
      setErrorGuardar("Revisa los campos del formulario.");
      setGuardando(false);
      return;
    }
    try {
      if (edicion && guardada && valores.ubicacion) {
        const parche: ActualizarFarmacia = {};
        const nombre = texto(valores.nombre);
        if (texto(guardada.nombre) !== nombre) parche.nombre = nombre;
        const direccion = texto(valores.direccion);
        if (texto(guardada.direccion) !== direccion) parche.direccion = direccion;
        if (!mismaCoord(guardada.latitud, valores.ubicacion.latitud)) {
          parche.latitud = valores.ubicacion.latitud;
        }
        if (!mismaCoord(guardada.longitud, valores.ubicacion.longitud)) {
          parche.longitud = valores.ubicacion.longitud;
        }
        const enlace = texto(valores.ubicacion.enlaceOriginal);
        if (texto(guardada.enlaceOriginal) !== enlace) parche.enlaceOriginal = enlace;
        if (guardada.estado !== valores.estado) parche.estado = valores.estado;
        const caracteristicas: Record<string, boolean | null> = {};
        for (const c of catalogo) {
          const original =
            guardada.caracteristicas.find((x) => x.codigo === c.codigo)?.valor ?? null;
          const actual = valores.caracteristicas[c.codigo] ?? null;
          if (actual !== original) caracteristicas[c.codigo] = actual;
        }
        if (Object.keys(caracteristicas).length > 0) parche.caracteristicas = caracteristicas;
        const campos = cambiosDeCampos(
          definicionesCampo,
          originalesCampos.current,
          valoresCampo,
          false,
        );
        if (campos) parche.campos = campos;
        const observacion = valores.observacion.trim();
        if (observacion) parche.observacion = observacion;

        const parcial = esquemaActualizarFarmacia.safeParse(parche);
        if (!parcial.success) {
          setErrorGuardar("Revisa los campos del formulario.");
          setGuardando(false);
          return;
        }
        if (Object.keys(parcial.data).length === 0) {
          setExito("No había cambios que guardar.");
          setGuardando(false);
          return;
        }
        const resultado = await actualizarFarmacia(guardada.id, parcial.data);
        setGuardada({
          ...resultado,
          ultimaObservacion: observacion || resultado.ultimaObservacion,
        });
        if (Array.isArray(resultado.campos)) {
          const siguientes = valoresInicialesCampos(resultado.campos);
          originalesCampos.current = siguientes;
          setValoresCampo(siguientes);
        }
        setValores((v) => ({ ...v, observacion: "" }));
        setExito("Cambios guardados.");
        alGuardado?.(resultado);
      } else {
        const resultado = await crearFarmacia(validado.data);
        setExito(`Farmacia ${resultado.codigo} creada.`);
        alGuardado?.(resultado);
        if (resultado.cercanas.length > 0 && valores.ubicacion) {
          setValores((prev) =>
            prev.ubicacion
              ? {
                  ...prev,
                  ubicacion: { ...prev.ubicacion, cercanas: resultado.cercanas },
                }
              : prev,
          );
        }
      }
    } catch (error) {
      setErrorGuardar(
        error instanceof ErrorClienteApi ? error.error.mensaje : "No se pudo guardar.",
      );
    } finally {
      setGuardando(false);
    }
  }

  function limpiarParaOtra() {
    const zona = valores.ubicacion;
    setValores({
      ...valoresIniciales(undefined, catalogo),
      ubicacion: zona,
    });
    originalesCampos.current = {};
    setValoresCampo({});
    setTextoUbicacion(zona?.enlaceOriginal ?? "");
    setExito(undefined);
    setErrorGuardar(undefined);
  }

  return (
    <div className="flex flex-col gap-6">
      {!edicion ? (
        <div
          role="tablist"
          aria-label="Modo de entrada"
          className="flex border-b border-gris-200"
        >
          {(
            [
              { id: "individual" as const, etiqueta: "Una farmacia" },
              { id: "multiple" as const, etiqueta: "Pegado múltiple" },
            ] as const
          ).map((pestana) => (
            <button
              key={pestana.id}
              type="button"
              role="tab"
              aria-selected={modo === pestana.id}
              onClick={() => setModo(pestana.id)}
              className={clases(
                "min-h-11 flex-1 border-b-2 px-2 text-sm font-semibold",
                modo === pestana.id
                  ? "border-rojo-600 text-marino-900"
                  : "border-transparent text-gris-600 hover:text-marino-900",
              )}
            >
              {pestana.etiqueta}
            </button>
          ))}
        </div>
      ) : null}

      {modo === "multiple" && !edicion ? (
        <PegadoMultiple catalogo={catalogo} />
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-6">
          <Campo
            id={idPegado}
            etiqueta="Pega un enlace de Google Maps o una coordenada"
            value={textoUbicacion}
            onChange={(e) => setTextoUbicacion(e.target.value)}
            onPaste={(e) => {
              const pegado = e.clipboardData.getData("text");
              if (pegado.trim()) {
                window.setTimeout(() => void procesarTexto(pegado), 0);
              }
            }}
            placeholder="https://maps.google.com/… o -17.759747, -63.182381"
            error={errorUbicacion}
            icono={<MapPin size={20} weight="duotone" aria-hidden="true" />}
            disabled={resolviendo}
            className="text-base"
          />
          {resolviendo ? (
            <p className="text-sm text-gris-600" role="status">
              Resolviendo enlace corto…
            </p>
          ) : null}

          {valores.ubicacion ? (
            <>
              <div className="flex flex-col gap-2">
                <p className="text-sm text-gris-600">
                  <span className="font-semibold text-marino-900">
                    {valores.ubicacion.origenEtiqueta}
                  </span>
                  {" · "}
                  <span className="tabular-nums">
                    {textoCoordenadas(valores.ubicacion.latitud, valores.ubicacion.longitud)}
                  </span>
                </p>
                <MiniMapaAdmin
                  latitud={valores.ubicacion.latitud}
                  longitud={valores.ubicacion.longitud}
                  alMover={moverEnMapa}
                  altura={240}
                />
                <p className="text-xs text-gris-600">
                  Arrastra el marcador o toca el mapa para afinar el punto.
                </p>
              </div>
              <AvisoCercanas
                cercanas={valores.ubicacion.cercanas}
                fueraDeBolivia={valores.ubicacion.fueraDeBolivia}
              />
            </>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <Campo
              etiqueta="Nombre (opcional)"
              value={valores.nombre}
              onChange={(e) => setValores((v) => ({ ...v, nombre: e.target.value }))}
            />
            <Campo
              etiqueta="Dirección (opcional)"
              value={valores.direccion}
              onChange={(e) => setValores((v) => ({ ...v, direccion: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-4">
            {catalogo.map((c) => (
              <SelectorCaracteristica
                key={c.codigo}
                nombre={c.nombre}
                valor={valores.caracteristicas[c.codigo] ?? null}
                alCambiar={(valor) =>
                  setValores((v) => ({
                    ...v,
                    caracteristicas: { ...v.caracteristicas, [c.codigo]: valor },
                  }))
                }
              />
            ))}
          </div>

          {definicionesCampo.length > 0 ? (
            <SeccionCamposAdicionales
              campos={definicionesCampo}
              valores={valoresCampo}
              alCambiar={(codigo, valor) =>
                setValoresCampo((previo) => ({ ...previo, [codigo]: valor }))
              }
            />
          ) : avisoCampos ? (
            <p className="text-sm text-gris-600">{avisoCampos}</p>
          ) : null}

          {edicion ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="text-sm font-semibold">Última observación</p>
                <p
                  className={
                    guardada?.ultimaObservacion
                      ? "whitespace-pre-wrap text-base text-marino-900"
                      : "text-sm text-gris-600"
                  }
                >
                  {guardada?.ultimaObservacion ?? "Sin observaciones."}
                </p>
              </div>
              <CampoArea
                etiqueta="Agregar observación"
                value={valores.observacion}
                onChange={(e) => setValores((v) => ({ ...v, observacion: e.target.value }))}
                rows={3}
              />
            </div>
          ) : (
            <CampoArea
              etiqueta="Observación"
              value={valores.observacion}
              onChange={(e) => setValores((v) => ({ ...v, observacion: e.target.value }))}
              rows={3}
            />
          )}

          <GrupoOpciones
            leyenda="Estado"
            columnas={3}
            opciones={ESTADOS_FARMACIA.map((e) => ({
              valor: e,
              etiqueta: ETIQUETAS_ESTADO[e],
            }))}
            valor={valores.estado}
            alCambiar={(estado) => setValores((v) => ({ ...v, estado }))}
          />

          {errorGuardar ? (
            <p className="text-sm font-semibold text-rojo-700" role="alert">
              {errorGuardar}
            </p>
          ) : null}
          {exito ? (
            <p className="text-sm font-semibold text-marino-800" role="status">
              {exito}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Boton type="submit" variante="primario" disabled={guardando || !valores.ubicacion}>
              {guardando ? "Guardando…" : edicion ? "Guardar cambios" : "Guardar farmacia"}
            </Boton>
            {!edicion && exito ? (
              <Boton type="button" variante="secundario" onClick={limpiarParaOtra}>
                Añadir otra
              </Boton>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}
