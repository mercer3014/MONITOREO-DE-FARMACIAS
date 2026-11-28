import type { CookieOptions, Response } from 'express';

export const COOKIE_ACCESO = 'fm_acceso';
export const COOKIE_RENOVAR = 'fm_renovar';

export const DURACION_ACCESO_MS = 15 * 60 * 1000;
export const DURACION_RENOVACION_MS = 7 * 24 * 60 * 60 * 1000;
export const DURACION_ACCESO_JWT = '15m' as const;

function base(produccion: boolean, path: string): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: produccion,
    path,
  };
}

export function opcionesAcceso(produccion: boolean): CookieOptions {
  return { ...base(produccion, '/'), maxAge: DURACION_ACCESO_MS };
}

export function opcionesRenovar(produccion: boolean): CookieOptions {
  return { ...base(produccion, '/api/v1/auth'), maxAge: DURACION_RENOVACION_MS };
}

export function escribirCookies(
  respuesta: Response,
  tokens: { acceso: string; renovar: string },
  produccion: boolean,
): void {
  respuesta.cookie(COOKIE_ACCESO, tokens.acceso, opcionesAcceso(produccion));
  respuesta.cookie(COOKIE_RENOVAR, tokens.renovar, opcionesRenovar(produccion));
}

export function borrarCookies(respuesta: Response, produccion: boolean): void {
  respuesta.clearCookie(COOKIE_ACCESO, base(produccion, '/'));
  respuesta.clearCookie(COOKIE_RENOVAR, base(produccion, '/api/v1/auth'));
}
