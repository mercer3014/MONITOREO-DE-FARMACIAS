import type { Metadata } from "next";
import { PaginaCampos } from "@/components/admin/PaginaCampos";

export const metadata: Metadata = { title: "Campos adicionales" };

export default function Pagina() {
  return <PaginaCampos />;
}
