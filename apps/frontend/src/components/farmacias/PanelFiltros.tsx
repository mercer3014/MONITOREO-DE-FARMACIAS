"use client";

import type { FeatureFarmacia } from "@farmacia/shared";
import { Boton } from "@/components/ui/Boton";
import { GrupoOpciones } from "@/components/ui/GrupoOpciones";
import { claveValor, filtrar, type FiltroValor, type Filtros } from "@/lib/filtros";
import type { CaracteristicaCatalogo } from "@/lib/tipos";

type Props = {
  farmacias: FeatureFarmacia[];
  caracteristicas: CaracteristicaCatalogo[];
  texto: string;
  filtros: Filtros;
  alCambiar: (filtros: Filtros) => void;
};

export function PanelFiltros({ farmacias, caracteristicas, texto, filtros, alCambiar }: Props) {
  const hayActivos = Object.values(filtros).some((v) => v !== "todas");

  return (
    <div className="flex flex-col gap-5">
      {caracteristicas.map((c) => {
        // Cuántas quedarían con cada opción, respetando los demás filtros.
        const base = filtrar(farmacias, texto, { ...filtros, [c.codigo]: "todas" });
        const conteo = { si: 0, no: 0, sinDato: 0 };
        for (const f of base) conteo[claveValor(f, c.codigo)] += 1;
        return (
          <GrupoOpciones<FiltroValor>
            key={c.codigo}
            leyenda={c.nombre}
            valor={filtros[c.codigo] ?? "todas"}
            alCambiar={(valor) => alCambiar({ ...filtros, [c.codigo]: valor })}
            opciones={[
              { valor: "todas", etiqueta: "Todas", conteo: base.length },
              { valor: "si", etiqueta: "Sí", conteo: conteo.si },
              { valor: "no", etiqueta: "No", conteo: conteo.no },
              { valor: "sinDato", etiqueta: "Sin dato", conteo: conteo.sinDato },
            ]}
          />
        );
      })}
      <p className="text-xs text-gris-600">
        «Sin dato» quiere decir que nadie lo anotó. No equivale a «No».
      </p>
      <Boton
        variante="secundario"
        onClick={() => alCambiar({})}
        disabled={!hayActivos}
        className="self-start"
      >
        Quitar los filtros
      </Boton>
    </div>
  );
}
