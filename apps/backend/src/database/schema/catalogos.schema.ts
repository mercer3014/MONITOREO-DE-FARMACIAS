import { boolean, integer, pgTable, smallint, smallserial, text, unique, varchar } from 'drizzle-orm/pg-core';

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

export const rol = pgTable('rol', {
  id: smallserial('id').primaryKey(),
  codigo: varchar('codigo', { length: 40 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
});
