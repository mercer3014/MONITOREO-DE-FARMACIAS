import type { FarmaciaPublica } from "@farmacia/shared";

export const SIN_NOMBRE = "Farmacia sin nombre registrado";

export function nombreVisible(nombre: string | null | undefined): string {
  return nombre?.trim() || SIN_NOMBRE;
}

const FECHA = new Intl.DateTimeFormat("es-BO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/La_Paz",
});

export function fechaLarga(iso: string): string | null {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? null : FECHA.format(fecha);
}

/** Fecha y hora en Bolivia: dd/mm/aaaa HH:mm. */
export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";
  const partes = new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/La_Paz",
  }).formatToParts(fecha);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  return `${valor("day")}/${valor("month")}/${valor("year")} ${valor("hour")}:${valor("minute")}`;
}

/** Fecha de calendario, sin corrimiento de zona: dd/mm/aaaa. */
export function fechaCorta(iso: string): string {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!coincidencia) return iso;
  return `${coincidencia[3]}/${coincidencia[2]}/${coincidencia[1]}`;
}

const ENTERO = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 0 });

export function entero(n: number): string {
  return ENTERO.format(n);
}

export function textoValor(valor: boolean | null | undefined): "Sí" | "No" | "Sin dato" {
  if (valor === true) return "Sí";
  if (valor === false) return "No";
  return "Sin dato";
}

export function textoCoordenadas(latitud: number, longitud: number): string {
  return `${latitud.toFixed(6)}, ${longitud.toFixed(6)}`;
}

type Punto = Pick<FarmaciaPublica, "latitud" | "longitud">;

export function enlaceGoogleMaps({ latitud, longitud }: Punto): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitud},${longitud}`;
}

export function enlaceComoLlegar({ latitud, longitud }: Punto): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitud},${longitud}`;
}

/** Normaliza para buscar sin importar mayúsculas ni tildes. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es")
    .trim();
}

/** Solo se admiten colores hexadecimales: el valor llega de la base de datos. */
export function colorSeguro(color: string | null | undefined): string | null {
  return color && /^#[0-9a-f]{6}$/i.test(color) ? color : null;
}
