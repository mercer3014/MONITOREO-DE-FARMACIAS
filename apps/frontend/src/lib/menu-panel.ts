import type { Icon } from "@phosphor-icons/react";
import {
  ChartBar,
  ClockCounterClockwise,
  House,
  PlusCircle,
  SlidersHorizontal,
  ShieldCheck,
  UserCircle,
  Users,
} from "@phosphor-icons/react";
import type { CodigoPermiso } from "@farmacia/shared";

export type EnlacePanel = {
  href: string;
  etiqueta: string;
  /** Null: visible para cualquier sesión. */
  permiso: CodigoPermiso | null;
  icono: Icon;
};

export const ENLACES_PANEL: readonly EnlacePanel[] = [
  { href: "/admin", etiqueta: "Resumen", permiso: "farmacias.ver", icono: House },
  { href: "/admin/farmacias", etiqueta: "Farmacias", permiso: "farmacias.ver", icono: ChartBar },
  {
    href: "/admin/farmacias/nueva",
    etiqueta: "Marcar farmacia",
    permiso: "farmacias.crear",
    icono: PlusCircle,
  },
  {
    href: "/admin/campos",
    etiqueta: "Campos adicionales",
    permiso: "campos.gestionar",
    icono: SlidersHorizontal,
  },
  { href: "/admin/usuarios", etiqueta: "Usuarios", permiso: "usuarios.ver", icono: Users },
  { href: "/admin/roles", etiqueta: "Roles", permiso: "roles.gestionar", icono: ShieldCheck },
  {
    href: "/admin/bitacora",
    etiqueta: "Bitácora",
    permiso: "bitacora.ver",
    icono: ClockCounterClockwise,
  },
  { href: "/admin/mi-cuenta", etiqueta: "Mi cuenta", permiso: null, icono: UserCircle },
];

/** El enlace más específico gana: «Marcar farmacia» no deja activo «Farmacias». */
export function enlaceActivo(ruta: string, href: string, hrefs: readonly string[]): boolean {
  if (href === "/admin") return ruta === "/admin";
  const coincide = ruta === href || ruta.startsWith(`${href}/`);
  if (!coincide) return false;
  return !hrefs.some(
    (otro) =>
      otro !== href &&
      otro.length > href.length &&
      (ruta === otro || ruta.startsWith(`${otro}/`)),
  );
}
