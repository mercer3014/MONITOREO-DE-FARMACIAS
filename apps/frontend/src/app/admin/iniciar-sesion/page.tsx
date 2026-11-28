import { Suspense } from "react";
import type { Metadata } from "next";
import { FormularioInicioSesion } from "@/components/admin/FormularioInicioSesion";
import { Esqueleto } from "@/components/ui/Esqueleto";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default function PaginaIniciarSesion() {
  return (
    <Suspense fallback={<Esqueleto className="mx-auto mt-20 h-40 max-w-sm" />}>
      <FormularioInicioSesion />
    </Suspense>
  );
}