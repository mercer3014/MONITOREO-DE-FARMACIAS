/**
 * Extracción de coordenadas desde texto libre: enlaces de Google Maps,
 * coordenadas decimales, grados-minutos-segundos y URIs geo:.
 * Se usa en el navegador (vista previa del formulario) y en el backend (validación final).
 */

export type OrigenCoordenada =
  | 'texto_decimal'
  | 'texto_dms'
  | 'uri_geo'
  | 'url_pin'
  | 'url_consulta'
  | 'url_centro';

export type ResultadoCoordenadas =
  | {
      ok: true;
      latitud: number;
      longitud: number;
      origen: OrigenCoordenada;
      fueraDeBolivia: boolean;
    }
  | { ok: false; motivo: 'requiere_resolucion'; url: string }
  | { ok: false; motivo: 'no_reconocido' | 'fuera_de_rango'; mensaje: string };

/** Caja aproximada de Bolivia, con margen, para advertir puntos sospechosos. */
export const LIMITES_BOLIVIA = { latMin: -23.2, latMax: -9.4, lngMin: -69.9, lngMax: -57.2 } as const;

/** Hosts de enlaces cortos que solo el servidor puede resolver siguiendo redirecciones. */
export const HOSTS_ENLACE_CORTO = ['maps.app.goo.gl', 'goo.gl', 'g.co'] as const;

const NUM = String.raw`[-+]?\d{1,3}(?:\.\d+)?`;
/** En texto libre se exigen al menos 3 decimales para no confundir fechas u horas con coordenadas. */
const NUM_PRECISO = String.raw`[-+]?\d{1,3}\.\d{3,}`;
const PAR_DECIMAL = new RegExp(String.raw`(${NUM})\s*[,;\s]\s*(${NUM})`);
const PAR_PRECISO = new RegExp(String.raw`(${NUM_PRECISO})\s*[,;\s]\s*(${NUM_PRECISO})`);

export function dentroDeBolivia(lat: number, lng: number): boolean {
  const b = LIMITES_BOLIVIA;
  return lat >= b.latMin && lat <= b.latMax && lng >= b.lngMin && lng <= b.lngMax;
}

function construir(lat: number, lng: number, origen: OrigenCoordenada): ResultadoCoordenadas {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return { ok: false, motivo: 'fuera_de_rango', mensaje: 'La latitud o la longitud están fuera de rango.' };
  }
  const redondear = (n: number) => Math.round(n * 1e7) / 1e7;
  return {
    ok: true,
    latitud: redondear(lat),
    longitud: redondear(lng),
    origen,
    fueraDeBolivia: !dentroDeBolivia(lat, lng),
  };
}

function parDecimal(texto: string): [number, number] | null {
  const m = PAR_DECIMAL.exec(texto);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function esHostGoogle(host: string): boolean {
  return /(^|\.)google\.[a-z.]{2,6}$/i.test(host);
}

export function esEnlaceCorto(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  if (host === 'goo.gl') return url.pathname.startsWith('/maps');
  return (HOSTS_ENLACE_CORTO as readonly string[]).includes(host);
}

function desdeUrl(url: URL): ResultadoCoordenadas | null {
  // 1. Pin exacto del lugar: ...!3d-17.83!4d-63.12
  const pin = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(decodeURIComponent(url.href));
  if (pin) return construir(Number(pin[1]), Number(pin[2]), 'url_pin');

  // 2. Parámetros de consulta con "lat,lng"
  for (const clave of ['q', 'query', 'll', 'sll', 'destination', 'daddr', 'center', 'saddr']) {
    const valor = url.searchParams.get(clave);
    if (!valor) continue;
    const par = parDecimal(valor.trim());
    if (par && new RegExp(String.raw`^\s*${NUM}\s*,\s*${NUM}\s*$`).test(valor)) {
      return construir(par[0], par[1], 'url_consulta');
    }
  }

  // 3. Centro de la vista: /@-17.83,-63.12,17z
  const centro = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(url.pathname);
  if (centro) return construir(Number(centro[1]), Number(centro[2]), 'url_centro');

  return null;
}

/** Grados-minutos-segundos: 17°50'23.1"S 63°07'17.6"W (también con S/W delante). */
function desdeDms(texto: string): ResultadoCoordenadas | null {
  const parte = String.raw`([NSEWO])?\s*(\d{1,3})\s*[°º]\s*(\d{1,2})?\s*['′]?\s*(\d{1,2}(?:[.,]\d+)?)?\s*(?:["″]|'')?\s*([NSEWO])?`;
  const re = new RegExp(`${parte}[\\s,;]+${parte}`, 'i');
  const m = re.exec(texto);
  if (!m) return null;
  const valor = (g: number, mi?: string, s?: string, h1?: string, h2?: string) => {
    const hemisferio = (h1 ?? h2 ?? '').toUpperCase();
    const v = g + Number(mi ?? 0) / 60 + Number((s ?? '0').replace(',', '.')) / 3600;
    return ['S', 'W', 'O'].includes(hemisferio) ? -v : v;
  };
  const hem1 = (m[1] ?? m[5] ?? '').toUpperCase();
  const hem2 = (m[6] ?? m[10] ?? '').toUpperCase();
  if (!hem1 || !hem2) return null;
  let a = valor(Number(m[2]), m[3], m[4], m[1], m[5]);
  let b = valor(Number(m[7]), m[8], m[9], m[6], m[10]);
  // Si el primero es la longitud (E/W), se invierte el orden.
  if (['E', 'W', 'O'].includes(hem1) && ['N', 'S'].includes(hem2)) [a, b] = [b, a];
  return construir(a, b, 'texto_dms');
}

/** Extrae una coordenada de cualquier texto pegado por el usuario. */
export function extraerCoordenadas(entrada: string): ResultadoCoordenadas {
  const texto = (entrada ?? '').trim();
  if (!texto) return { ok: false, motivo: 'no_reconocido', mensaje: 'Pega un enlace o una coordenada.' };
  if (texto.length > 2048) return { ok: false, motivo: 'no_reconocido', mensaje: 'El texto es demasiado largo.' };

  const geo = /geo:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i.exec(texto);
  if (geo) return construir(Number(geo[1]), Number(geo[2]), 'uri_geo');

  const urlTexto = /https?:\/\/[^\s<>"]+/i.exec(texto)?.[0];
  if (urlTexto) {
    let url: URL | null = null;
    try {
      url = new URL(urlTexto);
    } catch {
      url = null;
    }
    if (url) {
      if (esEnlaceCorto(url)) return { ok: false, motivo: 'requiere_resolucion', url: url.href };
      if (esHostGoogle(url.hostname)) {
        const r = desdeUrl(url);
        if (r) return r;
        return {
          ok: false,
          motivo: 'no_reconocido',
          mensaje: 'El enlace de Google Maps no trae coordenadas. Abre el lugar y copia el enlace del pin.',
        };
      }
    }
  }

  const dms = desdeDms(texto);
  if (dms) return dms;

  const libre = PAR_PRECISO.exec(texto.replace(/https?:\/\/\S+/g, ' '));
  if (libre) return construir(Number(libre[1]), Number(libre[2]), 'texto_decimal');

  return { ok: false, motivo: 'no_reconocido', mensaje: 'No se encontró una coordenada en el texto.' };
}
