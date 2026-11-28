import type { FarmaciaPublica } from "@farmacia/shared";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FichaFarmacia } from "@/components/farmacias/FichaFarmacia";
import { MapaFicha } from "@/components/farmacias/MapaFicha";
import { EnlaceBoton } from "@/components/ui/Boton";
import { NOMBRE_SITIO } from "@/lib/config";
import { textoValor } from "@/lib/formato";
import { registrarError } from "@/lib/registro";
import { obtenerFarmacia } from "@/services/farmacia.service";

type Props = { params: Promise<{ codigo: string }> };

function descripcion(farmacia: FarmaciaPublica): string {
  const observado = farmacia.caracteristicas
    .map((c) => `${c.nombre}: ${textoValor(c.valor).toLowerCase()}.`)
    .join(" ");
  const lugar = farmacia.direccion ? `${farmacia.direccion}.` : "Santa Cruz de la Sierra.";
  return `Farmacia ${farmacia.codigo}. ${lugar} ${observado}`.trim();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { codigo } = await params;
  const farmacia = await obtenerFarmacia(codigo).catch(registrarError);
  if (!farmacia) return { title: "Farmacia no disponible", robots: { index: false } };

  const titulo = farmacia.nombre
    ? `${farmacia.nombre} (${farmacia.codigo})`
    : `Farmacia ${farmacia.codigo}`;
  const texto = descripcion(farmacia);
  const ruta = `/farmacias/${encodeURIComponent(farmacia.codigo)}`;

  return {
    title: titulo,
    description: texto,
    alternates: { canonical: ruta },
    openGraph: {
      type: "website",
      locale: "es_BO",
      siteName: NOMBRE_SITIO,
      title: titulo,
      description: texto,
      url: ruta,
    },
    twitter: { card: "summary", title: titulo, description: texto },
  };
}

export default async function PaginaFarmacia({ params }: Props) {
  await connection();
  const { codigo } = await params;
  const farmacia = await obtenerFarmacia(codigo);
  if (!farmacia) notFound();

  return (
    <div className="mx-auto max-w-pagina px-4 py-6 sm:px-6 lg:py-10">
      <EnlaceBoton
        href={`/?f=${encodeURIComponent(farmacia.codigo)}`}
        variante="fantasma"
        className="-ml-4 mb-4"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Ver en el mapa completo
      </EnlaceBoton>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div className="min-w-0">
          <FichaFarmacia farmacia={farmacia} nivelTitulo="h1" />
        </div>
        <div className="min-w-0">
          <MapaFicha
            codigo={farmacia.codigo}
            nombre={farmacia.nombre}
            latitud={farmacia.latitud}
            longitud={farmacia.longitud}
            color={farmacia.nivelRiesgo?.color ?? null}
          />
        </div>
      </div>
    </div>
  );
}
