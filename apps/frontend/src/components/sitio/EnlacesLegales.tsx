import Link from "next/link";

const ENLACES = [
  { href: "/privacidad", texto: "Privacidad" },
  { href: "/terminos", texto: "Términos de uso" },
  { href: "/admin", texto: "Ingresar" },
] as const;

/** Enlaces discretos al pie del panel lateral y de la hoja inferior. */
export function EnlacesLegales() {
  return (
    <nav aria-label="Información del sitio">
      <ul className="flex flex-wrap gap-x-5">
        {ENLACES.map((enlace) => (
          <li key={enlace.href}>
            <Link
              href={enlace.href}
              className="inline-flex min-h-11 items-center rounded-control text-xs text-gris-600 underline decoration-gris-300 underline-offset-4 hover:text-marino-900 hover:decoration-marino-900"
            >
              {enlace.texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
