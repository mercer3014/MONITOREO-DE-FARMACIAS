import { lookup } from 'node:dns/promises';
import { Injectable, Logger } from '@nestjs/common';
import { extraerCoordenadas, type ResultadoCoordenadas } from '@farmacia/shared';
import type { FarmaciaCercana } from '../models/farmacia.model.js';
import { FarmaciaRepository } from '../repositories/farmacia.repository.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';

/** Lista cerrada. Un subdominio que no esté escrito aquí no se consulta. */
const HOSTS_PERMITIDOS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'g.co',
  'google.com',
  'www.google.com',
  'maps.google.com',
  'google.com.bo',
  'www.google.com.bo',
  'maps.google.com.bo',
]);
const MAX_SALTOS = 5;
const TIMEOUT_MS = 5_000;
const MAX_CUERPO = 1_048_576;
const URL_EN_TEXTO = /https?:\/\/[^\s<>"]+/i;

export interface ResolucionUbicacion {
  latitud: number;
  longitud: number;
  origen: Extract<ResultadoCoordenadas, { ok: true }>['origen'];
  fueraDeBolivia: boolean;
  urlResuelta: string | null;
  cercanas: FarmaciaCercana[];
}

type FetchLike = typeof fetch;

/**
 * Resuelve coordenadas y, si hace falta, sigue redirecciones https
 * solo hacia hosts de Google Maps. Cualquier otro destino se rechaza
 * antes de pedirlo (SSRF).
 */
@Injectable()
export class UbicacionService {
  private readonly logger = new Logger(UbicacionService.name);

  constructor(private readonly farmacias: FarmaciaRepository) {}

  async resolver(texto: string, fetchImpl: FetchLike = fetch): Promise<ResolucionUbicacion> {
    const url = primeraUrl(texto);
    if (url) this.validarUrl(url);
    const extraido = extraerCoordenadas(texto);
    if (extraido.ok) return this.responder(extraido, url?.href ?? null);
    if (extraido.motivo === 'requiere_resolucion') {
      const final = await this.seguir(extraido.url, fetchImpl);
      return this.desdeUrlFinal(final);
    }
    if (url && esLugarSinCoordenadas(url)) {
      throw this.lugarSinCoordenadas(url);
    }
    const mensaje =
      extraido.motivo === 'no_reconocido' || extraido.motivo === 'fuera_de_rango'
        ? extraido.mensaje
        : 'No se encontró una coordenada en el texto.';
    throw new ErrorAplicacion(422, 'coordenada_no_reconocida', mensaje);
  }

  private async desdeUrlFinal(urlFinal: string): Promise<ResolucionUbicacion> {
    const extraido = extraerCoordenadas(urlFinal);
    if (extraido.ok) return this.responder(extraido, urlFinal);
    let url: URL;
    try {
      url = new URL(urlFinal);
    } catch {
      throw new ErrorAplicacion(422, 'coordenada_no_reconocida', 'No se encontró una coordenada en el enlace.');
    }
    if (esLugarSinCoordenadas(url)) throw this.lugarSinCoordenadas(url);
    const mensaje =
      extraido.motivo === 'no_reconocido' || extraido.motivo === 'fuera_de_rango'
        ? extraido.mensaje
        : 'No se encontró una coordenada en el enlace.';
    throw new ErrorAplicacion(422, 'coordenada_no_reconocida', mensaje);
  }

  private async responder(
    coords: Extract<ResultadoCoordenadas, { ok: true }>,
    urlResuelta: string | null,
  ): Promise<ResolucionUbicacion> {
    const cercanas = await this.farmacias.cercanas(coords.latitud, coords.longitud);
    return {
      latitud: coords.latitud,
      longitud: coords.longitud,
      origen: coords.origen,
      fueraDeBolivia: coords.fueraDeBolivia,
      urlResuelta,
      cercanas,
    };
  }

  private async seguir(urlInicial: string, fetchImpl: FetchLike): Promise<string> {
    let actual = urlInicial;
    for (let salto = 0; salto <= MAX_SALTOS; salto += 1) {
      const url = new URL(actual);
      this.validarUrl(url);
      await this.asegurarDestinoPublico(url.hostname);
      const respuesta = await this.pedir(actual, fetchImpl);
      const location = respuesta.headers.get('location');
      const esRedireccion = respuesta.status >= 300 && respuesta.status < 400 && Boolean(location);
      if (esRedireccion) {
        await this.descartarCuerpo(respuesta);
        if (salto === MAX_SALTOS || !location) {
          throw new ErrorAplicacion(422, 'demasiadas_redirecciones', 'El enlace tiene demasiadas redirecciones.');
        }
        if (location.length > 2048) {
          throw new ErrorAplicacion(400, 'url_no_permitida', 'El enlace no está permitido.');
        }
        actual = new URL(location, actual).href;
        continue;
      }
      await this.descartarCuerpo(respuesta);
      return actual;
    }
    throw new ErrorAplicacion(422, 'demasiadas_redirecciones', 'El enlace tiene demasiadas redirecciones.');
  }

  /** HEAD basta para leer Location. GET solo si el servidor responde 405, y sin consumir el cuerpo. */
  private async pedir(url: string, fetchImpl: FetchLike): Promise<Response> {
    const opciones = {
      redirect: 'manual' as const,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: 'text/html', 'user-agent': 'MonitoreoFarmacias/1.0' },
    };
    let respuesta: Response;
    try {
      respuesta = await fetchImpl(url, { ...opciones, method: 'HEAD' });
    } catch (error) {
      throw this.errorDeRed(error);
    }
    if (respuesta.status !== 405) return respuesta;
    await this.descartarCuerpo(respuesta);
    try {
      return await fetchImpl(url, { ...opciones, method: 'GET' });
    } catch (error) {
      throw this.errorDeRed(error);
    }
  }

  private errorDeRed(error: unknown): ErrorAplicacion {
    if (error instanceof ErrorAplicacion) return error;
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      return new ErrorAplicacion(422, 'tiempo_agotado', 'El enlace tardó demasiado en responder.');
    }
    return new ErrorAplicacion(422, 'enlace_no_disponible', 'No se pudo consultar el enlace.');
  }

  private async asegurarDestinoPublico(hostname: string): Promise<void> {
    const host = hostname.toLowerCase().replace(/\.$/, '');
    let registros: ReadonlyArray<{ address: string }>;
    try {
      registros = await lookup(host, { all: true });
    } catch {
      this.logger.warn(`No se pudo resolver el host del enlace: ${host}`);
      throw new ErrorAplicacion(400, 'url_no_permitida', 'El enlace no está permitido.');
    }
    if (registros.length === 0 || registros.some((registro) => direccionProhibida(registro.address))) {
      this.logger.warn(`Destino no público al resolver un enlace: ${host}`);
      throw new ErrorAplicacion(400, 'url_no_permitida', 'El enlace no está permitido.');
    }
  }

  private async descartarCuerpo(respuesta: Response): Promise<void> {
    const longitud = respuesta.headers.get('content-length');
    if (longitud && Number(longitud) > MAX_CUERPO) {
      await respuesta.body?.cancel();
      throw new ErrorAplicacion(422, 'respuesta_demasiado_grande', 'La respuesta del enlace supera 1 MB.');
    }
    try {
      await respuesta.body?.cancel();
    } catch {
      // El cuerpo ya estaba cerrado.
    }
  }

  private validarUrl(url: URL): void {
    if (url.protocol !== 'https:') {
      throw new ErrorAplicacion(400, 'url_no_permitida', 'Solo se aceptan enlaces https.');
    }
    if (url.username || url.password) {
      throw new ErrorAplicacion(400, 'url_no_permitida', 'El enlace no está permitido.');
    }
    if (url.port && url.port !== '443') {
      throw new ErrorAplicacion(400, 'url_no_permitida', 'El enlace no está permitido.');
    }
    if (!hostPermitido(url.hostname)) {
      this.logger.warn(`Host rechazado al resolver un enlace: ${url.hostname}`);
      throw new ErrorAplicacion(400, 'url_no_permitida', 'El enlace no está permitido.');
    }
  }

  private lugarSinCoordenadas(url: URL): ErrorAplicacion {
    const nombre = nombreDeLugar(url);
    return new ErrorAplicacion(
      422,
      'lugar_sin_coordenadas',
      'El enlace corresponde a un lugar sin coordenadas.',
      nombre ? { nombre } : undefined,
    );
  }
}

