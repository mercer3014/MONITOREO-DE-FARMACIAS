"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PencilSimple, Trash } from "@phosphor-icons/react";
import type { EstadoFarmacia, FarmaciaAdmin } from "@farmacia/shared";
import { Boton, EnlaceBoton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Dialogo } from "@/components/ui/Dialogo";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { GrupoOpciones } from "@/components/ui/GrupoOpciones";
import { Insignia } from "@/components/ui/Insignia";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { ETIQUETAS_ESTADO } from "@/lib/estados-farmacia";
import { nombreVisible, entero, fechaLarga } from "@/lib/formato";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { useSesion } from "@/hooks/admin/useSesion";
import { eliminarFarmacia, listarFarmacias } from "@/services/admin/farmacia.service";

const POR_PAGINA = 20;

const FILTROS_ESTADO: Array<{ valor: "" | EstadoFarmacia; etiqueta: string }> = [
  { valor: "", etiqueta: "Todos" },
  { valor: "confirmada", etiqueta: ETIQUETAS_ESTADO.confirmada },
  { valor: "pendiente_revision", etiqueta: ETIQUETAS_ESTADO.pendiente_revision },
  { valor: "descartada", etiqueta: ETIQUETAS_ESTADO.descartada },
];

export function ListaFarmaciasAdmin() {
  return (
    <RequierePermiso permiso="farmacias.ver">
      <Contenido />
    </RequierePermiso>
  );
}

