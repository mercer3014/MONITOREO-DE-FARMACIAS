import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COOKIE_ACCESO = "fm_acceso";
const RUTA_SESION = "/admin/iniciar-sesion";

export function proxy(solicitud: NextRequest) {
  const { pathname, search } = solicitud.nextUrl;
  const tieneSesion = solicitud.cookies.has(COOKIE_ACCESO);

  if (pathname === RUTA_SESION || pathname.startsWith(`${RUTA_SESION}/`)) {
    if (tieneSesion) {
      return NextResponse.redirect(new URL("/admin", solicitud.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") && !tieneSesion) {
    const url = new URL(RUTA_SESION, solicitud.url);
    const destino = `${pathname}${search}`;
    url.searchParams.set("desde", destino);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
  ],
};