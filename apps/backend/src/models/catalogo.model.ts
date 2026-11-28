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

export interface CatalogosPublicos {
  caracteristicas: CaracteristicaCatalogo[];
  nivelesRiesgo: NivelRiesgoCatalogo[];
}

export interface RegistroAuditoria {
  usuarioId: string;
  accion: 'crear' | 'actualizar' | 'eliminar';
  entidad: string;
  entidadId: string;
  datos?: Record<string, unknown> | null;
  ip?: string | null;
}
