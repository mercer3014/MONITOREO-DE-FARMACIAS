"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  esquemaGuardarRol,
  PERMISOS,
  type CodigoPermiso,
  type PermisoInfo,
  type RolAdmin,
} from "@farmacia/shared";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoArea } from "@/components/ui/CampoArea";
import { Dialogo } from "@/components/ui/Dialogo";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { Insignia } from "@/components/ui/Insignia";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { codigoDesdeEtiqueta } from "@/lib/codigo";
import { erroresZod } from "@/lib/errores-formulario";
import { entero } from "@/lib/formato";
import {
  actualizarRol,
  crearRol,
  eliminarRol,
  listarPermisos,
  listarRoles,
} from "@/services/admin/roles.service";

type Modo = { tipo: "crear" } | { tipo: "editar"; rol: RolAdmin } | { tipo: "eliminar"; rol: RolAdmin };

export function PaginaRoles() {
  return (
    <RequierePermiso permiso="roles.gestionar">
      <Contenido />
    </RequierePermiso>
  );
}

function Contenido() {
  const [roles, setRoles] = useState<RolAdmin[] | null>(null);
  const [permisos, setPermisos] = useState<PermisoInfo[]>([]);
  const [error, setError] = useState<string>();
  const [modo, setModo] = useState<Modo | null>(null);

  async function cargar() {
    setError(undefined);
    try {
      const [listaRoles, listaPermisos] = await Promise.all([listarRoles(), listarPermisos()]);
      setRoles(Array.isArray(listaRoles) ? listaRoles : []);
      setPermisos(Array.isArray(listaPermisos) ? listaPermisos : []);
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudieron cargar los roles.");
      setRoles([]);
    }
  }

  useEffect(() => {
    const manejador = window.setTimeout(() => void cargar(), 0);
    return () => window.clearTimeout(manejador);
  }, []);

  if (!roles) return <Esqueleto className="h-40" />;

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo-3 font-bold">Roles</h1>
          <p className="text-sm text-gris-600">Quién puede hacer qué en el panel.</p>
        </div>
        <Boton type="button" variante="primario" onClick={() => setModo({ tipo: "crear" })}>
          Nuevo rol
        </Boton>
      </header>
      {error ? (
        <p className="mt-4 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}
      {roles.length === 0 ? (
        <EstadoVacio titulo="No hay roles" className="mt-8" />
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {roles.map((rol) => (
            <li key={rol.id}>
              <Tarjeta className="flex flex-col gap-3 px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold">{rol.nombre}</h2>
                    <p className="text-sm text-gris-600">
                      {entero(rol.usuarios)} {rol.usuarios === 1 ? "usuario" : "usuarios"}
                      {" · "}
                      {entero(rol.permisos.length)} {rol.permisos.length === 1 ? "permiso" : "permisos"}
                    </p>
                  </div>
                  {rol.esSistema ? <Insignia tono="neutro">De sistema</Insignia> : null}
                </div>
                {rol.descripcion ? <p className="max-w-lectura text-sm">{rol.descripcion}</p> : null}
                {rol.esSistema ? (
                  <ListaPermisos codigos={rol.permisos} catalogo={permisos} />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Boton type="button" variante="secundario" onClick={() => setModo({ tipo: "editar", rol })}>
                      Editar
                    </Boton>
                    {rol.usuarios === 0 ? (
                      <Boton type="button" variante="secundario" onClick={() => setModo({ tipo: "eliminar", rol })}>
                        Eliminar
                      </Boton>
                    ) : (
                      <p className="self-center text-sm text-gris-600">
                        Tiene usuarios asignados, así que no se puede eliminar.
                      </p>
                    )}
                  </div>
                )}
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}
      <FormularioRol
        key={modo?.tipo === "editar" ? `editar-${modo.rol.id}` : modo?.tipo === "crear" ? "crear" : "cerrado"}
        modo={modo?.tipo === "crear" || modo?.tipo === "editar" ? modo : null}
        permisos={permisos}
        alCerrar={() => setModo(null)}
        alListo={() => {
          setModo(null);
          void cargar();
        }}
      />
      <ConfirmarEliminar
        rol={modo?.tipo === "eliminar" ? modo.rol : null}
        alCerrar={() => setModo(null)}
        alListo={() => {
          setModo(null);
          void cargar();
        }}
      />
    </div>
  );
}

function ListaPermisos({
  codigos,
  catalogo,
}: {
  codigos: CodigoPermiso[];
  catalogo: PermisoInfo[];
}) {
  const nombres = codigos.map(
    (codigo) => catalogo.find((permiso) => permiso.codigo === codigo)?.nombre ?? PERMISOS[codigo].nombre,
  );
  return (
    <details className="text-sm">
      <summary className="min-h-11 cursor-pointer font-semibold">Ver permisos</summary>
      <ul className="mt-1 flex flex-col gap-1 pb-2">
        {nombres.map((nombre) => (
          <li key={nombre}>{nombre}</li>
        ))}
      </ul>
    </details>
  );
}

function FormularioRol({
  modo,
  permisos,
  alCerrar,
  alListo,
}: {
  modo: { tipo: "crear" } | { tipo: "editar"; rol: RolAdmin } | null;
  permisos: PermisoInfo[];
  alCerrar: () => void;
  alListo: () => void;
}) {
  const edicion = modo?.tipo === "editar" ? modo.rol : null;
  const [codigo, setCodigo] = useState(edicion?.codigo ?? "");
  const [codigoTocado, setCodigoTocado] = useState(Boolean(edicion));
  const [nombre, setNombre] = useState(edicion?.nombre ?? "");
  const [descripcion, setDescripcion] = useState(edicion?.descripcion ?? "");
  const [elegidos, setElegidos] = useState<CodigoPermiso[]>(edicion?.permisos ?? []);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  function cambiarNombre(valor: string) {
    setNombre(valor);
    if (!edicion && !codigoTocado) setCodigo(codigoDesdeEtiqueta(valor));
  }

  function alternar(codigoPermiso: CodigoPermiso, marcado: boolean) {
    setElegidos((prev) =>
      marcado ? [...new Set([...prev, codigoPermiso])] : prev.filter((item) => item !== codigoPermiso),
    );
  }

  function alternarModulo(codigos: CodigoPermiso[], marcado: boolean) {
    setElegidos((prev) => {
      const resto = prev.filter((item) => !codigos.includes(item));
      return marcado ? [...resto, ...codigos] : resto;
    });
  }

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const validado = esquemaGuardarRol.safeParse({
      codigo: edicion?.codigo ?? codigo,
      nombre,
      descripcion: descripcion.trim() ? descripcion : null,
      permisos: elegidos,
    });
    if (!validado.success) {
      setErrores(erroresZod(validado.error));
      return;
    }
    setGuardando(true);
    setError(undefined);
    try {
      if (edicion) await actualizarRol(edicion.id, validado.data);
      else await crearRol(validado.data);
      alListo();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo guardar el rol.");
    } finally {
      setGuardando(false);
    }
  }

  const grupos = agrupar(permisos);

  return (
    <Dialogo
      abierto={modo !== null}
      alCerrar={alCerrar}
      titulo={edicion ? "Editar rol" : "Nuevo rol"}
      pie={
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" form="form-rol" variante="primario" disabled={guardando}>
            {guardando ? "Guardando…" : edicion ? "Guardar" : "Crear rol"}
          </Boton>
        </div>
      }
    >
      <form id="form-rol" onSubmit={(evento) => void enviar(evento)} className="flex flex-col gap-4">
        <Campo
          etiqueta="Nombre"
          value={nombre}
          error={errores.nombre}
          onChange={(evento) => cambiarNombre(evento.target.value)}
        />
        <Campo
          etiqueta="Código"
          value={edicion?.codigo ?? codigo}
          error={errores.codigo}
          disabled={Boolean(edicion)}
          ayuda={edicion ? "El código no cambia." : "Se arma desde el nombre. Puedes ajustarlo ahora."}
          onChange={(evento) => {
            setCodigoTocado(true);
            setCodigo(evento.target.value);
          }}
        />
        <CampoArea
          etiqueta="Descripción"
          value={descripcion}
          error={errores.descripcion}
          rows={2}
          onChange={(evento) => setDescripcion(evento.target.value)}
        />
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Permisos</legend>
          {errores.permisos ? (
            <p className="mb-2 text-xs font-semibold text-rojo-700">{errores.permisos}</p>
          ) : null}
          <div className="flex flex-col gap-4">
            {grupos.map((grupo) => {
              const codigos = grupo.permisos.map((permiso) => permiso.codigo);
              const marcados = codigos.filter((codigoPermiso) => elegidos.includes(codigoPermiso)).length;
              return (
                <div key={grupo.modulo}>
                  <Casilla
                    etiqueta={grupo.modulo}
                    marcado={marcados === codigos.length && codigos.length > 0}
                    indeterminado={marcados > 0 && marcados < codigos.length}
                    negrita
                    alCambiar={(marcado) => alternarModulo(codigos, marcado)}
                  />
                  <div className="ml-4 border-l border-gris-200 pl-3">
                    {grupo.permisos.map((permiso) => (
                      <Casilla
                        key={permiso.codigo}
                        etiqueta={permiso.nombre}
                        marcado={elegidos.includes(permiso.codigo)}
                        alCambiar={(marcado) => alternar(permiso.codigo, marcado)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>
        {error ? (
          <p className="text-sm font-semibold text-rojo-700" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Dialogo>
  );
}

function Casilla({
  etiqueta,
  marcado,
  indeterminado = false,
  negrita = false,
  alCambiar,
}: {
  etiqueta: string;
  marcado: boolean;
  indeterminado?: boolean;
  negrita?: boolean;
  alCambiar: (marcado: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminado;
  }, [indeterminado]);
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="size-5 accent-marino-900"
        checked={marcado}
        onChange={(evento) => alCambiar(evento.target.checked)}
      />
      <span className={negrita ? "text-sm font-semibold" : "text-sm"}>{etiqueta}</span>
    </label>
  );
}

function ConfirmarEliminar({
  rol,
  alCerrar,
  alListo,
}: {
  rol: RolAdmin | null;
  alCerrar: () => void;
  alListo: () => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string>();

  async function confirmar() {
    if (!rol) return;
    setGuardando(true);
    setError(undefined);
    try {
      await eliminarRol(rol.id);
      alListo();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo eliminar el rol.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto={rol !== null}
      alCerrar={alCerrar}
      titulo="Eliminar rol"
      pie={
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="button" variante="primario" disabled={guardando} onClick={() => void confirmar()}>
            {guardando ? "Eliminando…" : "Eliminar"}
          </Boton>
        </div>
      }
    >
      <p className="text-sm text-gris-700">Se eliminará el rol {rol?.nombre}.</p>
      {error ? (
        <p className="mt-3 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}
    </Dialogo>
  );
}

function agrupar(permisos: PermisoInfo[]): { modulo: string; permisos: PermisoInfo[] }[] {
  const mapa = new Map<string, PermisoInfo[]>();
  for (const permiso of permisos) {
    const lista = mapa.get(permiso.modulo) ?? [];
    lista.push(permiso);
    mapa.set(permiso.modulo, lista);
  }
  return [...mapa.entries()].map(([modulo, lista]) => ({ modulo, permisos: lista }));
}
