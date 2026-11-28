"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CodigoPermiso, SesionUsuario } from "@farmacia/shared";
import { cerrarSesion, usuarioActual } from "@/services/admin/auth.service";

type EstadoSesion =
  | { fase: "cargando" }
  | { fase: "autenticado"; usuario: SesionUsuario }
  | { fase: "anonimo" };

type ContextoSesion = {
  estado: EstadoSesion;
  recargar: () => Promise<void>;
  salir: () => Promise<void>;
  puede: (permiso: CodigoPermiso) => boolean;
};

const Contexto = createContext<ContextoSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const router = useRouter();
  const ruta = usePathname();
  const [estado, setEstado] = useState<EstadoSesion>({ fase: "cargando" });

  const recargar = useCallback(async () => {
    try {
      const usuario = await usuarioActual();
      setEstado({ fase: "autenticado", usuario });
    } catch {
      setEstado({ fase: "anonimo" });
    }
  }, []);

  useEffect(() => {
    let activo = true;
    usuarioActual()
      .then((usuario) => {
        if (activo) setEstado({ fase: "autenticado", usuario });
      })
      .catch(() => {
        if (activo) setEstado({ fase: "anonimo" });
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (estado.fase !== "autenticado") return;
    if (estado.usuario.debeCambiarContrasena && ruta !== "/admin/mi-cuenta") {
      router.replace("/admin/mi-cuenta");
    }
  }, [estado, ruta, router]);

  const salir = useCallback(async () => {
    try {
      await cerrarSesion();
    } finally {
      setEstado({ fase: "anonimo" });
      router.push("/admin/iniciar-sesion");
      router.refresh();
    }
  }, [router]);

  const puede = useCallback(
    (permiso: CodigoPermiso) =>
      estado.fase === "autenticado" && estado.usuario.permisos.includes(permiso),
    [estado],
  );

  const valor = useMemo(
    () => ({ estado, recargar, salir, puede }),
    [estado, recargar, salir, puede],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSesion(): ContextoSesion {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useSesion debe usarse dentro del panel.");
  return contexto;
}
