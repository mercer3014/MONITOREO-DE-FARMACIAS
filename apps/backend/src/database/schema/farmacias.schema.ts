import { sql } from 'drizzle-orm';
import {
  boolean,
  customType,
  index,
  integer,
  numeric,
  pgSequence,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  campoAdicional,
  caracteristica,
  estadoFarmacia,
  fuenteUbicacion,
  municipio,
  nivelRiesgo,
} from './catalogos.schema.js';
import { usuario } from './seguridad.schema.js';

/** geography(Point,4326) de PostGIS. Se calcula sola a partir de latitud/longitud. */
const geography = customType<{ data: string }>({
  dataType: () => 'geography',
});

export const farmaciaCodigoSeq = pgSequence('farmacia_codigo_seq', { startWith: 1 });

export const importacion = pgTable('importacion', {
  id: uuid('id').primaryKey().defaultRandom(),
  archivo: varchar('archivo', { length: 255 }).notNull(),
  sha256: varchar('sha256', { length: 64 }).notNull().unique(),
  totalRegistros: integer('total_registros').notNull().default(0),
  usuarioId: uuid('usuario_id').references(() => usuario.id, { onDelete: 'set null' }),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
});

export const farmacia = pgTable(
  'farmacia',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    codigo: varchar('codigo', { length: 20 })
      .notNull()
      .unique()
      .default(sql`('F-' || lpad(nextval('farmacia_codigo_seq')::text, 3, '0'))`),
    nombre: varchar('nombre', { length: 160 }),
    direccion: varchar('direccion', { length: 255 }),
    latitud: numeric('latitud', { precision: 10, scale: 7, mode: 'number' }).notNull(),
    longitud: numeric('longitud', { precision: 10, scale: 7, mode: 'number' }).notNull(),
    ubicacion: geography('ubicacion').generatedAlwaysAs(
      sql`(ST_SetSRID(ST_MakePoint(longitud::double precision, latitud::double precision), 4326))::geography`,
    ),
    municipioId: smallint('municipio_id').references(() => municipio.id, { onDelete: 'set null' }),
    estadoId: smallint('estado_id')
      .notNull()
      .references(() => estadoFarmacia.id, { onDelete: 'restrict' }),
    fuenteId: smallint('fuente_id')
      .notNull()
      .references(() => fuenteUbicacion.id, { onDelete: 'restrict' }),
    nivelRiesgoId: smallint('nivel_riesgo_id').references(() => nivelRiesgo.id, { onDelete: 'set null' }),
    enlaceOriginal: text('enlace_original'),
    importacionId: uuid('importacion_id').references(() => importacion.id, { onDelete: 'set null' }),
    reportadoEn: timestamp('reportado_en', { withTimezone: true }),
    creadoPor: uuid('creado_por').references(() => usuario.id, { onDelete: 'set null' }),
    actualizadoPor: uuid('actualizado_por').references(() => usuario.id, { onDelete: 'set null' }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
    eliminadoEn: timestamp('eliminado_en', { withTimezone: true }),
  },
  (t) => [
    index('ix_farmacia_ubicacion').using('gist', t.ubicacion),
    index('ix_farmacia_estado').on(t.estadoId),
    index('ix_farmacia_nivel_riesgo').on(t.nivelRiesgoId),
    index('ix_farmacia_nombre_trgm').using('gin', sql`lower(${t.nombre}) gin_trgm_ops`),
  ],
);

/** Valor observado de cada característica por farmacia. valor NULL = sin dato. */
export const farmaciaCaracteristica = pgTable(
  'farmacia_caracteristica',
  {
    farmaciaId: uuid('farmacia_id')
      .notNull()
      .references(() => farmacia.id, { onDelete: 'cascade' }),
    caracteristicaId: smallint('caracteristica_id')
      .notNull()
      .references(() => caracteristica.id, { onDelete: 'restrict' }),
    valor: boolean('valor'),
    registradoEn: timestamp('registrado_en', { withTimezone: true }).notNull().defaultNow(),
    registradoPor: uuid('registrado_por').references(() => usuario.id, { onDelete: 'set null' }),
  },
  (t) => [primaryKey({ columns: [t.farmaciaId, t.caracteristicaId] })],
);

export const observacion = pgTable(
  'observacion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    farmaciaId: uuid('farmacia_id')
      .notNull()
      .references(() => farmacia.id, { onDelete: 'cascade' }),
    texto: text('texto').notNull(),
    usuarioId: uuid('usuario_id').references(() => usuario.id, { onDelete: 'set null' }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ix_observacion_farmacia').on(t.farmaciaId)],
);

export const foto = pgTable(
  'foto',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    farmaciaId: uuid('farmacia_id')
      .notNull()
      .references(() => farmacia.id, { onDelete: 'cascade' }),
    ruta: varchar('ruta', { length: 400 }).notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull().unique(),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ix_foto_farmacia').on(t.farmaciaId)],
);

/** Valor de un campo adicional para una farmacia. Sin fila = sin dato (todos son opcionales). */
export const farmaciaCampoValor = pgTable(
  'farmacia_campo_valor',
  {
    farmaciaId: uuid('farmacia_id')
      .notNull()
      .references(() => farmacia.id, { onDelete: 'cascade' }),
    campoId: smallint('campo_id')
      .notNull()
      .references(() => campoAdicional.id, { onDelete: 'cascade' }),
    valor: text('valor').notNull(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoPor: uuid('actualizado_por').references(() => usuario.id, { onDelete: 'set null' }),
  },
  (t) => [primaryKey({ columns: [t.farmaciaId, t.campoId] })],
);
