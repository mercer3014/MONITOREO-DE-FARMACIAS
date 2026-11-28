"use client";

import { useCallback, useEffect, useState } from "react";
import {
  esquemaActualizarUsuario,
  esquemaCrearUsuario,
  type RolAdmin,
  type UsuarioAdmin,
} from "@farmacia/shared";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoSelect } from "@/components/ui/CampoSelect";
import { Dialogo } from "@/components/ui/Dialogo";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { Insignia } from "@/components/ui/Insignia";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { Paginacion } from "@/components/admin/Paginacion";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { useSesion } from "@/hooks/admin/useSesion";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { copiarTexto, generarContrasena } from "@/lib/contrasena";
import { erroresZod } from "@/lib/errores-formulario";
import { fechaHora } from "@/lib/formato";
import {
  actualizarUsuario,
  crearUsuario,
  desbloquearUsuario,
  listarUsuarios,
  restablecerContrasena,
} from "@/services/admin/usuarios.service";
import { listarRoles } from "@/services/admin/roles.service";

const POR_PAGINA = 20;

type FilaUsuario = UsuarioAdmin & { bloqueado: boolean };

type DialogoUsuario =
  | { tipo: "crear" }
  | { tipo: "editar"; usuario: UsuarioAdmin }
  | { tipo: "estado"; usuario: UsuarioAdmin; activo: boolean }
  | { tipo: "restablecer"; usuario: UsuarioAdmin; clave: string | null }
  | { tipo: "desbloquear"; usuario: UsuarioAdmin };

export function PaginaUsuarios() {
  return (
    <RequierePermiso permiso="usuarios.ver">
      <Contenido />
    </RequierePermiso>
  );
}

