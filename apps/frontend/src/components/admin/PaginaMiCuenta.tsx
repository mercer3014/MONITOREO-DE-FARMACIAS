"use client";

import { useState } from "react";
import { ROLES_BASE, esquemaCambiarMiContrasena } from "@farmacia/shared";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { useSesion } from "@/hooks/admin/useSesion";
import { clases } from "@/lib/clases";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { fuerzaContrasena } from "@/lib/contrasena";
import { erroresZod } from "@/lib/errores-formulario";
import { cambiarMiContrasena } from "@/services/admin/auth.service";

export function PaginaMiCuenta() {
  const { estado, recargar } = useSesion();
  if (estado.fase === "cargando") return <Esqueleto className="h-40" />;
  if (estado.fase !== "autenticado") return null;
  return <Contenido usuario={estado.usuario} alCambiar={recargar} />;
}

function Contenido({
  usuario,
  alCambiar,
}: {
  usuario: { nombre: string; correo: string; rol: string; debeCambiarContrasena: boolean };
  alCambiar: () => Promise<void>;
}) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [exito, setExito] = useState<string>();
  const [guardando, setGuardando] = useState(false);
  const fuerza = fuerzaContrasena(nueva);
  const obligatorio = usuario.debeCambiarContrasena;

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setExito(undefined);
    setError(undefined);
    if (nueva !== repetir) {
      setErrores({ repetir: "Las contraseñas no coinciden." });
      return;
    }
    const validado = esquemaCambiarMiContrasena.safeParse({ actual, nueva });
    if (!validado.success) {
      setErrores(erroresZod(validado.error));
      return;
    }
    setErrores({});
    setGuardando(true);
    try {
      await cambiarMiContrasena(validado.data);
      setActual("");
      setNueva("");
      setRepetir("");
      setExito("Contraseña actualizada.");
      await alCambiar();
    } catch (causa) {
      setError(causa instanceof ErrorClienteApi ? causa.error.mensaje : "No se pudo cambiar la contraseña.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-titulo-3 font-bold">Mi cuenta</h1>
        {obligatorio ? (
          <p className="mt-2 max-w-lectura text-sm font-semibold text-rojo-800" role="status">
            Tienes que cambiar la contraseña temporal antes de seguir usando el panel.
          </p>
        ) : null}
      </header>

      <dl className="grid gap-3 border-y border-gris-200 py-4 text-sm">
        <div>
          <dt className="text-xs font-semibold text-gris-600">Nombre</dt>
          <dd>{usuario.nombre}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-gris-600">Correo</dt>
          <dd className="break-all">{usuario.correo}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-gris-600">Rol</dt>
          <dd>{nombreRol(usuario.rol)}</dd>
        </div>
      </dl>

      <form onSubmit={(evento) => void enviar(evento)} className="flex max-w-md flex-col gap-4">
        <h2 className="text-lg font-bold">Cambiar contraseña</h2>
        <Campo
          etiqueta="Contraseña actual"
          type="password"
          autoComplete="current-password"
          value={actual}
          error={errores.actual}
          autoFocus={obligatorio}
          onChange={(evento) => setActual(evento.target.value)}
        />
        <Campo
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          value={nueva}
          error={errores.nueva}
          onChange={(evento) => setNueva(evento.target.value)}
        />
        <IndicadorFuerza tramos={fuerza.tramos} etiqueta={fuerza.etiqueta} insuficiente={fuerza.nivel === "insuficiente"} />
        <Campo
          etiqueta="Repetir contraseña nueva"
          type="password"
          autoComplete="new-password"
          value={repetir}
          error={errores.repetir}
          onChange={(evento) => setRepetir(evento.target.value)}
        />
        {error ? (
          <p className="text-sm font-semibold text-rojo-700" role="alert">
            {error}
          </p>
        ) : null}
        {exito ? (
          <p className="text-sm font-semibold text-marino-800" role="status">
            {exito}
          </p>
        ) : null}
        <Boton type="submit" variante="primario" disabled={guardando} className="self-start">
          {guardando ? "Guardando…" : "Cambiar contraseña"}
        </Boton>
      </form>
    </div>
  );
}

function IndicadorFuerza({
  tramos,
  etiqueta,
  insuficiente,
}: {
  tramos: 0 | 1 | 2 | 3 | 4;
  etiqueta: string;
  insuficiente: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((tramo) => (
          <span
            key={tramo}
            className={clases(
              "h-1.5 flex-1 rounded-pleno",
              tramo <= tramos ? (insuficiente ? "bg-rojo-600" : "bg-marino-900") : "bg-gris-200",
            )}
          />
        ))}
      </div>
      <p className="text-xs text-gris-600">
        Fortaleza: <span className="font-semibold text-marino-900">{etiqueta}</span>
      </p>
    </div>
  );
}

function nombreRol(rol: string): string {
  if (rol in ROLES_BASE) return ROLES_BASE[rol as keyof typeof ROLES_BASE].nombre;
  return rol;
}
