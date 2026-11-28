import type { Metadata } from "next";
import { PanelResumen } from "@/components/admin/PanelResumen";

export const metadata: Metadata = {
  title: "Resumen",
};

export default function PaginaResumenAdmin() {
  return <PanelResumen />;
}