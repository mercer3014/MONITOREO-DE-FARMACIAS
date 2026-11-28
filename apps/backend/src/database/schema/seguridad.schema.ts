import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  index,
  inet,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { rol } from './catalogos.schema.js';

const marcas = {
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
};

export const usuario = pgTable(
  'usuario',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    correo: varchar('correo', { length: 160 }).notNull(),
    nombre: varchar('nombre', { length: 120 }).notNull(),
    contrasenaHash: text('contrasena_hash').notNull(),
    rolId: smallint('rol_id')
      .notNull()
      .references(() => rol.id, { onDelete: 'restrict' }),
    activo: boolean('activo').notNull().default(true),
    intentosFallidos: smallint('intentos_fallidos').notNull().default(0),
    /** Contraseña temporal puesta por un administrador: se pide cambiarla al entrar. */
    debeCambiarContrasena: boolean('debe_cambiar_contrasena').notNull().default(false),
    bloqueadoHasta: timestamp('bloqueado_hasta', { withTimezone: true }),
    ultimoAccesoEn: timestamp('ultimo_acceso_en', { withTimezone: true }),
    ...marcas,
  },
  (t) => [uniqueIndex('uq_usuario_correo').on(sql`lower(${t.correo})`)],
);

/** Sesión con refresh token rotativo. Solo se guarda el hash del token. */
export const sesion = pgTable(
  'sesion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => usuario.id, { onDelete: 'cascade' }),
    refreshHash: varchar('refresh_hash', { length: 128 }).notNull().unique(),
    agenteUsuario: varchar('agente_usuario', { length: 300 }),
    ip: inet('ip'),
    expiraEn: timestamp('expira_en', { withTimezone: true }).notNull(),
    revocadaEn: timestamp('revocada_en', { withTimezone: true }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ix_sesion_usuario').on(t.usuarioId)],
);

/** Registro de acciones del panel administrativo. */
export const auditoria = pgTable(
  'auditoria',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    usuarioId: uuid('usuario_id').references(() => usuario.id, { onDelete: 'set null' }),
    accion: varchar('accion', { length: 60 }).notNull(),
    entidad: varchar('entidad', { length: 60 }).notNull(),
    entidadId: varchar('entidad_id', { length: 64 }),
    datos: jsonb('datos'),
    ip: inet('ip'),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ix_auditoria_entidad').on(t.entidad, t.entidadId),
    index('ix_auditoria_creado').on(t.creadoEn),
    index('ix_auditoria_usuario').on(t.usuarioId),
  ],
);
