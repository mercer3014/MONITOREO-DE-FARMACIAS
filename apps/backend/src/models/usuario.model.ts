import type { CodigoPermiso } from '@farmacia/shared';

/** Usuario que puede viajar en la respuesta y en la solicitud autenticada. */
export interface UsuarioSesion {
  id: string;
  nombre: string;
  correo: string;
  /** Código del rol. Puede ser uno de sistema o uno creado en el panel. */
  rol: string;
  permisos: CodigoPermiso[];
  /** El rol tiene `es_sistema`. Lo usa el panel para no escalar privilegios. */
  esSistema: boolean;
  debeCambiarContrasena: boolean;
}

/**
 * Quién ejecuta una acción del panel. Lo arma el controlador a partir de la
 * sesión ya cargada: el servicio no vuelve a leer cookies ni la base.
 */
export interface ActorAdmin {
  id: string;
  rol: string;
  permisos: readonly CodigoPermiso[];
  esSistema: boolean;
}

export function actorAdmin(usuario: UsuarioSesion): ActorAdmin {
  return {
    id: usuario.id,
    rol: usuario.rol,
    permisos: usuario.permisos,
    esSistema: usuario.esSistema,
  };
}

/**
 * Estado de la cuenta para decidir si una sesión sigue siendo válida.
 * No se envía al cliente: `usuarioActual` devuelve solo `UsuarioSesion`.
 */
export interface UsuarioCuenta extends UsuarioSesion {
  activo: boolean;
  bloqueadoHasta: Date | null;
}

/** Datos que solo usa el inicio de sesión. Nunca se serializan al cliente. */
export interface UsuarioAuth extends UsuarioCuenta {
  contrasenaHash: string;
  intentosFallidos: number;
}

/** Fila de administración, con fechas aún sin serializar. */
export interface UsuarioDetalle {
  id: string;
  correo: string;
  nombre: string;
  rol: { id: number; codigo: string; nombre: string; esSistema: boolean };
  activo: boolean;
  bloqueadoHasta: Date | null;
  debeCambiarContrasena: boolean;
  ultimoAccesoEn: Date | null;
  creadoEn: Date;
}
