import type { Metadata } from "next";
import { ListaFarmaciasAdmin } from "@/components/admin/ListaFarmaciasAdmin";

export const metadata: Metadata = {
  title: "Farmacias",
};

export default function PaginaListaFarmacias() {
  return <ListaFarmaciasAdmin />;
}