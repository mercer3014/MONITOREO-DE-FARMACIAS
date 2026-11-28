"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import type { EntradaBitacora, UsuarioAdmin } from "@farmacia/shared";
import { Campo } from "@/components/ui/Campo";
import { CampoSelect } from "@/components/ui/CampoSelect";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { DetalleBitacora } from "@/components/admin/DetalleBitacora";
import { Paginacion } from "@/components/admin/Paginacion";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { etiquetaEntidad, fraseAccion, fraseEntrada, nombreUsuarioBitacora } from "@/lib/bitacora";
import { fechaHora } from "@/lib/formato";
import { listarAccionesBitacora, listarBitacora } from "@/services/admin/bitacora.service";
import { listarUsuarios } from "@/services/admin/usuarios.service";

const POR_PAGINA = 50;

export function PaginaBitacora() {
  return (
    <RequierePermiso permiso="bitacora.ver">
      <Contenido />
    </RequierePermiso>
  );
}

function Contenido() {
  const [usuarioId, setUsuarioId] = useState("");
  const [accion, setAccion] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pagina, setPagina] = useState(1);
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[] | null>(null);
  const [acciones, setAcciones] = useState<string[]>([]);
  const [datos, setDatos] = useState<EntradaBitacora[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string>();
  const [abiertos, setAbiertos] = useState<Set<number>>(new Set());

  useEffect(() => {
    listarUsuarios({ pagina: 1, porPagina: 200 })
      .then((respuesta) => setUsuarios(Array.isArray(respuesta.datos) ? respuesta.datos : []))
      .catch(() => setUsuarios(null));
    listarAccionesBitacora()
      .then(setAcciones)
      .catch(() => setAcciones([]));
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(undefined);
    try {
      const respuesta = await listarBitacora({
        usuarioId: usuarioId || undefined,
        accion: accion || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        pagina,
        porPagina: POR_PAGINA,
      });
      setDatos(Array.isArray(respuesta.datos) ? respuesta.datos : []);
      setTotal(respuesta.total ?? 0);
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo cargar la bitácora.");
    } finally {
      setCargando(false);
    }
  }, [usuarioId, accion, desde, hasta, pagina]);

  useEffect(() => {
    const manejador = window.setTimeout(() => void cargar(), 0);
    return () => window.clearTimeout(manejador);
  }, [cargar]);

  function alternar(id: number) {
    setAbiertos((previo) => {
      const siguiente = new Set(previo);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div>
      <header>
        <h1 className="text-titulo-3 font-bold">Bitácora</h1>
        <p className="text-sm text-gris-600">
          {cargando ? "Cargando…" : `${total} ${total === 1 ? "registro" : "registros"}`}
        </p>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {usuarios ? (
          <CampoSelect
            etiqueta="Usuario"
            value={usuarioId}
            opciones={[
              { valor: "", etiqueta: "Todos" },
              ...usuarios.map((usuario) => ({
                valor: usuario.id,
                etiqueta: `${usuario.nombre} (${usuario.correo})`,
              })),
            ]}
            onChange={(evento) => {
              setUsuarioId(evento.target.value);
              setPagina(1);
            }}
          />
        ) : null}
        <CampoSelect
          etiqueta="Acción"
          value={accion}
          opciones={[
            { valor: "", etiqueta: "Todas" },
            ...acciones.map((item) => ({ valor: item, etiqueta: fraseAccion(item) })),
          ]}
          onChange={(evento) => {
            setAccion(evento.target.value);
            setPagina(1);
          }}
        />
        <Campo
          etiqueta="Desde"
          type="date"
          value={desde}
          onChange={(evento) => {
            setDesde(evento.target.value);
            setPagina(1);
          }}
        />
        <Campo
          etiqueta="Hasta"
          type="date"
          value={hasta}
          onChange={(evento) => {
            setHasta(evento.target.value);
            setPagina(1);
          }}
        />
      </div>

      {error ? (
        <p className="mt-4 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}

      {cargando ? (
        <Esqueleto className="mt-6 h-40" />
      ) : datos.length === 0 ? (
        <EstadoVacio titulo="No hay registros" className="mt-8" />
      ) : (
        <>
          <div className="mt-6 hidden overflow-x-auto rounded-superficie border border-gris-200 md:block">
            <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
              <thead className="bg-gris-050 text-xs font-semibold text-gris-700">
                <tr>
                  <th className="px-3 py-2">Fecha y hora</th>
                  <th className="px-3 py-2">Usuario</th>
                  <th className="px-3 py-2">Acción</th>
                  <th className="px-3 py-2">Entidad</th>
                  <th className="px-3 py-2">IP</th>
                  <th className="px-3 py-2">
                    <span className="sr-only">Detalle</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {datos.map((entrada) => {
                  const abierto = abiertos.has(entrada.id);
                  return (
                    <Fragment key={entrada.id}>
                      <tr className="border-t border-gris-200 align-top">
                        <td className="px-3 py-3 tabular-nums whitespace-nowrap">{fechaHora(entrada.creadoEn)}</td>
                        <td className="px-3 py-3">
                          <span className="block font-semibold">{nombreUsuarioBitacora(entrada)}</span>
                          {entrada.usuario?.correo ? (
                            <span className="block text-xs text-gris-600">{entrada.usuario.correo}</span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3">{fraseEntrada(entrada)}</td>
                        <td className="px-3 py-3">{etiquetaEntidad(entrada.entidad)}</td>
                        <td className="px-3 py-3 tabular-nums">{entrada.ip ?? "—"}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            className="min-h-11 px-2 text-sm font-semibold text-rojo-700"
                            aria-expanded={abierto}
                            onClick={() => alternar(entrada.id)}
                          >
                            {abierto ? "Ocultar" : "Detalle"}
                          </button>
                        </td>
                      </tr>
                      {abierto ? (
                        <tr className="border-t border-gris-100 bg-gris-050">
                          <td colSpan={6} className="px-3 py-3">
                            <DetalleBitacora datos={entrada.datos} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 flex flex-col gap-3 md:hidden">
            {datos.map((entrada) => {
              const abierto = abiertos.has(entrada.id);
              return (
                <li key={entrada.id}>
                  <Tarjeta className="flex flex-col gap-2 px-4 py-3">
                    <p className="text-xs tabular-nums text-gris-600">{fechaHora(entrada.creadoEn)}</p>
                    <p className="font-semibold">{fraseEntrada(entrada)}</p>
                    <p className="text-sm">{nombreUsuarioBitacora(entrada)}</p>
                    <p className="text-sm text-gris-600">
                      {etiquetaEntidad(entrada.entidad)}
                      {" · "}
                      <span className="tabular-nums">{entrada.ip ?? "—"}</span>
                    </p>
                    <button
                      type="button"
                      className="min-h-11 self-start text-sm font-semibold text-rojo-700"
                      aria-expanded={abierto}
                      onClick={() => alternar(entrada.id)}
                    >
                      {abierto ? "Ocultar detalle" : "Ver detalle"}
                    </button>
                    {abierto ? <DetalleBitacora datos={entrada.datos} /> : null}
                  </Tarjeta>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Paginacion pagina={pagina} paginas={paginas} cargando={cargando} alCambiar={setPagina} />
    </div>
  );
}

