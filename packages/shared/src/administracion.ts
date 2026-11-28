import { z } from 'zod';

/**
 * Catálogo de permisos. Es la fuente de verdad: la semilla los inserta en la tabla `permiso`
 * y el backend los exige con @Permisos(...). Agregar un permiso = agregarlo aquí y volver a sembrar.
 */
export const PERMISOS = {
  'farmacias.ver': { modulo: 'Farmacias', nombre: 'Ver farmacias en el panel' },
  'farmacias.crear': { modulo: 'Farmacias', nombre: 'Marcar farmacias nuevas' },
  'farmacias.editar': { modulo: 'Farmacias', nombre: 'Editar farmacias' },
  'farmacias.eliminar': { modulo: 'Farmacias', nombre: 'Eliminar farmacias' },
  'campos.gestionar': { modulo: 'Campos adicionales', nombre: 'Crear y editar campos adicionales' },
  'usuarios.ver': { modulo: 'Usuarios', nombre: 'Ver usuarios' },
  'usuarios.gestionar': { modulo: 'Usuarios', nombre: 'Crear, editar y desactivar usuarios' },
  'roles.gestionar': { modulo: 'Roles', nombre: 'Crear roles y asignar permisos' },
  'bitacora.ver': { modulo: 'Bitácora', nombre: 'Ver la bitácora de acciones' },
} as const;
export type CodigoPermiso = keyof typeof PERMISOS;
export const CODIGOS_PERMISO = Object.keys(PERMISOS) as CodigoPermiso[];

/** Roles que crea la semilla. `administrador` es de sistema: tiene todos los permisos siempre. */
export const ROLES_BASE = {
  administrador: {
    nombre: 'Administrador',
    descripcion: 'Acceso completo al sistema.',
    permisos: CODIGOS_PERMISO,
  },
  editor: {
    nombre: 'Editor',
    descripcion: 'Marca y edita farmacias.',
    permisos: ['farmacias.ver', 'farmacias.crear', 'farmacias.editar'] as CodigoPermiso[],
  },
  consulta: {
    nombre: 'Consulta',
    descripcion: 'Solo lectura del panel.',
    permisos: ['farmacias.ver'] as CodigoPermiso[],
  },
} as const;

/** Tipos de campo adicional. */
export const TIPOS_CAMPO = ['texto', 'texto_largo', 'numero', 'si_no', 'opcion', 'fecha', 'telefono', 'url'] as const;
export type TipoCampo = (typeof TIPOS_CAMPO)[number];

const codigo = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z][a-z0-9_]*$/, 'Solo minúsculas, números y guion bajo; empieza con letra.');

// ---------- Usuarios ----------

const contrasena = z.string().min(10, 'Mínimo 10 caracteres.').max(200);

export const esquemaCrearUsuario = z.object({
  correo: z.string().trim().toLowerCase().email().max(160),
  nombre: z.string().trim().min(2).max(120),
  rolId: z.number().int().positive(),
  /** Contraseña temporal: el usuario deberá cambiarla al entrar. */
  contrasena,
});
export type CrearUsuario = z.infer<typeof esquemaCrearUsuario>;

export const esquemaActualizarUsuario = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  rolId: z.number().int().positive().optional(),
  activo: z.boolean().optional(),
});
export type ActualizarUsuario = z.infer<typeof esquemaActualizarUsuario>;

export const esquemaRestablecerContrasena = z.object({ contrasena });

export const esquemaCambiarMiContrasena = z.object({
  actual: z.string().min(1).max(200),
  nueva: contrasena,
});
export type CambiarMiContrasena = z.infer<typeof esquemaCambiarMiContrasena>;

export interface UsuarioAdmin {
  id: string;
  correo: string;
  nombre: string;
  rol: { id: number; codigo: string; nombre: string };
  activo: boolean;
  bloqueadoHasta: string | null;
  debeCambiarContrasena: boolean;
  ultimoAccesoEn: string | null;
  creadoEn: string;
}

/** GET /auth/yo */
export interface SesionUsuario {
  id: string;
  correo: string;
  nombre: string;
  rol: string;
  permisos: CodigoPermiso[];
  debeCambiarContrasena: boolean;
}

// ---------- Roles ----------

export const esquemaGuardarRol = z.object({
  codigo,
  nombre: z.string().trim().min(2).max(80),
  descripcion: z.string().trim().max(255).nullable().optional(),
  permisos: z.array(z.enum(CODIGOS_PERMISO as [CodigoPermiso, ...CodigoPermiso[]])).max(100),
});
export type GuardarRol = z.infer<typeof esquemaGuardarRol>;

export interface RolAdmin {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  esSistema: boolean;
  permisos: CodigoPermiso[];
  usuarios: number;
}

export interface PermisoInfo {
  codigo: CodigoPermiso;
  nombre: string;
  modulo: string;
}

// ---------- Campos adicionales ----------

export const esquemaGuardarCampo = z
  .object({
    codigo,
    etiqueta: z.string().trim().min(2).max(120),
    tipo: z.enum(TIPOS_CAMPO),
    opciones: z.array(z.string().trim().min(1).max(80)).max(50).nullable().optional(),
    ayuda: z.string().trim().max(255).nullable().optional(),
    visiblePublico: z.boolean().default(true),
    orden: z.number().int().min(0).max(1000).default(0),
    activo: z.boolean().default(true),
  })
  .refine((c) => c.tipo !== 'opcion' || (c.opciones?.length ?? 0) > 0, {
    message: 'Un campo de tipo opción necesita al menos una opción.',
    path: ['opciones'],
  });
export type GuardarCampo = z.infer<typeof esquemaGuardarCampo>;

export interface CampoAdicional {
  id: number;
  codigo: string;
  etiqueta: string;
  tipo: TipoCampo;
  opciones: string[] | null;
  ayuda: string | null;
  visiblePublico: boolean;
  orden: number;
  activo: boolean;
}

/** Valor de un campo en una farmacia (siempre como texto; el tipo dice cómo mostrarlo). */
export interface ValorCampo {
  codigo: string;
  etiqueta: string;
  tipo: TipoCampo;
  valor: string;
}

// ---------- Bitácora ----------

export const esquemaFiltroBitacora = z.object({
  usuarioId: z.string().uuid().optional(),
  accion: z.string().trim().max(60).optional(),
  entidad: z.string().trim().max(60).optional(),
  desde: z.string().date().optional(),
  hasta: z.string().date().optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(200).default(50),
});
export type FiltroBitacora = z.infer<typeof esquemaFiltroBitacora>;

export interface EntradaBitacora {
  id: number;
  creadoEn: string;
  usuario: { id: string; nombre: string; correo: string } | null;
  accion: string;
  entidad: string;
  entidadId: string | null;
  datos: unknown;
  ip: string | null;
}
