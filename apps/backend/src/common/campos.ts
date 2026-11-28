import { TIPOS_CAMPO, type TipoCampo } from '@farmacia/shared';

const NUMERO = /^[+-]?(?:\d+(?:[.,]\d+)?|\.\d+)$/;
const TELEFONO = /^[0-9+\-() ]{6,20}$/;

export function esTipoCampo(valor: string): valor is TipoCampo {
  return (TIPOS_CAMPO as readonly string[]).includes(valor);
}

export function opcionesDe(valor: unknown): string[] | null {
  if (!Array.isArray(valor)) return null;
  const textos = valor.filter((item): item is string => typeof item === 'string');
  return textos.length > 0 ? textos : null;
}

export function valorCampoValido(tipo: TipoCampo, valor: string, opciones: readonly string[] | null): boolean {
  switch (tipo) {
    case 'texto':
    case 'texto_largo':
      return true;
    case 'numero':
      return NUMERO.test(valor);
    case 'si_no':
      return valor === 'si' || valor === 'no';
    case 'opcion':
      return opciones?.includes(valor) ?? false;
    case 'fecha':
      return esFecha(valor);
    case 'telefono':
      return TELEFONO.test(valor);
    case 'url':
      return esUrlHttp(valor);
    default:
      return false;
  }
}

function esFecha(valor: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!match) return false;
  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

function esUrlHttp(valor: string): boolean {
  try {
    const url = new URL(valor);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
