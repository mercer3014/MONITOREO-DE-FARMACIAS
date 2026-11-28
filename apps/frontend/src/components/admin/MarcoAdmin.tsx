"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, SignOut, X } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Boton } from "@/components/ui/Boton";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { Isotipo } from "@/components/sitio/Marca";
import { useConsultaMedia } from "@/hooks/useConsultaMedia";
import { useSesion } from "@/hooks/admin/useSesion";
import { clases } from "@/lib/clases";
import { NOMBRE_SITIO } from "@/lib/config";
import { ENLACES_PANEL, enlaceActivo } from "@/lib/menu-panel";

export function MarcoAdmin({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { estado, salir, puede } = useSesion();
  const [cajonEn, setCajonEn] = useState<string | null>(null);
  const escritorio = useConsultaMedia("(min-width: 768px)");
  const cajonAbierto = cajonEn === ruta && !escritorio;
  const tituloCajon = useId();
  const dialogo = useRef<HTMLDialogElement>(null);

  const debeCambiar = estado.fase === "autenticado" && estado.usuario.debeCambiarContrasena;
  const hrefs = ENLACES_PANEL.map((enlace) => enlace.href);
  const visibles =
    estado.fase === "autenticado"
      ? ENLACES_PANEL.filter((enlace) => {
          if (debeCambiar) return enlace.href === "/admin/mi-cuenta";
          return enlace.permiso === null || puede(enlace.permiso);
        })
      : [];

  useEffect(() => {
    const nodo = dialogo.current;
    if (!nodo) return;
    if (cajonAbierto && !nodo.open) nodo.showModal();
    if (!cajonAbierto && nodo.open) nodo.close();
  }, [cajonAbierto]);

  useEffect(() => {
    const nodo = dialogo.current;
    return () => {
      if (nodo?.open) nodo.close();
    };
  }, []);

  const forzarCuenta = debeCambiar && ruta !== "/admin/mi-cuenta";

  return (
    <div className="flex min-h-dvh flex-col bg-blanco md:flex-row">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-gris-200 bg-gris-050 px-4 py-6 md:flex lg:w-64">
        <Marca />
        <nav className="mt-8 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label="Panel administrativo">
          {estado.fase === "cargando" ? (
            <Esqueleto className="h-40" />
          ) : (
            visibles.map((enlace) => (
              <EnlaceNav
                key={enlace.href}
                href={enlace.href}
                etiqueta={enlace.etiqueta}
                icono={enlace.icono}
                activo={enlaceActivo(ruta, enlace.href, hrefs)}
              />
            ))
          )}
        </nav>
        <div className="mt-4 border-t border-gris-200 pt-4">
          {estado.fase === "autenticado" ? (
            <p className="mb-2 text-xs text-gris-600">
              <span className="block font-semibold text-marino-900">{estado.usuario.nombre}</span>
              {estado.usuario.correo}
            </p>
          ) : null}
          <Boton type="button" variante="secundario" className="w-full" onClick={() => void salir()}>
            Salir
          </Boton>
        </div>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="flex items-center justify-between gap-3 border-b border-gris-200 px-4 py-3 md:hidden">
          <Marca compacta />
          <Boton type="button" variante="secundario" onClick={() => setCajonEn(ruta)}>
            <List size={20} aria-hidden="true" />
            Menú
          </Boton>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {forzarCuenta ? <Esqueleto className="h-40" /> : children}
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex border-t border-gris-200 bg-blanco pb-[env(safe-area-inset-bottom)] md:hidden">
        <button
          type="button"
          onClick={() => setCajonEn(ruta)}
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-marino-900"
        >
          <List size={22} aria-hidden="true" />
          Menú
        </button>
        <button
          type="button"
          onClick={() => void salir()}
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-gris-600"
        >
          <SignOut size={22} aria-hidden="true" />
          Salir
        </button>
      </div>

      <dialog
        ref={dialogo}
        aria-labelledby={tituloCajon}
        onClose={() => setCajonEn(null)}
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) setCajonEn(null);
        }}
        className="dialogo fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(18rem,88vw)] max-w-none rounded-none border-0 bg-gris-050 p-0"
      >
        <div className="flex h-full flex-col px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <p id={tituloCajon} className="font-titular text-base font-extrabold">
              Menú
            </p>
            <Boton variante="fantasma" tamano="icono" onClick={() => setCajonEn(null)} aria-label="Cerrar menú">
              <X size={20} aria-hidden="true" />
            </Boton>
          </div>
          {estado.fase === "autenticado" ? (
            <p className="mt-2 text-xs text-gris-600">
              <span className="block font-semibold text-marino-900">{estado.usuario.nombre}</span>
              {estado.usuario.correo}
            </p>
          ) : null}
          <nav className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto" aria-label="Panel administrativo">
            {visibles.map((enlace) => (
              <EnlaceNav
                key={enlace.href}
                href={enlace.href}
                etiqueta={enlace.etiqueta}
                icono={enlace.icono}
                activo={enlaceActivo(ruta, enlace.href, hrefs)}
                alElegir={() => setCajonEn(null)}
              />
            ))}
          </nav>
          <Boton type="button" variante="secundario" className="mt-4 w-full" onClick={() => void salir()}>
            Salir
          </Boton>
        </div>
      </dialog>
    </div>
  );
}

function Marca({ compacta = false }: { compacta?: boolean }) {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center gap-2 rounded-control"
      aria-label={`${NOMBRE_SITIO}: volver al sitio público`}
    >
      <Isotipo tamano={compacta ? 28 : 32} />
      <span className="font-titular text-base font-extrabold leading-tight">{NOMBRE_SITIO}</span>
    </Link>
  );
}

function EnlaceNav({
  href,
  etiqueta,
  icono: Icono,
  activo,
  alElegir,
}: {
  href: string;
  etiqueta: string;
  icono: (typeof ENLACES_PANEL)[number]["icono"];
  activo: boolean;
  alElegir?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={alElegir}
      aria-current={activo ? "page" : undefined}
      className={clases(
        "flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold",
        activo ? "bg-marino-900 text-blanco" : "text-marino-900 hover:bg-gris-100",
      )}
    >
      <Icono size={20} weight={activo ? "fill" : "regular"} aria-hidden="true" />
      {etiqueta}
    </Link>
  );
}
