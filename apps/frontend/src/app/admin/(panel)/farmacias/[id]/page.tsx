import type { Metadata } from "next";
import { PaginaEditarFarmacia } from "@/components/admin/PaginaEditarFarmacia";

export const metadata: Metadata = {
  title: "Editar farmacia",
};

export default async function PaginaEditar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaginaEditarFarmacia id={id} />;
}