function primeraUrl(texto: string): URL | null {
  const hallada = URL_EN_TEXTO.exec(texto)?.[0];
  if (!hallada) return null;
  try {
    return new URL(hallada);
  } catch {
    return null;
  }
}

function hostPermitido(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return HOSTS_PERMITIDOS.has(host);
}

/**
 * Rechaza loopback, RFC1918, link-local, CGNAT (100.64/10), ULA fc00::/7,
 * ::1, 0.0.0.0/8 y multicast. Las formas ::ffff:x.x.x.x se juzgan por su IPv4.
 * Una dirección que no se puede interpretar también se rechaza.
 */
function direccionProhibida(address: string): boolean {
  const limpia = address.trim().toLowerCase().replace(/%.+$/, '');
  if (!limpia) return true;
  if (limpia.includes(':')) return ipv6Prohibida(limpia);
  return ipv4Prohibida(limpia);
}

function ipv4Prohibida(ip: string): boolean {
  const octetos = ip.split('.');
  if (octetos.length !== 4) return true;
  const nums = octetos.map((octeto) => (/^\d{1,3}$/.test(octeto) ? Number(octeto) : Number.NaN));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const a = nums[0] ?? 0;
  const b = nums[1] ?? 0;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224 && a <= 239) return true;
  return false;
}

