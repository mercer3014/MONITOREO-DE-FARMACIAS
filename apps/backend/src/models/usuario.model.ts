import type { Rol } from '@farmacia/shared';

/** Usuario que puede viajar en la respuesta y en la solicitud autenticada. */
export interface UsuarioSesion {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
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
