import Link from "next/link";
import type { FarmaciaCercana } from "@/services/admin/farmacia.service";
import { nombreVisible, textoCoordenadas } from "@/lib/formato";
import { Tarjeta } from "@/components/ui/Tarjeta";

type Props = {
  cercanas: FarmaciaCercana[];
  fueraDeBolivia?: boolean;
};

export function AvisoCercanas({ cercanas, fueraDeBolivia }: Props) {
  if (!fueraDeBolivia && cercanas.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {fueraDeBolivia ? (
        <Tarjeta tono="suave" className="border-rojo-600 bg-rojo-050 px-4 py-3">
          <p className="text-sm font-semibold text-rojo-800">
            El punto queda fuera del recuadro aproximado de Bolivia. Revisa antes de guardar.
          </p>
        </Tarjeta>
      ) : null}
      {cercanas.length > 0 ? (
        <Tarjeta tono="suave" className="px-4 py-3">
          <p className="text-sm font-semibold text-marino-900">
            Hay farmacias muy cerca (posible duplicado)
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {cercanas.map((c) => (
              <li key={c.codigo} className="text-sm text-gris-700">
                <Link
                  href={`/farmacias/${c.codigo}`}
                  className="font-semibold text-rojo-600 underline-offset-2 hover:underline"
                >
                  {c.codigo}
                </Link>
                {" · "}
                {nombreVisible(c.nombre)}
                {" · "}
                <span className="tabular-nums">{Math.round(c.distanciaMetros)} m</span>
                <span className="sr-only">
                  {", coordenadas "}
                  {textoCoordenadas(c.latitud, c.longitud)}
                </span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      ) : null}
    </div>
  );
}