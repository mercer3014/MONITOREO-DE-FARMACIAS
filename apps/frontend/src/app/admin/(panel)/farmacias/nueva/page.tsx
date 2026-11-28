import type { Metadata } from "next";
import { PaginaFormularioFarmacia } from "@/components/admin/PaginaFormularioFarmacia";

export const metadata: Metadata = {
  title: "Marcar farmacia",
};

export default function PaginaNuevaFarmacia() {
  return <PaginaFormularioFarmacia titulo="Marcar farmacia" />;
}