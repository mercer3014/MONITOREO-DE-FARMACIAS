"use client";

import { useEffect, useState } from "react";
import type { FarmaciaAdmin } from "@farmacia/shared";
import { FormularioFarmacia } from "@/components/admin/FormularioFarmacia";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import type { CaracteristicaCatalogo } from "@/lib/tipos";
import { obtenerCatalogos } from "@/services/admin/catalogo.service";
import { obtenerFarmacia } from "@/services/admin/farmacia.service";

export function PaginaEditarFarmacia({ id }: { id: string }) {
  const [catalogo, setCatalogo] = useState<CaracteristicaCatalogo[] | null>(null);
  const [farmacia, setFarmacia] = useState<FarmaciaAdmin | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    Promise.all([obtenerCatalogos(), obtenerFarmacia(id)])
      .then(([cat, far]) => {
        setCatalogo(cat.caracteristicas);
        setFarmacia(far);
      })
      .catch(() => setError("No se pudo cargar la farmacia."));
  }, [id]);

  return (
    <RequierePermiso permiso="farmacias.editar">
    <div>
      <h1 className="text-titulo-3 font-bold">
        {farmacia ? `Editar ${farmacia.codigo}` : "Editar farmacia"}
      </h1>
      <div className="mt-6">
        {error ? (
          <p className="text-sm font-semibold text-rojo-700">{error}</p>
        ) : catalogo && farmacia ? (
          <FormularioFarmacia key={farmacia.id} catalogo={catalogo} farmacia={farmacia} />
        ) : (
          <Esqueleto className="h-64" />
        )}
      </div>
    </div>
    </RequierePermiso>
  );
}