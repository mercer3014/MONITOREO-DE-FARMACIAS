import type { EstadoFarmacia, FarmaciaAdmin, FarmaciaPublica, FuenteUbicacion, TipoCampo } from '@farmacia/shared';

export interface NivelRiesgoResumen {
  codigo: string;
  nombre: string;
  color: string;
}

export interface CaracteristicaValor {
  codigo: string;
  nombre: string;
  valor: boolean | null;
}

export interface CampoValorDetalle {
  codigo: string;
  etiqueta: string;
  tipo: TipoCampo;
  valor: string;
  visiblePublico: boolean;
}

export interface CampoValorParche {
  campoId: number;
  valor: string | null;
}

/** Fila completa que sale del repositorio. El service decide qué se publica. */
export interface FarmaciaDetalle {
  id: string;
  codigo: string;
  nombre: string | null;
  direccion: string | null;
  latitud: number;
  longitud: number;
  estado: EstadoFarmacia;
  fuente: FuenteUbicacion;
  enlaceOriginal: string | null;
  nivelRiesgo: NivelRiesgoResumen | null;
  caracteristicas: CaracteristicaValor[];
  campos: CampoValorDetalle[];
  creadoEn: Date;
  actualizadoEn: Date;
  eliminadoEn: Date | null;
  creadoPor: string | null;
  actualizadoPor: string | null;
  /** Solo en consultas del panel; texto de la observación más reciente. */
  ultimaObservacion?: string | null;
}

export interface FarmaciaCercana {
  codigo: string;
  nombre: string | null;
  latitud: number;
  longitud: number;
  distanciaMetros: number;
}

export interface BBox {
  oeste: number;
  sur: number;
  este: number;
  norte: number;
}

export interface NuevaFarmacia {
  nombre: string | null;
  direccion: string | null;
  latitud: number;
  longitud: number;
  estadoId: number;
  fuenteId: number;
  enlaceOriginal: string | null;
  creadoPor: string;
}

export interface CambiosFarmacia {
  nombre?: string | null;
  direccion?: string | null;
  latitud?: number;
  longitud?: number;
  estadoId?: number;
  enlaceOriginal?: string | null;
  actualizadoPor: string;
}

export interface EstadisticasPublicas {
  farmacias: number;
  conNombre: number;
  porCaracteristica: {
    codigo: string;
    nombre: string;
    si: number;
    no: number;
    sinDato: number;
  }[];
}

export type FarmaciaCreada = FarmaciaAdmin & { cercanas: FarmaciaCercana[] };

export type { FarmaciaAdmin, FarmaciaPublica };
