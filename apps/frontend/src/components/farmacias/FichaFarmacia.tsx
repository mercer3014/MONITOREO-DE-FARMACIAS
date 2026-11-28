import type { FarmaciaPublica } from "@farmacia/shared";
import { ArrowSquareOut, NavigationArrow } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { EnlaceExterno } from "@/components/ui/Boton";
import { Insignia } from "@/components/ui/Insignia";
import {
  SIN_NOMBRE,
  colorSeguro,
  enlaceComoLlegar,
  enlaceGoogleMaps,
  fechaLarga,
  nombreVisible,
  textoCoordenadas,
  textoValor,
} from "@/lib/formato";
import { BotonCompartir } from "./BotonCompartir";

type Props = {
  farmacia: FarmaciaPublica;
  /** «h1» en la página propia, «h2» dentro del mapa. */
  nivelTitulo?: "h1" | "h2";
  /** Muestra el enlace a la página propia (útil dentro del mapa). */
  enlazarFicha?: boolean;
};

const TONO = { Sí: "si", No: "no", "Sin dato": "sinDato" } as const;

export function FichaFarmacia({ farmacia, nivelTitulo: Titulo = "h2", enlazarFicha }: Props) {
  const nombre = nombreVisible(farmacia.nombre);
  const actualizado = fechaLarga(farmacia.actualizadoEn);
  const riesgo = farmacia.nivelRiesgo;

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Titulo
          className={
            Titulo === "h1" ? "text-titulo-2 font-extrabold" : "text-titulo-3 font-bold"
          }
        >
          {nombre}
        </Titulo>
        <p className="text-sm text-gris-600">
          Código <span className="font-semibold tabular-nums">{farmacia.codigo}</span>
        </p>
        {farmacia.direccion ? <p className="text-sm">{farmacia.direccion}</p> : null}
      </header>

      <div className="flex flex-wrap gap-2">
        <EnlaceExterno href={enlaceComoLlegar(farmacia)}>
          <NavigationArrow size={18} weight="fill" aria-hidden="true" />
          Cómo llegar
        </EnlaceExterno>
        <EnlaceExterno href={enlaceGoogleMaps(farmacia)} variante="secundario">
          <ArrowSquareOut size={18} aria-hidden="true" />
          Abrir en Google Maps
        </EnlaceExterno>
        <BotonCompartir codigo={farmacia.codigo} titulo={nombre === SIN_NOMBRE ? `Farmacia ${farmacia.codigo}` : nombre} />
      </div>

      <section aria-label="Lo observado">
        <h3 className="mb-1 text-lg font-bold">Lo observado</h3>
        <dl className="border-t border-gris-200">
          {farmacia.caracteristicas.map((c) => {
            const valor = textoValor(c.valor);
            return (
              <div
                key={c.codigo}
                className="flex items-center justify-between gap-3 border-b border-gris-200 py-2.5"
              >
                <dt className="min-w-0 text-sm">{c.nombre}</dt>
                <dd>
                  <Insignia tono={TONO[valor]}>{valor}</Insignia>
                </dd>
              </div>
            );
          })}
          <div className="flex items-center justify-between gap-3 border-b border-gris-200 py-2.5">
            <dt className="min-w-0 text-sm">Nivel de riesgo</dt>
            <dd>
              {riesgo ? (
                <Insignia tono="neutro">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-pleno border border-marino-900"
                    style={{ backgroundColor: colorSeguro(riesgo.color) ?? undefined }}
                  />
                  {riesgo.nombre}
                </Insignia>
              ) : (
                <Insignia tono="sinDato">Sin asignar</Insignia>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <dl className="grid gap-1 text-xs text-gris-600">
        <div className="flex flex-wrap gap-x-1.5">
          <dt>Coordenadas:</dt>
          <dd className="tabular-nums">
            {textoCoordenadas(farmacia.latitud, farmacia.longitud)}
          </dd>
        </div>
        {actualizado ? (
          <div className="flex flex-wrap gap-x-1.5">
            <dt>Registro actualizado:</dt>
            <dd>{actualizado}</dd>
          </div>
        ) : null}
      </dl>

      <p className="rounded-control bg-gris-100 p-3 text-xs text-marino-800">
        Figurar en el mapa no significa que la farmacia incumpla una norma ni que venda
        medicamentos de contrabando.
      </p>

      {enlazarFicha ? (
        <Link
          href={`/farmacias/${encodeURIComponent(farmacia.codigo)}`}
          className="enlace-texto inline-flex min-h-11 items-center self-start text-sm font-semibold"
        >
          Ver la ficha completa
        </Link>
      ) : null}
    </article>
  );
}
