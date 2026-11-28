"use client";

import { useEffect, useState } from "react";
import { TIPOS_CAMPO, esquemaGuardarCampo, type CampoAdicional, type TipoCampo } from "@farmacia/shared";
import { X } from "@phosphor-icons/react";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoArea } from "@/components/ui/CampoArea";
import { CampoSelect } from "@/components/ui/CampoSelect";
import { Dialogo } from "@/components/ui/Dialogo";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { Insignia } from "@/components/ui/Insignia";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { Interruptor } from "@/components/admin/Interruptor";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { codigoDesdeEtiqueta } from "@/lib/codigo";
import { erroresZod } from "@/lib/errores-formulario";
import { ETIQUETAS_TIPO } from "@/lib/etiquetas-campo";
import {
  actualizarCampo,
  crearCampo,
  desactivarCampo,
  listarCampos,
} from "@/services/admin/campos.service";

type Borrador = {
  id: number | null;
  etiqueta: string;
  codigo: string;
  codigoTocado: boolean;
  tipo: TipoCampo;
  opciones: string[];
  ayuda: string;
  visiblePublico: boolean;
  orden: string;
  activo: boolean;
};

const VACIO: Borrador = {
  id: null,
  etiqueta: "",
  codigo: "",
  codigoTocado: false,
  tipo: "texto",
  opciones: [],
  ayuda: "",
  visiblePublico: true,
  orden: "0",
  activo: true,
};

export function PaginaCampos() {
  return (
    <RequierePermiso permiso="campos.gestionar">
      <Contenido />
    </RequierePermiso>
  );
}