function Contenido() {
  const { puede, estado } = useSesion();
  const yo = estado.fase === "autenticado" ? estado.usuario.id : "";
  const gestiona = puede("usuarios.gestionar");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string>();
  const [datos, setDatos] = useState<FilaUsuario[]>([]);
  const [total, setTotal] = useState(0);
  const [roles, setRoles] = useState<RolAdmin[]>([]);
  const [dialogo, setDialogo] = useState<DialogoUsuario | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(undefined);
    try {
      const respuesta = await listarUsuarios({ q: busqueda || undefined, pagina, porPagina: POR_PAGINA });
      const ahora = Date.now();
      const filas = (Array.isArray(respuesta.datos) ? respuesta.datos : []).map((usuario) => ({
        ...usuario,
        bloqueado: usuario.bloqueadoHasta != null && Date.parse(usuario.bloqueadoHasta) > ahora,
      }));
      setDatos(filas);
      setTotal(respuesta.total ?? 0);
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo cargar la lista.");
    } finally {
      setCargando(false);
    }
  }, [busqueda, pagina]);

  useEffect(() => {
    const manejador = window.setTimeout(() => void cargar(), busqueda ? 300 : 0);
    return () => window.clearTimeout(manejador);
  }, [cargar, busqueda]);

  useEffect(() => {
    if (!gestiona) return;
    listarRoles()
      .then((lista) => setRoles(Array.isArray(lista) ? lista : []))
      .catch(() => setRoles([]));
  }, [gestiona]);

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo-3 font-bold">Usuarios</h1>
          <p className="text-sm text-gris-600">{cargando ? "Cargando…" : `${total} en total`}</p>
        </div>
        {gestiona ? (
          <Boton type="button" variante="primario" onClick={() => setDialogo({ tipo: "crear" })}>
            Nuevo usuario
          </Boton>
        ) : null}
      </header>

      <div className="mt-6">
        <Campo
          etiqueta="Buscar"
          type="search"
          value={busqueda}
          onChange={(evento) => {
            setBusqueda(evento.target.value);
            setPagina(1);
          }}
          placeholder="Nombre o correo"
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
        <EstadoVacio titulo="No hay usuarios" className="mt-8" />
      ) : (
        <>
          <div className="mt-6 hidden overflow-x-auto rounded-superficie border border-gris-200 md:block">
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <thead className="bg-gris-050 text-xs font-semibold text-gris-700">
                <tr>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Correo</th>
                  <th className="px-3 py-2">Rol</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Último acceso</th>
                  {gestiona ? <th className="px-3 py-2 text-right">Acciones</th> : null}
                </tr>
              </thead>
              <tbody>
                {datos.map((usuario) => (
                  <tr key={usuario.id} className="border-t border-gris-200 align-top">
                    <td className="px-3 py-3 font-semibold">{usuario.nombre}</td>
                    <td className="px-3 py-3 break-all">{usuario.correo}</td>
                    <td className="px-3 py-3">{usuario.rol.nombre}</td>
                    <td className="px-3 py-3">
                      <EstadoUsuario usuario={usuario} />
                    </td>
                    <td className="px-3 py-3 tabular-nums text-gris-600">
                      {usuario.ultimoAccesoEn ? fechaHora(usuario.ultimoAccesoEn) : "Nunca"}
                    </td>
                    {gestiona ? (
                      <td className="px-3 py-2">
                        <Acciones
                          usuario={usuario}
                          propio={usuario.id === yo}
                          alElegir={setDialogo}
                        />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 flex flex-col gap-3 md:hidden">
            {datos.map((usuario) => (
              <li key={usuario.id}>
                <Tarjeta className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{usuario.nombre}</p>
                      <p className="text-sm break-all">{usuario.correo}</p>
                      <p className="text-sm text-gris-600">{usuario.rol.nombre}</p>
                    </div>
                    <EstadoUsuario usuario={usuario} />
                  </div>
                  <p className="text-xs tabular-nums text-gris-600">
                    Último acceso: {usuario.ultimoAccesoEn ? fechaHora(usuario.ultimoAccesoEn) : "Nunca"}
                  </p>
                  {gestiona ? (
                    <Acciones usuario={usuario} propio={usuario.id === yo} alElegir={setDialogo} />
                  ) : null}
                </Tarjeta>
              </li>
            ))}
          </ul>
        </>
      )}

      <Paginacion pagina={pagina} paginas={paginas} cargando={cargando} alCambiar={setPagina} />

      <Dialogos
        dialogo={dialogo}
        roles={roles}
        alCerrar={() => setDialogo(null)}
        alCambiar={setDialogo}
        alListo={() => {
          setDialogo(null);
          void cargar();
        }}
      />
    </div>
  );
}

function EstadoUsuario({ usuario }: { usuario: FilaUsuario }) {
  if (!usuario.activo) return <Insignia tono="no">Inactivo</Insignia>;
  if (usuario.bloqueado) {
    return <Insignia tono="aviso">Bloqueado</Insignia>;
  }
  return <Insignia tono="si">Activo</Insignia>;
}

function Acciones({
  usuario,
  propio,
  alElegir,
}: {
  usuario: FilaUsuario;
  propio: boolean;
  alElegir: (dialogo: DialogoUsuario) => void;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-1">
      <Boton type="button" variante="fantasma" onClick={() => alElegir({ tipo: "editar", usuario })}>
        Editar
      </Boton>
      {usuario.activo && !propio ? (
        <Boton
          type="button"
          variante="fantasma"
          onClick={() => alElegir({ tipo: "estado", usuario, activo: false })}
        >
          Desactivar
        </Boton>
      ) : null}
      {!usuario.activo ? (
        <Boton
          type="button"
          variante="fantasma"
          onClick={() => alElegir({ tipo: "estado", usuario, activo: true })}
        >
          Activar
        </Boton>
      ) : null}
      <Boton
        type="button"
        variante="fantasma"
        onClick={() => alElegir({ tipo: "restablecer", usuario, clave: null })}
      >
        Restablecer
      </Boton>
      {usuario.bloqueadoHasta ? (
        <Boton type="button" variante="fantasma" onClick={() => alElegir({ tipo: "desbloquear", usuario })}>
          Desbloquear
        </Boton>
      ) : null}
    </div>
  );
}

function Dialogos({
  dialogo,
  roles,
  alCerrar,
  alCambiar,
  alListo,
}: {
  dialogo: DialogoUsuario | null;
  roles: RolAdmin[];
  alCerrar: () => void;
  alCambiar: (dialogo: DialogoUsuario) => void;
  alListo: () => void;
}) {
  return (
    <>
      <FormularioUsuario
        key={
          dialogo?.tipo === "editar"
            ? `editar-${dialogo.usuario.id}`
            : dialogo?.tipo === "crear"
              ? "crear"
              : "cerrado"
        }
        abierto={dialogo?.tipo === "crear" || dialogo?.tipo === "editar"}
        modo={dialogo?.tipo === "editar" ? dialogo : dialogo?.tipo === "crear" ? dialogo : null}
        roles={roles}
        alCerrar={alCerrar}
        alListo={alListo}
      />
      <ConfirmarEstado
        dialogo={dialogo?.tipo === "estado" ? dialogo : null}
        alCerrar={alCerrar}
        alListo={alListo}
      />
      <Restablecer
        dialogo={dialogo?.tipo === "restablecer" ? dialogo : null}
        alCerrar={alCerrar}
        alMostrar={(clave) => {
          if (dialogo?.tipo === "restablecer") alCambiar({ ...dialogo, clave });
        }}
      />
      <ConfirmarDesbloqueo
        dialogo={dialogo?.tipo === "desbloquear" ? dialogo : null}
        alCerrar={alCerrar}
        alListo={alListo}
      />
    </>
  );
}

function FormularioUsuario({
  abierto,
  modo,
  roles,
  alCerrar,
  alListo,
}: {
  abierto: boolean;
  modo: { tipo: "crear" } | { tipo: "editar"; usuario: UsuarioAdmin } | null;
  roles: RolAdmin[];
  alCerrar: () => void;
  alListo: () => void;
}) {
  const editado = modo?.tipo === "editar" ? modo.usuario : null;
  const edicion = editado !== null;
  const [correo, setCorreo] = useState(editado?.correo ?? "");
  const [nombre, setNombre] = useState(editado?.nombre ?? "");
  const [rolId, setRolId] = useState(
    editado ? String(editado.rol.id) : roles[0] ? String(roles[0].id) : "",
  );
  const [contrasena, setContrasena] = useState(() => (editado ? "" : generarContrasena()));
  const [copiada, setCopiada] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setError(undefined);
    if (edicion && modo?.tipo === "editar") {
      const validado = esquemaActualizarUsuario.safeParse({
        nombre,
        rolId: Number(rolId),
      });
      if (!validado.success) {
        setErrores(erroresZod(validado.error));
        return;
      }
      setGuardando(true);
      try {
        await actualizarUsuario(modo.usuario.id, validado.data);
        alListo();
      } catch (causa) {
        setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo guardar.");
      } finally {
        setGuardando(false);
      }
      return;
    }
    const validado = esquemaCrearUsuario.safeParse({
      correo,
      nombre,
      rolId: Number(rolId),
      contrasena,
    });
    if (!validado.success) {
      setErrores(erroresZod(validado.error));
      return;
    }
    setGuardando(true);
    try {
      await crearUsuario(validado.data);
      alListo();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo crear el usuario.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={edicion ? "Editar usuario" : "Nuevo usuario"}
      pie={
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" form="form-usuario" variante="primario" disabled={guardando || roles.length === 0}>
            {guardando ? "Guardando…" : edicion ? "Guardar" : "Crear usuario"}
          </Boton>
        </div>
      }
    >
      <form id="form-usuario" onSubmit={(evento) => void enviar(evento)} className="flex flex-col gap-4">
        {edicion ? (
          <p className="text-sm text-gris-600">{correo}</p>
        ) : (
          <Campo
            etiqueta="Correo"
            type="email"
            autoComplete="off"
            value={correo}
            error={errores.correo}
            onChange={(evento) => setCorreo(evento.target.value)}
          />
        )}
        <Campo
          etiqueta="Nombre"
          value={nombre}
          error={errores.nombre}
          onChange={(evento) => setNombre(evento.target.value)}
        />
        <CampoSelect
          etiqueta="Rol"
          value={rolId}
          error={errores.rolId}
          opciones={roles.map((rol) => ({ valor: String(rol.id), etiqueta: rol.nombre }))}
          onChange={(evento) => setRolId(evento.target.value)}
        />
        {roles.length === 0 ? (
          <p className="text-sm text-gris-600">No hay roles para asignar.</p>
        ) : null}
        {!edicion ? (
          <Campo
            etiqueta="Contraseña temporal"
            type="text"
            autoComplete="off"
            value={contrasena}
            error={errores.contrasena}
            ayuda="La persona tendrá que cambiarla al entrar."
            onChange={(evento) => {
              setContrasena(evento.target.value);
              setCopiada(false);
            }}
            accion={
              <span className="flex shrink-0">
                <button
                  type="button"
                  className="min-h-11 px-3 text-sm font-semibold text-marino-900"
                  onClick={() => {
                    void copiarTexto(contrasena).then(setCopiada);
                  }}
                >
                  {copiada ? "Copiada" : "Copiar"}
                </button>
                <button
                  type="button"
                  className="min-h-11 px-3 text-sm font-semibold text-rojo-700"
                  onClick={() => {
                    setContrasena(generarContrasena());
                    setCopiada(false);
                  }}
                >
                  Generar
                </button>
              </span>
            }
          />
        ) : null}
        {error ? (
          <p className="text-sm font-semibold text-rojo-700" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Dialogo>
  );
}

function ConfirmarEstado({
  dialogo,
  alCerrar,
  alListo,
}: {
  dialogo: { usuario: UsuarioAdmin; activo: boolean } | null;
  alCerrar: () => void;
  alListo: () => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string>();
  const activar = dialogo?.activo === true;

  async function confirmar() {
    if (!dialogo) return;
    setGuardando(true);
    setError(undefined);
    try {
      await actualizarUsuario(dialogo.usuario.id, { activo: dialogo.activo });
      alListo();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo actualizar el estado.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto={dialogo !== null}
      alCerrar={alCerrar}
      titulo={activar ? "Activar usuario" : "Desactivar usuario"}
      pie={
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="button" variante="primario" disabled={guardando} onClick={() => void confirmar()}>
            {guardando ? "Guardando…" : activar ? "Activar" : "Desactivar"}
          </Boton>
        </div>
      }
    >
      <p className="text-sm text-gris-700">
        {activar
          ? `${dialogo?.usuario.nombre} podrá volver a entrar.`
          : `${dialogo?.usuario.nombre} no podrá entrar hasta que lo actives de nuevo.`}
      </p>
      {error ? (
        <p className="mt-3 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}
    </Dialogo>
  );
}

function Restablecer({
  dialogo,
  alCerrar,
  alMostrar,
}: {
  dialogo: { usuario: UsuarioAdmin; clave: string | null } | null;
  alCerrar: () => void;
  alMostrar: (clave: string) => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string>();
  const [copiada, setCopiada] = useState(false);
  const clave = dialogo?.clave;

  async function confirmar() {
    if (!dialogo) return;
    const temporal = generarContrasena();
    setGuardando(true);
    setError(undefined);
    try {
      await restablecerContrasena(dialogo.usuario.id, temporal);
      setCopiada(false);
      alMostrar(temporal);
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo restablecer la contraseña.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto={dialogo !== null}
      alCerrar={alCerrar}
      titulo={clave ? "Contraseña temporal" : "Restablecer contraseña"}
      pie={
        clave ? (
          <div className="flex justify-end">
            <Boton type="button" variante="primario" onClick={alCerrar}>
              Cerrar
            </Boton>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={alCerrar}>
              Cancelar
            </Boton>
            <Boton type="button" variante="primario" disabled={guardando} onClick={() => void confirmar()}>
              {guardando ? "Restableciendo…" : "Restablecer"}
            </Boton>
          </div>
        )
      }
    >
      {clave ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-gris-700">
            Se muestra una sola vez. {dialogo?.usuario.nombre} tendrá que cambiarla al entrar.
          </p>
          <p className="rounded-control border border-gris-300 bg-gris-050 px-3 py-3 font-semibold break-all tabular-nums">
            {clave}
          </p>
          <Boton
            type="button"
            variante="secundario"
            onClick={() => {
              void copiarTexto(clave).then(setCopiada);
            }}
          >
            {copiada ? "Copiada" : "Copiar"}
          </Boton>
        </div>
      ) : (
        <p className="text-sm text-gris-700">
          Se cerrarán las sesiones de {dialogo?.usuario.nombre} y deberá usar la contraseña nueva.
        </p>
      )}
      {error ? (
        <p className="mt-3 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}
    </Dialogo>
  );
}

function ConfirmarDesbloqueo({
  dialogo,
  alCerrar,
  alListo,
}: {
  dialogo: { usuario: UsuarioAdmin } | null;
  alCerrar: () => void;
  alListo: () => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string>();

  async function confirmar() {
    if (!dialogo) return;
    setGuardando(true);
    setError(undefined);
    try {
      await desbloquearUsuario(dialogo.usuario.id);
      alListo();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo desbloquear.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto={dialogo !== null}
      alCerrar={alCerrar}
      titulo="Desbloquear usuario"
      pie={
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="button" variante="primario" disabled={guardando} onClick={() => void confirmar()}>
            {guardando ? "Desbloqueando…" : "Desbloquear"}
          </Boton>
        </div>
      }
    >
      <p className="text-sm text-gris-700">{dialogo?.usuario.nombre} podrá intentar entrar de nuevo.</p>
      {error ? (
        <p className="mt-3 text-sm font-semibold text-rojo-700" role="alert">
          {error}
        </p>
      ) : null}
    </Dialogo>
  );
}
