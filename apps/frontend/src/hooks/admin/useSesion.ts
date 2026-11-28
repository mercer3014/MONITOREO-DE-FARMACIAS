"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cerrarSesion, usuarioActual, type UsuarioPanel } from "@/services/admin/auth.service";
import { ErrorClienteApi } from "@/lib/cliente-navegador";

type EstadoSesion =
  | { fase: "cargando" }
  | { fase: "autenticado"; usuario: UsuarioPanel }
  | { fase: "anonimo" };

export function useSesion() {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoSesion>({ fase: "cargando" });

  useEffect(() => {
    let activo = true;
    usuarioActual()
      .then(({ usuario }) => {
        if (activo) setEstado({ fase: "autenticado", usuario });
      })
      .catch((error) => {
        if (!activo) return;
        if (error instanceof ErrorClienteApi && error.error.estado === 401) {
          setEstado({ fase: "anonimo" });
          return;
        }
        setEstado({ fase: "anonimo" });
      });
    return () => {
      activo = false;
    };
  }, []);

  const recargar = useCallback(async () => {
    try {
      const { usuario } = await usuarioActual();
      setEstado({ fase: "autenticado", usuario });
    } catch {
      setEstado({ fase: "anonimo" });
    }
  }, []);

  const salir = useCallback(async () => {
    try {
      await cerrarSesion();
    } finally {
      setEstado({ fase: "anonimo" });
      router.push("/admin/iniciar-sesion");
      router.refresh();
    }
  }, [router]);

  return { estado, recargar, salir };
}