function Contenido() {
  const [campos, setCampos] = useState<CampoAdicional[] | null>(null);
  const [error, setError] = useState<string>();
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [desactivar, setDesactivar] = useState<CampoAdicional | null>(null);

  async function cargar() {
    setError(undefined);
    try {
      const lista = await listarCampos();
      const ordenada = (Array.isArray(lista) ? lista : []).slice().sort(
        (a, b) => a.orden - b.orden || a.etiqueta.localeCompare(b.etiqueta, "es"),
      );
      setCampos(ordenada);
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudieron cargar los campos.");
      setCampos([]);
    }
  }

  useEffect(() => {
    const manejador = window.setTimeout(() => void cargar(), 0);
    return () => window.clearTimeout(manejador);
  }, []);

  if (!campos) return <Esqueleto className="h-40" />;

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo-3 font-bold">Campos adicionales</h1>
          <p className="max-w-lectura text-sm text-gris-600">
            Datos opcionales de cada farmacia. Los inactivos dejan de pedirse, pero conservan lo ya guardado.
          </p>
        </div>
        <Boton type="button" variante="primario" onClick={() => setBorrador(VACIO)}>
          Nuevo campo
        </Boton>
      </header>
      {error ? (
        <p className="mt-4 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}
      {campos.length === 0 ? (
        <EstadoVacio titulo="Todavía no hay campos adicionales" className="mt-8" />
      ) : (
        <>
          <div className="mt-6 hidden overflow-x-auto rounded-superficie border border-gris-200 md:block">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead className="bg-gris-050 text-xs font-semibold text-gris-700">
                <tr>
                  <th className="px-3 py-2">Etiqueta</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Público</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Orden</th>
                  <th className="px-3 py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {campos.map((campo) => (
                  <tr key={campo.id} className="border-t border-gris-200">
                    <td className="px-3 py-3">
                      <span className="font-semibold">{campo.etiqueta}</span>
                      <span className="block text-xs text-gris-600">{campo.codigo}</span>
                    </td>
                    <td className="px-3 py-3">{ETIQUETAS_TIPO[campo.tipo]}</td>
                    <td className="px-3 py-3">{campo.visiblePublico ? "Sí" : "No"}</td>
                    <td className="px-3 py-3">
                      <Insignia tono={campo.activo ? "si" : "no"}>{campo.activo ? "Activo" : "Inactivo"}</Insignia>
                    </td>
                    <td className="px-3 py-3 tabular-nums">{campo.orden}</td>
                    <td className="px-3 py-2 text-right">
                      <AccionesCampo
                        campo={campo}
                        alEditar={() => setBorrador(desdeCampo(campo))}
                        alDesactivar={() => setDesactivar(campo)}
                        alActivar={() => void activar(campo, cargar, setError)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 flex flex-col gap-3 md:hidden">
            {campos.map((campo) => (
              <li key={campo.id}>
                <Tarjeta className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{campo.etiqueta}</p>
                      <p className="text-xs text-gris-600">{campo.codigo}</p>
                      <p className="text-sm">{ETIQUETAS_TIPO[campo.tipo]}</p>
                    </div>
                    <Insignia tono={campo.activo ? "si" : "no"}>{campo.activo ? "Activo" : "Inactivo"}</Insignia>
                  </div>
                  <p className="text-sm text-gris-600">
                    {campo.visiblePublico ? "Visible en el sitio público" : "Solo en el panel"}
                    {" · Orden "}
                    <span className="tabular-nums">{campo.orden}</span>
                  </p>
                  <AccionesCampo
                    campo={campo}
                    alEditar={() => setBorrador(desdeCampo(campo))}
                    alDesactivar={() => setDesactivar(campo)}
                    alActivar={() => void activar(campo, cargar, setError)}
                  />
                </Tarjeta>
              </li>
            ))}
          </ul>
        </>
      )}
      <FormularioCampo
        key={borrador ? String(borrador.id ?? "nuevo") : "cerrado"}
        borrador={borrador}
        alCambiar={setBorrador}
        alCerrar={() => setBorrador(null)}
        alListo={() => {
          setBorrador(null);
          void cargar();
        }}
      />
      <Dialogo
        abierto={desactivar !== null}
        alCerrar={() => setDesactivar(null)}
        titulo="Desactivar campo"
        pie={
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={() => setDesactivar(null)}>
              Cancelar
            </Boton>
            <Boton
              type="button"
              variante="primario"
              onClick={() => {
                if (!desactivar) return;
                void desactivarCampo(desactivar.id)
                  .then(() => {
                    setDesactivar(null);
                    return cargar();
                  })
                  .catch((causa: unknown) => {
                    setError(
                      causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo desactivar el campo.",
                    );
                    setDesactivar(null);
                  });
              }}
            >
              Desactivar
            </Boton>
          </div>
        }
      >
        <p className="text-sm text-gris-700">
          {desactivar?.etiqueta} dejará de pedirse en el formulario. Los valores ya guardados se conservan.
        </p>
      </Dialogo>
    </div>
  );
}

function AccionesCampo({
  campo,
  alEditar,
  alDesactivar,
  alActivar,
}: {
  campo: CampoAdicional;
  alEditar: () => void;
  alDesactivar: () => void;
  alActivar: () => void;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-1">
      <Boton type="button" variante="fantasma" onClick={alEditar}>
        Editar
      </Boton>
      {campo.activo ? (
        <Boton type="button" variante="fantasma" onClick={alDesactivar}>
          Desactivar
        </Boton>
      ) : (
        <Boton type="button" variante="fantasma" onClick={alActivar}>
          Activar
        </Boton>
      )}
    </div>
  );
}

async function activar(
  campo: CampoAdicional,
  cargar: () => Promise<void>,
  setError: (mensaje: string) => void,
) {
  try {
    await actualizarCampo(campo.id, cuerpoDesde(campo, true));
    await cargar();
  } catch (causa) {
    setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo activar el campo.");
  }
}

function FormularioCampo({
  borrador,
  alCambiar,
  alCerrar,
  alListo,
}: {
  borrador: Borrador | null;
  alCambiar: (borrador: Borrador) => void;
  alCerrar: () => void;
  alListo: () => void;
}) {
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);
  const [opcionNueva, setOpcionNueva] = useState("");
  const edicion = borrador?.id != null;

  if (!borrador) {
    return (
      <Dialogo abierto={false} alCerrar={alCerrar} titulo="Campo">
        {null}
      </Dialogo>
    );
  }

  function actualizar(parcial: Partial<Borrador>) {
    if (!borrador) return;
    alCambiar({ ...borrador, ...parcial });
  }

  function cambiarEtiqueta(etiqueta: string) {
    if (!borrador) return;
    alCambiar({
      ...borrador,
      etiqueta,
      codigo: edicion || borrador.codigoTocado ? borrador.codigo : codigoDesdeEtiqueta(etiqueta),
    });
  }

  function agregarOpcion() {
    const texto = opcionNueva.trim();
    if (!texto || !borrador || borrador.opciones.includes(texto)) return;
    actualizar({ opciones: [...borrador.opciones, texto] });
    setOpcionNueva("");
  }

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!borrador) return;
    const orden = Number(borrador.orden);
    const validado = esquemaGuardarCampo.safeParse({
      codigo: borrador.codigo,
      etiqueta: borrador.etiqueta,
      tipo: borrador.tipo,
      opciones: borrador.tipo === "opcion" ? borrador.opciones : null,
      ayuda: borrador.ayuda.trim() ? borrador.ayuda : null,
      visiblePublico: borrador.visiblePublico,
      orden: Number.isFinite(orden) ? orden : 0,
      activo: borrador.activo,
    });
    if (!validado.success) {
      setErrores(erroresZod(validado.error));
      return;
    }
    setGuardando(true);
    setError(undefined);
    try {
      if (borrador.id == null) await crearCampo(validado.data);
      else await actualizarCampo(borrador.id, validado.data);
      alListo();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo guardar el campo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      titulo={edicion ? "Editar campo" : "Nuevo campo"}
      pie={
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" form="form-campo" variante="primario" disabled={guardando}>
            {guardando ? "Guardando…" : edicion ? "Guardar" : "Crear campo"}
          </Boton>
        </div>
      }
    >
      <form id="form-campo" onSubmit={(evento) => void enviar(evento)} className="flex flex-col gap-4">
        <Campo
          etiqueta="Etiqueta"
          value={borrador.etiqueta}
          error={errores.etiqueta}
          onChange={(evento) => cambiarEtiqueta(evento.target.value)}
        />
        <Campo
          etiqueta="Código"
          value={borrador.codigo}
          error={errores.codigo}
          disabled={edicion}
          ayuda={edicion ? "El código no cambia." : "Se arma desde la etiqueta. Puedes ajustarlo ahora."}
          onChange={(evento) => actualizar({ codigo: evento.target.value, codigoTocado: true })}
        />
        <CampoSelect
          etiqueta="Tipo"
          value={borrador.tipo}
          error={errores.tipo}
          opciones={TIPOS_CAMPO.map((tipo) => ({ valor: tipo, etiqueta: ETIQUETAS_TIPO[tipo] }))}
          onChange={(evento) => actualizar({ tipo: evento.target.value as TipoCampo })}
        />
        {borrador.tipo === "opcion" ? (
          <div className="flex flex-col gap-2">
            <Campo
              etiqueta="Añadir opción"
              value={opcionNueva}
              error={errores.opciones}
              onChange={(evento) => setOpcionNueva(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter") {
                  evento.preventDefault();
                  agregarOpcion();
                }
              }}
              accion={
                <button type="button" className="min-h-11 px-3 text-sm font-semibold text-rojo-700" onClick={agregarOpcion}>
                  Añadir
                </button>
              }
            />
            <ul className="flex flex-wrap gap-2">
              {borrador.opciones.map((opcion) => (
                <li key={opcion}>
                  <span className="inline-flex min-h-11 items-center rounded-control border border-gris-300 bg-gris-050 pl-3 text-sm">
                    {opcion}
                    <button
                      type="button"
                      className="inline-flex size-11 items-center justify-center"
                      aria-label={`Quitar ${opcion}`}
                      onClick={() =>
                        actualizar({ opciones: borrador.opciones.filter((item) => item !== opcion) })
                      }
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <CampoArea
          etiqueta="Texto de ayuda"
          value={borrador.ayuda}
          rows={2}
          error={errores.ayuda}
          onChange={(evento) => actualizar({ ayuda: evento.target.value })}
        />
        <Interruptor
          etiqueta="Mostrar en el sitio público"
          marcado={borrador.visiblePublico}
          alCambiar={(visiblePublico) => actualizar({ visiblePublico })}
        />
        <Campo
          etiqueta="Orden"
          type="number"
          min={0}
          max={1000}
          value={borrador.orden}
          error={errores.orden}
          onChange={(evento) => actualizar({ orden: evento.target.value })}
        />
        <Interruptor etiqueta="Activo" marcado={borrador.activo} alCambiar={(activo) => actualizar({ activo })} />
        {error ? (
          <p className="text-sm font-semibold text-rojo-700" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Dialogo>
  );
}

function desdeCampo(campo: CampoAdicional): Borrador {
  return {
    id: campo.id,
    etiqueta: campo.etiqueta,
    codigo: campo.codigo,
    codigoTocado: true,
    tipo: campo.tipo,
    opciones: campo.opciones ?? [],
    ayuda: campo.ayuda ?? "",
    visiblePublico: campo.visiblePublico,
    orden: String(campo.orden),
    activo: campo.activo,
  };
}

function cuerpoDesde(campo: CampoAdicional, activo: boolean) {
  return {
    codigo: campo.codigo,
    etiqueta: campo.etiqueta,
    tipo: campo.tipo,
    opciones: campo.tipo === "opcion" ? campo.opciones : null,
    ayuda: campo.ayuda,
    visiblePublico: campo.visiblePublico,
    orden: campo.orden,
    activo,
  };
}
