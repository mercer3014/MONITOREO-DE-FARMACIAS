"use client";

import type { ReactNode } from "react";
import type { CodigoPermiso } from "@farmacia/shared";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { useSesion } from "@/hooks/admin/useSesion";

type Props = {
  permiso: CodigoPermiso | readonly CodigoPermiso[];
  children: ReactNode;
};

export function RequierePermiso({ permiso, children }: Props) {
  const { estado } = useSesion();
  if (estado.fase === "cargando") return <Esqueleto className="h-40" />;
  if (estado.fase !== "autenticado") return null;
  const pedidos = Array.isArray(permiso) ? permiso : [permiso];
  const permitido = pedidos.some((codigo) => estado.usuario.permisos.includes(codigo));
  if (!permitido) {
    return (
      <EstadoVacio nivelTitulo="h1" titulo="No tienes permiso para ver esta sección" />
    );
  }
  return children;
}
