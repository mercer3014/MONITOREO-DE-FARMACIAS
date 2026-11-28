import Link from "next/link";
import { NOMBRE_COMPLETO, NOMBRE_SITIO } from "@/lib/config";
import { Isotipo } from "./Marca";

/** Logo y nombre: es toda la cabecera del sitio. Lleva al mapa. */
export function EnlaceMarca({ tamano }: { tamano?: number }) {
  return (
    <Link
      href="/"
      aria-label={`${NOMBRE_COMPLETO}: ir al mapa`}
      className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-control"
    >
      <Isotipo tamano={tamano} />
      <span className="min-w-0 font-titular text-lg leading-[1.05] font-extrabold sm:text-[1.375rem]">
        {NOMBRE_SITIO}
      </span>
    </Link>
  );
}
