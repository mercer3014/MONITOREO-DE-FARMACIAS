import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  smallserial,
  text,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';

/** Catálogos (tablas pequeñas de valores fijos). Sus códigos coinciden con @farmacia/shared. */

export const departamento = pgTable('departamento', {
  id: smallserial('id').primaryKey(),
  nombre: varchar('nombre', { length: 80 }).notNull().unique(),
});

export const municipio = pgTable(
  'municipio',
  {
    id: smallserial('id').primaryKey(),
    departamentoId: smallint('departamento_id')
      .notNull()
      .references(() => departamento.id, { onDelete: 'restrict' }),
    nombre: varchar('nombre', { length: 120 }).notNull(),
  },
  (t) => [unique('uq_municipio_departamento_nombre').on(t.departamentoId, t.nombre)],
);

export const estadoFarmacia = pgTable('estado_farmacia', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 40 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
});

export const fuenteUbicacion = pgTable('fuente_ubicacion', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 40 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
});

/** Rojo / amarillo / verde. Se usará cuando el equipo defina los parámetros. */
export const nivelRiesgo = pgTable('nivel_riesgo', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 40 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
  colorHex: varchar('color_hex', { length: 7 }).notNull(),
  orden: integer('orden').notNull().default(0),
});

/** Variables observadas en campo (aire acondicionado, sol en vitrina, registro sanitario...). */
export const caracteristica = pgTable('caracteristica', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 60 }).notNull().unique(),
  nombre: varchar('nombre', { length: 120 }).notNull(),
  descripcion: text('descripcion'),
  activa: boolean('activa').notNull().default(true),
});

/** Rol de usuario. Los de sistema (administrador) no se pueden borrar ni quitarles permisos. */
export const rol = pgTable('rol', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 40 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
  descripcion: text('descripcion'),
  esSistema: boolean('es_sistema').notNull().default(false),
});

/** Permiso atómico (p. ej. farmacias.crear). El catálogo lo define el código; se siembra. */
export const permiso = pgTable('permiso', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 60 }).notNull().unique(),
  nombre: varchar('nombre', { length: 120 }).notNull(),
  modulo: varchar('modulo', { length: 40 }).notNull(),
});

export const rolPermiso = pgTable(
  'rol_permiso',
  {
    rolId: smallint('rol_id')
      .notNull()
      .references(() => rol.id, { onDelete: 'cascade' }),
    permisoId: smallint('permiso_id')
      .notNull()
      .references(() => permiso.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.rolId, t.permisoId] })],
);

/**
 * Campo adicional configurable desde el panel (teléfono, horario, tipo de establecimiento...).
 * Todos son opcionales al llenar; `visible_publico` decide si sale en el sitio público.
 */
export const campoAdicional = pgTable('campo_adicional', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 60 }).notNull().unique(),
  etiqueta: varchar('etiqueta', { length: 120 }).notNull(),
  tipo: varchar('tipo', { length: 20 }).notNull(),
  /** Solo para tipo "opcion": lista de textos permitidos. */
  opciones: jsonb('opciones').$type<string[]>(),
  ayuda: varchar('ayuda', { length: 255 }),
  visiblePublico: boolean('visible_publico').notNull().default(true),
  orden: integer('orden').notNull().default(0),
  activo: boolean('activo').notNull().default(true),
});
