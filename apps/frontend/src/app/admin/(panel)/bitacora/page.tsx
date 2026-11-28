import type { Metadata } from "next";
import { PaginaBitacora } from "@/components/admin/PaginaBitacora";

export const metadata: Metadata = { title: "Bitácora" };

export default function Pagina() {
  return <PaginaBitacora />;
}
