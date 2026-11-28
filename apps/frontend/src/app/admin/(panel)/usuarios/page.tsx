import type { Metadata } from "next";
import { PaginaUsuarios } from "@/components/admin/PaginaUsuarios";

export const metadata: Metadata = { title: "Usuarios" };

export default function Pagina() {
  return <PaginaUsuarios />;
}
