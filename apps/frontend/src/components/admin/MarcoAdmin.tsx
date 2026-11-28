"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartBar, House, PlusCircle, SignOut } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Boton } from "@/components/ui/Boton";
import { Isotipo } from "@/components/sitio/Marca";
import { NOMBRE_SITIO } from "@/lib/config";
import { clases } from "@/lib/clases";
import { useSesion } from "@/hooks/admin/useSesion";

const ENLACES = [
  { href: "/admin", etiqueta: "Resumen", icono: House },
  { href: "/admin/farmacias", etiqueta: "Farmacias", icono: ChartBar },
  { href: "/admin/farmacias/nueva", etiqueta: "Nueva", icono: PlusCircle },
] as const;

export function MarcoAdmin({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { estado, salir } = useSesion();

  return (
    <div className="flex min-h-dvh flex-col bg-blanco md:flex-row">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-gris-200 bg-gris-050 px-4 py-6 md:flex lg:w-60">
        <Link
          href="/"
          className="mb-8 flex min-h-11 items-center gap-2 rounded-control"
          aria-label={`${NOMBRE_SITIO}: volver al sitio público`}
        >
          <Isotipo tamano={32} />
          <span className="font-titular text-base font-extrabold leading-tight">{NOMBRE_SITIO}</span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Panel administrativo">
          {ENLACES.map(({ href, etiqueta, icono: Icono }) => {
            const activo = href === "/admin" ? ruta === href : ruta.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={clases(
                  "flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold",
                  activo
                    ? "bg-marino-900 text-blanco"
                    : "text-marino-900 hover:bg-gris-100",
                )}
              >
                <Icono size={20} weight={activo ? "fill" : "regular"} aria-hidden="true" />
                {etiqueta}
              </Link>
            );
          })}
        </nav>
        <PieSesion estado={estado} alSalir={() => void salir()} />
      </aside>

      <div className="flex min-h-0 flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="border-b border-gris-200 px-4 py-3 md:hidden">
          <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Volver al sitio público">
            <Isotipo tamano={28} />
            <span className="font-titular text-base font-extrabold">{NOMBRE_SITIO}</span>
          </Link>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-gris-200 bg-blanco pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Navegación del panel"
      >
        {ENLACES.map(({ href, etiqueta, icono: Icono }) => {
          const activo = href === "/admin" ? ruta === href : ruta.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={clases(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold",
                activo ? "text-rojo-600" : "text-gris-600",
              )}
            >
              <Icono size={22} weight={activo ? "fill" : "regular"} aria-hidden="true" />
              {etiqueta}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => void salir()}
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-gris-600"
        >
          <SignOut size={22} aria-hidden="true" />
          Salir
        </button>
      </nav>
    </div>
  );
}

function PieSesion({
  estado,
  alSalir,
}: {
  estado: ReturnType<typeof useSesion>["estado"];
  alSalir: () => void;
}) {
  return (
    <div className="mt-4 border-t border-gris-200 pt-4">
      {estado.fase === "autenticado" ? (
        <p className="mb-2 text-xs text-gris-600">
          <span className="block font-semibold text-marino-900">{estado.usuario.nombre}</span>
          {estado.usuario.correo}
        </p>
      ) : null}
      <Boton type="button" variante="secundario" className="w-full" onClick={alSalir}>
        Cerrar sesión
      </Boton>
    </div>
  );
}