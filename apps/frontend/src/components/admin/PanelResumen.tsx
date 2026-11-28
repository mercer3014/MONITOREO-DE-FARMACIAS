"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FarmaciaAdmin, ResumenAdmin } from "@farmacia/shared";
import { EnlaceBoton } from "@/components/ui/Boton";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { entero, fechaLarga, nombreVisible } from "@/lib/formato";
import { ETIQUETAS_ESTADO } from "@/lib/estados-farmacia";
import { Insignia } from "@/components/ui/Insignia";
import { RequierePermiso } from "@/components/admin/RequierePermiso";
import { useSesion } from "@/hooks/admin/useSesion";
import { listarFarmacias, obtenerResumen } from "@/services/admin/farmacia.service";

type Cifras = {
  resumen: ResumenAdmin;
  ultimas: FarmaciaAdmin[];
};

export function PanelResumen() {
  return (
    <RequierePermiso permiso="farmacias.ver">
      <Contenido />
    </RequierePermiso>
  );
}

function Contenido() {
  const { puede } = useSesion();
  const [cifras, setCifras] = useState<Cifras | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    async function cargar() {
      try {
        const [resumen, recientes] = await Promise.all([
          obtenerResumen(),
          listarFarmacias({ porPagina: 8, pagina: 1 }),
        ]);
        setCifras({ resumen, ultimas: recientes.datos });
      } catch {
        setError("No se pudo cargar el resumen. ¿Está el backend en marcha?");
      }
    }
    void cargar();
  }, []);

  if (error) {
    return <p className="text-sm font-semibold text-rojo-700">{error}</p>;
  }

  if (!cifras) {
    return <Esqueleto className="h-48" />;
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo-3 font-bold">Resumen</h1>
          <p className="text-sm text-gris-600">Panel de trabajo del relevamiento</p>
        </div>
        {puede("farmacias.crear") ? (
          <EnlaceBoton href="/admin/farmacias/nueva" variante="primario">
            Marcar farmacia
          </EnlaceBoton>
        ) : null}
      </header>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra titulo="Total" valor={cifras.resumen.total} />
        <Cifra titulo="Confirmadas" valor={cifras.resumen.porEstado.confirmada} />
        <Cifra titulo="Pendientes" valor={cifras.resumen.porEstado.pendiente_revision} />
        <Cifra titulo="Creadas en los últimos 7 días" valor={cifras.resumen.creadasUltimos7Dias} />
      </ul>

      <section>
        <h2 className="text-lg font-bold">Últimas añadidas</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {cifras.ultimas.map((f) => (
            <li key={f.id}>
              <Tarjeta className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  {puede("farmacias.editar") ? (
                    <Link
                      href={`/admin/farmacias/${f.id}`}
                      className="font-semibold text-rojo-600 underline-offset-2 hover:underline"
                    >
                      {f.codigo}
                    </Link>
                  ) : (
                    <span className="font-semibold">{f.codigo}</span>
                  )}
                  <p className="text-sm">{nombreVisible(f.nombre)}</p>
                  <p className="text-xs text-gris-600">{fechaLarga(f.creadoEn)}</p>
                </div>
                <Insignia tono={f.estado === "confirmada" ? "si" : "neutro"}>
                  {ETIQUETAS_ESTADO[f.estado]}
                </Insignia>
              </Tarjeta>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Cifra({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <li>
      <Tarjeta tono="suave" className="px-4 py-3">
        <p className="text-xs font-semibold text-gris-600">{titulo}</p>
        <p className="text-titulo-3 font-bold tabular-nums">{entero(valor)}</p>
      </Tarjeta>
    </li>
  );
}