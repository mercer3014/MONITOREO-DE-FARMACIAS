import type { FarmaciaPublica, ValorCampo } from "@farmacia/shared";
import { ArrowSquareOut, NavigationArrow } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { EnlaceExterno } from "@/components/ui/Boton";
import { Insignia } from "@/components/ui/Insignia";
import {
  SIN_NOMBRE,
  colorSeguro,
  enlaceComoLlegar,
  enlaceGoogleMaps,
  fechaCorta,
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

function InformacionAdicional({ campos }: { campos: ValorCampo[] | undefined }) {
  if (!campos || campos.length === 0) return null;
  return (
    <section aria-label="Información adicional">
      <h3 className="mb-1 text-lg font-bold">Información adicional</h3>
      <dl className="border-t border-gris-200">
        {campos.map((campo) => (
          <div key={campo.codigo} className="border-b border-gris-200 py-2.5">
            <dt className="text-sm">{campo.etiqueta}</dt>
            <dd className="mt-1 text-sm break-words whitespace-pre-wrap">
              <ValorPublico campo={campo} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ValorPublico({ campo }: { campo: ValorCampo }) {
  if (campo.tipo === "telefono") {
    const destino = campo.valor.replace(/[^\d+]/g, "");
    return (
      <a href={`tel:${destino}`} className="enlace-texto inline-flex min-h-11 items-center">
        {campo.valor}
      </a>
    );
  }
  if (campo.tipo === "url") {
    const href = enlaceHttp(campo.valor);
    if (!href) return campo.valor;
    return (
      <a
        href={href}
        className="enlace-texto inline-flex min-h-11 items-center break-all"
        target="_blank"
        rel="noopener noreferrer"
      >
        {campo.valor}
        <span className="sr-only"> (se abre en una pestaña nueva)</span>
      </a>
    );
  }
  if (campo.tipo === "si_no") {
    if (campo.valor === "si") return "Sí";
    if (campo.valor === "no") return "No";
    return campo.valor;
  }
  if (campo.tipo === "fecha") return <span className="tabular-nums">{fechaCorta(campo.valor)}</span>;
  return campo.valor;
}

function enlaceHttp(valor: string): string | null {
  try {
    const url = new URL(valor);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    return null;
  } catch {
    return null;
  }
}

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

      <InformacionAdicional campos={farmacia.campos} />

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
