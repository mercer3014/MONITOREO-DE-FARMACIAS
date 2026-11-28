import type { Metadata } from "next";
import { PaginaRoles } from "@/components/admin/PaginaRoles";

export const metadata: Metadata = { title: "Roles" };

export default function Pagina() {
  return <PaginaRoles />;
}
