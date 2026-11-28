import type { Metadata } from "next";
import { PaginaMiCuenta } from "@/components/admin/PaginaMiCuenta";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function Pagina() {
  return <PaginaMiCuenta />;
}
