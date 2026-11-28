import type { TipoCampo } from '@farmacia/shared';

export interface CaracteristicaCatalogo {
  codigo: string;
  nombre: string;
  descripcion: string | null;
}

export interface NivelRiesgoCatalogo {
  codigo: string;
  nombre: string;
  color: string;
  orden: number;
}

export interface CampoPublicoCatalogo {
  codigo: string;
  etiqueta: string;
  tipo: TipoCampo;
  opciones: string[] | null;
}

export interface CampoActivo {
  id: number;
  codigo: string;
  etiqueta: string;
  tipo: TipoCampo;
  opciones: string[] | null;
  visiblePublico: boolean;
}

export interface CatalogosPublicos {
  caracteristicas: CaracteristicaCatalogo[];
  nivelesRiesgo: NivelRiesgoCatalogo[];
  campos: CampoPublicoCatalogo[];
}

export interface RegistroAuditoria {
  usuarioId: string | null;
  accion: string;
  entidad: string;
  entidadId?: string | null;
  datos?: Record<string, unknown> | null;
  ip?: string | null;
}
