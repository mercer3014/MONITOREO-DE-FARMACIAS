import { z } from 'zod';
import type { ValorCampo } from './administracion.js';

/** Estados de una farmacia en el mapa. Deben coincidir con la tabla catálogo estado_farmacia. */
export const ESTADOS_FARMACIA = ['pendiente_revision', 'confirmada', 'descartada'] as const;
export type EstadoFarmacia = (typeof ESTADOS_FARMACIA)[number];

/** Fuente de la coordenada. Deben coincidir con la tabla catálogo fuente_ubicacion. */
export const FUENTES_UBICACION = [
  'importacion_excel',
  'enlace_google',
  'enlace_corto',
  'coordenada_manual',
  'clic_en_mapa',
] as const;
export type FuenteUbicacion = (typeof FUENTES_UBICACION)[number];

/** Roles del panel administrativo. */
export const ROLES = ['administrador', 'editor'] as const;
export type Rol = (typeof ROLES)[number];

const latitud = z.number().min(-90).max(90);
const longitud = z.number().min(-180).max(180);
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

export const esquemaInicioSesion = z.object({
  correo: z.string().trim().toLowerCase().email().max(160),
  contrasena: z.string().min(8).max(200),
});
export type InicioSesion = z.infer<typeof esquemaInicioSesion>;

export const esquemaResolverUbicacion = z.object({
  texto: z.string().trim().min(1).max(2048),
});
export type ResolverUbicacion = z.infer<typeof esquemaResolverUbicacion>;

export const esquemaCrearFarmacia = z.object({
  nombre: textoOpcional(160),
  direccion: textoOpcional(255),
  latitud,
  longitud,
  fuente: z.enum(FUENTES_UBICACION),
  enlaceOriginal: textoOpcional(2048),
  estado: z.enum(ESTADOS_FARMACIA).default('confirmada'),
  observacion: textoOpcional(2000),
  /** Código de característica → true (sí), false (no), null (sin dato). Opcional. */
  caracteristicas: z.record(z.string().max(60), z.boolean().nullable()).optional(),
  /** Código de campo adicional → valor en texto; null o "" borra el valor. Todos opcionales. */
  campos: z.record(z.string().max(60), z.string().trim().max(2000).nullable()).optional(),
});
export type CrearFarmacia = z.infer<typeof esquemaCrearFarmacia>;

/**
 * Edición parcial. Se define aparte (sin .partial() sobre el de creación) porque en Zod 4
 * los .default() siguen aplicándose dentro de .partial(): un PATCH sin "estado" lo
 * reescribía a "confirmada".
 */
export const esquemaActualizarFarmacia = z.object({
  nombre: textoOpcional(160),
  direccion: textoOpcional(255),
  latitud: latitud.optional(),
  longitud: longitud.optional(),
  enlaceOriginal: textoOpcional(2048),
  estado: z.enum(ESTADOS_FARMACIA).optional(),
  /** Si llega con texto, se agrega como observación nueva (se conserva el historial). */
  observacion: textoOpcional(2000),
  caracteristicas: z.record(z.string().max(60), z.boolean().nullable()).optional(),
  /** Código de campo adicional → valor en texto; null o "" borra el valor. Todos opcionales. */
  campos: z.record(z.string().max(60), z.string().trim().max(2000).nullable()).optional(),
});
export type ActualizarFarmacia = z.infer<typeof esquemaActualizarFarmacia>;

export const esquemaFiltroFarmacias = z.object({
  q: z.string().trim().max(120).optional(),
  estado: z.enum(ESTADOS_FARMACIA).optional(),
  /** bbox = "lngOeste,latSur,lngEste,latNorte" */
  bbox: z
    .string()
    .regex(/^-?\d+(\.\d+)?(,-?\d+(\.\d+)?){3}$/)
    .optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(500).default(50),
});
export type FiltroFarmacias = z.infer<typeof esquemaFiltroFarmacias>;

/** Lo que la API pública devuelve por farmacia (sin datos internos). */
export interface FarmaciaPublica {
  codigo: string;
  nombre: string | null;
  direccion: string | null;
  latitud: number;
  longitud: number;
  nivelRiesgo: { codigo: string; nombre: string; color: string } | null;
  caracteristicas: { codigo: string; nombre: string; valor: boolean | null }[];
  /** Campos adicionales con valor. En lo público, solo los marcados como visibles. */
  campos: ValorCampo[];
  actualizadoEn: string;
}

/** Farmacia vista desde el panel administrativo. */
export interface FarmaciaAdmin extends FarmaciaPublica {
  id: string;
  estado: EstadoFarmacia;
  fuente: FuenteUbicacion;
  enlaceOriginal: string | null;
  creadoEn: string;
  /** Texto de la observación más reciente, o null. */
  ultimaObservacion: string | null;
}

/** GET /api/v1/admin/resumen */
export interface ResumenAdmin {
  total: number;
  porEstado: Record<EstadoFarmacia, number>;
  creadasUltimos7Dias: number;
}

export interface FeatureFarmacia {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: Omit<FarmaciaPublica, 'latitud' | 'longitud'>;
}

export interface ColeccionFarmacias {
  type: 'FeatureCollection';
  features: FeatureFarmacia[];
}

export interface Paginado<T> {
  datos: T[];
  total: number;
  pagina: number;
  porPagina: number;
}

/** Formato único de error de la API. */
export interface ErrorApi {
  estado: number;
  codigo: string;
  mensaje: string;
  detalles?: unknown;
}
