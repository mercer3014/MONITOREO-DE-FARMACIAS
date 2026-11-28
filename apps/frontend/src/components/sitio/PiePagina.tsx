import Link from "next/link";
import { INSTITUTO, NOMBRE_COMPLETO } from "@/lib/config";

const ENLACES = [
  { href: "/", texto: "Mapa" },
  { href: "/privacidad", texto: "Privacidad" },
  { href: "/terminos", texto: "Términos de uso" },
] as const;

export function PiePagina() {
  return (
    <footer className="sobre-marino bg-marino-900 text-blanco">
      <div className="mx-auto grid max-w-pagina gap-8 px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="max-w-[56ch]">
          <p className="font-titular text-titulo-3 font-bold">{NOMBRE_COMPLETO}</p>
          <p className="mt-2 text-sm text-gris-200">
            Proyecto del {INSTITUTO}. Que una farmacia aparezca en el mapa no implica
            incumplimiento ni relación con el contrabando.
          </p>
        </div>
        <nav aria-label="Pie de página">
          <ul className="grid gap-x-4 min-[400px]:grid-cols-2 md:grid-cols-1">
            {ENLACES.map((enlace) => (
              <li key={enlace.href}>
                <Link
                  href={enlace.href}
                  className="inline-flex min-h-11 items-center text-sm underline decoration-marino-600 underline-offset-4 hover:decoration-blanco"
                >
                  {enlace.texto}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