function Contenido() {
  const { puede } = useSesion();
  const puedeCrear = puede("farmacias.crear");
  const puedeEditar = puede("farmacias.editar");
  const puedeEliminar = puede("farmacias.eliminar");
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<"" | EstadoFarmacia>("");
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string>();
  const [datos, setDatos] = useState<FarmaciaAdmin[]>([]);
  const [total, setTotal] = useState(0);
  const [eliminarId, setEliminarId] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(undefined);
    try {
      const respuesta = await listarFarmacias({
        q: busqueda || undefined,
        estado: estado || undefined,
        pagina,
        porPagina: POR_PAGINA,
      });
      setDatos(respuesta.datos);
      setTotal(respuesta.total);
    } catch (e) {
      setError(e instanceof ErrorClienteApi ? e.error.mensaje : "No se pudo cargar la lista.");
    } finally {
      setCargando(false);
    }
  }, [busqueda, estado, pagina]);

  useEffect(() => {
    const manejador = window.setTimeout(() => void cargar(), busqueda ? 300 : 0);
    return () => window.clearTimeout(manejador);
  }, [cargar, busqueda]);

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  async function confirmarEliminar() {
    if (!eliminarId) return;
    setEliminando(true);
    try {
      await eliminarFarmacia(eliminarId);
      setEliminarId(null);
      await cargar();
    } catch (e) {
      setError(e instanceof ErrorClienteApi ? e.error.mensaje : "No se pudo eliminar.");
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo-3 font-bold">Farmacias</h1>
          <p className="text-sm text-gris-600">
            {cargando ? "Cargando…" : `${entero(total)} en total`}
          </p>
        </div>
        {puedeCrear ? (
          <EnlaceBoton href="/admin/farmacias/nueva" variante="primario">
            Marcar farmacia
          </EnlaceBoton>
        ) : null}
      </header>

      <div className="mt-6 flex flex-col gap-4">
        <Campo
          etiqueta="Buscar"
          type="search"
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPagina(1);
          }}
          placeholder="Nombre o código"
        />
        <GrupoOpciones
          leyenda="Estado"
          columnas={2}
          opciones={FILTROS_ESTADO.map((f) => ({ valor: f.valor, etiqueta: f.etiqueta }))}
          valor={estado}
          alCambiar={(v) => {
            setEstado(v);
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
        <EstadoVacio titulo="Sin resultados" className="mt-8" />
      ) : (
        <>
          <div className="mt-6 hidden overflow-x-auto rounded-superficie border border-gris-200 lg:block">
            <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
              <thead className="bg-gris-050 text-xs font-semibold text-gris-700">
                <tr>
                  <th className="px-3 py-2">Código</th>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Creada</th>
                  {puedeEditar || puedeEliminar ? (
                    <th className="px-3 py-2 text-right">Acciones</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {datos.map((f) => (
                  <FilaTabla
                    key={f.id}
                    farmacia={f}
                    puedeEditar={puedeEditar}
                    puedeEliminar={puedeEliminar}
                    alEliminar={() => setEliminarId(f.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-6 flex flex-col gap-3 lg:hidden">
            {datos.map((f) => (
              <FilaTarjeta
                key={f.id}
                farmacia={f}
                puedeEditar={puedeEditar}
                puedeEliminar={puedeEliminar}
                alEliminar={() => setEliminarId(f.id)}
              />
            ))}
          </ul>
        </>
      )}

      {paginas > 1 ? (
        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="Paginación">
          <Boton
            type="button"
            variante="secundario"
            disabled={pagina <= 1 || cargando}
            onClick={() => setPagina((p) => p - 1)}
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
            onClick={() => setPagina((p) => p + 1)}
          >
            Siguiente
          </Boton>
        </nav>
      ) : null}

      <Dialogo
        abierto={eliminarId !== null}
        alCerrar={() => setEliminarId(null)}
        titulo="Eliminar farmacia"
        pie={
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={() => setEliminarId(null)}>
              Cancelar
            </Boton>
            <Boton
              type="button"
              variante="primario"
              disabled={eliminando}
              onClick={() => void confirmarEliminar()}
            >
              {eliminando ? "Eliminando…" : "Eliminar"}
            </Boton>
          </div>
        }
      >
        <p className="text-sm text-gris-700">
          La farmacia dejará de aparecer en el mapa público.
        </p>
      </Dialogo>
    </div>
  );
}

function FilaTabla({
  farmacia,
  alEliminar,
  puedeEditar,
  puedeEliminar,
}: {
  farmacia: FarmaciaAdmin;
  alEliminar: () => void;
  puedeEditar: boolean;
  puedeEliminar: boolean;
}) {
  return (
    <tr className="border-t border-gris-200">
      <td className="px-3 py-2 font-semibold tabular-nums">{farmacia.codigo}</td>
      <td className="px-3 py-2">{nombreVisible(farmacia.nombre)}</td>
      <td className="px-3 py-2">
        <Insignia tono={farmacia.estado === "confirmada" ? "si" : "neutro"}>
          {ETIQUETAS_ESTADO[farmacia.estado]}
        </Insignia>
      </td>
      <td className="px-3 py-2 text-gris-600">{fechaLarga(farmacia.creadoEn) ?? "—"}</td>
      {puedeEditar || puedeEliminar ? (
        <td className="px-3 py-2">
          <div className="flex justify-end gap-1">
            {puedeEditar ? (
              <Link
                href={`/admin/farmacias/${farmacia.id}`}
                className="inline-flex size-11 items-center justify-center rounded-control text-marino-900 hover:bg-gris-100"
                aria-label={`Editar ${farmacia.codigo}`}
              >
                <PencilSimple size={20} aria-hidden="true" />
              </Link>
            ) : null}
            {puedeEliminar ? (
              <button
                type="button"
                onClick={alEliminar}
                className="inline-flex size-11 items-center justify-center rounded-control text-rojo-700 hover:bg-rojo-050"
                aria-label={`Eliminar ${farmacia.codigo}`}
              >
                <Trash size={20} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </td>
      ) : null}
    </tr>
  );
}

function FilaTarjeta({
  farmacia,
  alEliminar,
  puedeEditar,
  puedeEliminar,
}: {
  farmacia: FarmaciaAdmin;
  alEliminar: () => void;
  puedeEditar: boolean;
  puedeEliminar: boolean;
}) {
  return (
    <Tarjeta className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold tabular-nums">{farmacia.codigo}</p>
          <p className="text-sm">{nombreVisible(farmacia.nombre)}</p>
        </div>
        <Insignia tono={farmacia.estado === "confirmada" ? "si" : "neutro"}>
          {ETIQUETAS_ESTADO[farmacia.estado]}
        </Insignia>
      </div>
      <p className="text-xs text-gris-600">{fechaLarga(farmacia.creadoEn) ?? "—"}</p>
      {puedeEditar || puedeEliminar ? (
        <div className="flex gap-2">
          {puedeEditar ? (
            <EnlaceBoton href={`/admin/farmacias/${farmacia.id}`} variante="secundario" className="flex-1">
              Editar
            </EnlaceBoton>
          ) : null}
          {puedeEliminar ? (
            <Boton type="button" variante="secundario" onClick={alEliminar} className="text-rojo-700">
              Eliminar
            </Boton>
          ) : null}
        </div>
      ) : null}
    </Tarjeta>
  );
}