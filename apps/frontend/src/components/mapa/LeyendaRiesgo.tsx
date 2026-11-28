import { Insignia } from "@/components/ui/Insignia";
import { colorSeguro } from "@/lib/formato";
import type { NivelRiesgo } from "@/lib/tipos";
import { COLOR_NEUTRO } from "./tipos";

/** Los tres niveles previstos, por si el catálogo no responde. */
const NIVELES_PREVISTOS: NivelRiesgo[] = [
  { codigo: "rojo", nombre: "Riesgo alto", color: "#c1121f" },
  { codigo: "amarillo", nombre: "Riesgo medio", color: "#e0a100" },
  { codigo: "verde", nombre: "Riesgo bajo", color: "#2d6a4f" },
];

type Props = {
  niveles: NivelRiesgo[];
  /** Verdadero cuando al menos una farmacia ya tiene nivel. */
  enUso: boolean;
};

export function LeyendaRiesgo({ niveles, enUso }: Props) {
  const lista = niveles.length ? niveles : NIVELES_PREVISTOS;
  return (
    <section aria-label="Leyenda de niveles de riesgo" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Niveles de riesgo</h2>
        {enUso ? null : <Insignia tono="aviso">Próximamente</Insignia>}
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {lista.map((nivel) => (
          <li key={nivel.codigo} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3.5 shrink-0 rounded-pleno border border-marino-900"
              style={{ backgroundColor: colorSeguro(nivel.color) ?? undefined }}
            />
            {nivel.nombre}
          </li>
        ))}
        <li className="flex items-center gap-2">
          {/* Igual que en el mapa: azul claro con borde blanco y anillo tenue. */}
          <span
            aria-hidden="true"
            className="size-3.5 shrink-0 rounded-pleno border-2 border-blanco ring-1 ring-gris-400"
            style={{ backgroundColor: COLOR_NEUTRO }}
          />
          Sin nivel asignado
        </li>
      </ul>
      {enUso ? null : (
        <p className="text-xs text-gris-600">
          Todavía ninguna farmacia tiene nivel de riesgo. El equipo está definiendo los criterios.
        </p>
      )}
    </section>
  );
}
