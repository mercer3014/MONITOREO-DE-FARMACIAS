"use client";

import { useEffect, useState } from "react";
import { FormularioFarmacia } from "@/components/admin/FormularioFarmacia";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import type { CaracteristicaCatalogo } from "@/lib/tipos";
import { obtenerCatalogos } from "@/services/admin/catalogo.service";

export function PaginaFormularioFarmacia({ titulo }: { titulo: string }) {
  const [catalogo, setCatalogo] = useState<CaracteristicaCatalogo[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    obtenerCatalogos()
      .then((c) => setCatalogo(c.caracteristicas))
      .catch(() => setError("No se pudieron cargar los catálogos."));
  }, []);

  return (
    <RequierePermiso permiso="farmacias.crear">
    <div>
      <h1 className="text-titulo-3 font-bold">{titulo}</h1>
      <p className="mt-1 max-w-lectura text-sm text-gris-600">
        Pega un enlace de Google Maps o una coordenada para ubicar el punto en el mapa.
      </p>
      <div className="mt-6">
        {error ? (
          <p className="text-sm font-semibold text-rojo-700">{error}</p>
        ) : catalogo ? (
          <FormularioFarmacia catalogo={catalogo} />
        ) : (
          <Esqueleto className="h-64" />
        )}
      </div>
    </div>
    </RequierePermiso>
  );
}