function ipv6Prohibida(ip: string): boolean {
  const grupos = gruposIpv6(ip);
  if (!grupos) return true;
  const g0 = grupos[0] ?? 0;
  if ((g0 & 0xfe00) === 0xfc00) return true;
  if ((g0 & 0xffc0) === 0xfe80) return true;
  if ((g0 & 0xff00) === 0xff00) return true;
  const mapeada =
    grupos[0] === 0 &&
    grupos[1] === 0 &&
    grupos[2] === 0 &&
    grupos[3] === 0 &&
    grupos[4] === 0 &&
    grupos[5] === 0xffff;
  const compatible = grupos.slice(0, 6).every((grupo) => grupo === 0);
  if (mapeada || compatible) return ipv4Prohibida(ipv4DesdeGrupos(grupos[6] ?? 0, grupos[7] ?? 0));
  return false;
}

function ipv4DesdeGrupos(alto: number, bajo: number): string {
  return `${(alto >> 8) & 0xff}.${alto & 0xff}.${(bajo >> 8) & 0xff}.${bajo & 0xff}`;
}

function gruposIpv6(ip: string): number[] | null {
  const partes = ip.split('::');
  if (partes.length > 2) return null;
  const parsear = (lado: string): number[] | null => {
    if (lado === '') return [];
    const grupos: number[] = [];
    for (const trozo of lado.split(':')) {
      if (trozo.includes('.')) {
        const octetos = trozo.split('.').map((octeto) => (/^\d{1,3}$/.test(octeto) ? Number(octeto) : Number.NaN));
        if (octetos.length !== 4 || octetos.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
        const o0 = octetos[0] ?? 0;
        const o1 = octetos[1] ?? 0;
        const o2 = octetos[2] ?? 0;
        const o3 = octetos[3] ?? 0;
        grupos.push((o0 << 8) | o1, (o2 << 8) | o3);
        continue;
      }
      if (!/^[0-9a-f]{1,4}$/.test(trozo)) return null;
      grupos.push(Number.parseInt(trozo, 16));
    }
    return grupos;
  };
  if (partes.length === 1) {
    const grupos = parsear(partes[0] ?? '');
    return grupos && grupos.length === 8 ? grupos : null;
  }
  const izquierda = parsear(partes[0] ?? '');
  const derecha = parsear(partes[1] ?? '');
  if (!izquierda || !derecha) return null;
  const faltan = 8 - izquierda.length - derecha.length;
  if (faltan < 1) return null;
  return [...izquierda, ...Array<number>(faltan).fill(0), ...derecha];
}

function esLugarSinCoordenadas(url: URL): boolean {
  return url.pathname.includes('/maps/place/');
}

function nombreDeLugar(url: URL): string | null {
  const coincidencia = /\/maps\/place\/([^/@]+)/.exec(url.pathname);
  if (!coincidencia?.[1]) return null;
  try {
    const nombre = decodeURIComponent(coincidencia[1].replace(/\+/g, ' ')).trim();
    return nombre || null;
  } catch {
    return coincidencia[1];
  }
}
