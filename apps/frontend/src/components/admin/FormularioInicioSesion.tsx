"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { esquemaInicioSesion } from "@farmacia/shared";
import { EnvelopeSimple, LockKey } from "@phosphor-icons/react";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Isotipo } from "@/components/sitio/Marca";
import { NOMBRE_SITIO } from "@/lib/config";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { iniciarSesion } from "@/services/admin/auth.service";

export function FormularioInicioSesion() {
  const router = useRouter();
  const busqueda = useSearchParams();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState<string>();
  const [cargando, setCargando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setError(undefined);
    const validado = esquemaInicioSesion.safeParse({ correo, contrasena });
    if (!validado.success) {
      setError("Revisa el correo y la contraseña.");
      return;
    }
    setCargando(true);
    try {
      await iniciarSesion(validado.data);
      const destino = busqueda.get("desde") || "/admin";
      router.replace(destino.startsWith("/admin") ? destino : "/admin");
      router.refresh();
    } catch (e) {
      setError(
        e instanceof ErrorClienteApi
          ? e.error.mensaje
          : "No se pudo iniciar sesión. Intenta de nuevo.",
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-8 flex min-h-11 items-center justify-center gap-2"
          aria-label="Volver al sitio público"
        >
          <Isotipo />
          <span className="font-titular text-lg font-extrabold">{NOMBRE_SITIO}</span>
        </Link>
        <h1 className="text-titulo-3 font-bold">Iniciar sesión</h1>
        <p className="mt-2 text-sm text-gris-600">
          Panel para editores del relevamiento. Tras varios intentos fallidos la cuenta se bloquea 15
          minutos.
        </p>
        <form onSubmit={enviar} className="mt-6 flex flex-col gap-4">
          <Campo
            etiqueta="Correo"
            type="email"
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            icono={<EnvelopeSimple size={20} aria-hidden="true" />}
          />
          <Campo
            etiqueta="Contraseña"
            type="password"
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            icono={<LockKey size={20} aria-hidden="true" />}
          />
          {error ? (
            <p className="text-sm font-semibold text-rojo-700" role="alert">
              {error}
            </p>
          ) : null}
          <Boton type="submit" variante="primario" className="w-full" disabled={cargando}>
            {cargando ? "Entrando…" : "Entrar"}
          </Boton>
        </form>
      </div>
    </main>
  );
}