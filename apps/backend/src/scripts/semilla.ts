import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ESTADOS_FARMACIA, FUENTES_UBICACION, PERMISOS, ROLES_BASE, CODIGOS_PERMISO } from '@farmacia/shared';
import { argon2id, hash } from 'argon2';
import { eq, inArray, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { cargarArchivoEnv } from '../config/env.config.js';
import * as esquema from '../database/schema/index.js';
import {
  caracteristica,
  departamento,
  estadoFarmacia,
  farmacia,
  farmaciaCaracteristica,
  fuenteUbicacion,
  importacion,
  municipio,
  nivelRiesgo,
  observacion,
  campoAdicional,
  permiso,
  rol,
  rolPermiso,
  usuario,
} from '../database/schema/index.js';

cargarArchivoEnv();

const NOMBRES_ESTADO: Record<(typeof ESTADOS_FARMACIA)[number], string> = {
  pendiente_revision: 'Pendiente de revisión',
  confirmada: 'Confirmada',
  descartada: 'Descartada',
};

const NOMBRES_FUENTE: Record<(typeof FUENTES_UBICACION)[number], string> = {
  importacion_excel: 'Importación Excel',
  enlace_google: 'Enlace de Google Maps',
  enlace_corto: 'Enlace corto',
  coordenada_manual: 'Coordenada manual',
  clic_en_mapa: 'Clic en el mapa',
};

interface FilaSemilla {
  codigo: string;
  nombre: string | null;
  direccion: string | null;
  latitud: number;
  longitud: number;
  enlaceOriginal: string | null;
  reportadoEn: string | null;
  caracteristicas: Record<string, boolean | null>;
  observacion: string | null;
  /** Código de fuente_ubicacion; si falta se asume importacion_excel. */
  fuente?: string;
}

function esFila(valor: unknown): valor is FilaSemilla {
  if (!valor || typeof valor !== 'object') return false;
  const fila = valor as Partial<FilaSemilla>;
  return typeof fila.codigo === 'string' && typeof fila.latitud === 'number' && typeof fila.longitud === 'number';
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('Falta DATABASE_URL.');

  const pool = new pg.Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema: esquema });
  try {
    const admin = await prepararAdmin();
    await db.transaction(async (tx) => {
      const municipioId = await sembrarCatalogos(tx);
      const usuarioId = admin ? await sembrarAdmin(tx, admin) : null;
      await sembrarFarmacias(tx, municipioId, usuarioId);
    });
    console.log('Semilla terminada.');
  } finally {
    await pool.end();
  }
}

async function prepararAdmin(): Promise<{ correo: string; nombre: string; hash: string } | null> {
  const correo = process.env.SEMILLA_ADMIN_CORREO?.trim();
  const nombre = process.env.SEMILLA_ADMIN_NOMBRE?.trim();
  const contrasena = process.env.SEMILLA_ADMIN_CONTRASENA;
  if (!correo || !nombre || !contrasena) {
    console.log('Administrador omitido: faltan variables de semilla.');
    return null;
  }
  if (contrasena.length < 8) {
    throw new Error('SEMILLA_ADMIN_CONTRASENA debe tener al menos 8 caracteres.');
  }
  return { correo, nombre, hash: await hash(contrasena, { type: argon2id }) };
}

type Tx = Parameters<Parameters<ReturnType<typeof drizzle>['transaction']>[0]>[0];

async function sembrarCatalogos(tx: Tx): Promise<number> {
  await tx
    .insert(estadoFarmacia)
    .values(ESTADOS_FARMACIA.map((codigo) => ({ codigo, nombre: NOMBRES_ESTADO[codigo] })))
    .onConflictDoNothing({ target: estadoFarmacia.codigo });
  await tx
    .insert(fuenteUbicacion)
    .values(FUENTES_UBICACION.map((codigo) => ({ codigo, nombre: NOMBRES_FUENTE[codigo] })))
    .onConflictDoNothing({ target: fuenteUbicacion.codigo });
  await sembrarSeguridad(tx);
  await tx
    .insert(caracteristica)
    .values([
      { codigo: 'aire_acondicionado', nombre: 'Aire acondicionado' },
      { codigo: 'sol_en_vitrina', nombre: 'Sol directo en vitrinas' },
      { codigo: 'registro_sanitario', nombre: 'Registro sanitario visible' },
    ])
    .onConflictDoNothing({ target: caracteristica.codigo });
  await tx
    .insert(nivelRiesgo)
    .values([
      { codigo: 'rojo', nombre: 'Riesgo alto', colorHex: '#C1121F', orden: 1 },
      { codigo: 'amarillo', nombre: 'Riesgo medio', colorHex: '#E0A100', orden: 2 },
      { codigo: 'verde', nombre: 'Riesgo bajo', colorHex: '#2D6A4F', orden: 3 },
    ])
    .onConflictDoNothing({ target: nivelRiesgo.codigo });
  await tx.insert(departamento).values({ nombre: 'Santa Cruz' }).onConflictDoNothing({ target: departamento.nombre });
  const [dep] = await tx.select().from(departamento).where(eq(departamento.nombre, 'Santa Cruz')).limit(1);
  if (!dep) throw new Error('No se pudo crear el departamento.');
  await tx
    .insert(municipio)
    .values({ departamentoId: dep.id, nombre: 'Santa Cruz de la Sierra' })
    .onConflictDoNothing();
  const [muni] = await tx
    .select()
    .from(municipio)
    .where(eq(municipio.nombre, 'Santa Cruz de la Sierra'))
    .limit(1);
  if (!muni) throw new Error('No se pudo crear el municipio.');
  console.log('Catálogos listos.');
  return muni.id;
}

async function sembrarSeguridad(tx: Tx): Promise<void> {
  const filasPermiso = Object.entries(PERMISOS).map(([codigo, info]) => ({
    codigo,
    nombre: info.nombre,
    modulo: info.modulo,
  }));
  await tx
    .insert(permiso)
    .values(filasPermiso)
    .onConflictDoUpdate({
      target: permiso.codigo,
      set: { nombre: sql`excluded.nombre`, modulo: sql`excluded.modulo` },
    });

  const guardados = await tx.select({ id: permiso.id, codigo: permiso.codigo }).from(permiso);
  const idPermiso = new Map(guardados.map((fila) => [fila.codigo, fila.id]));

  for (const codigo of Object.keys(ROLES_BASE) as (keyof typeof ROLES_BASE)[]) {
    const def = ROLES_BASE[codigo];
    const esAdmin = codigo === 'administrador';
    const [existente] = await tx
      .select({ id: rol.id })
      .from(rol)
      .where(eq(rol.codigo, codigo))
      .limit(1);
    if (existente && !esAdmin) {
      // Un rol base creado antes de existir los permisos queda sin ninguno: se le dan los suyos.
      // Si ya tiene alguno, lo configuró un administrador y no se toca.
      const asignados = await tx.select({ id: rolPermiso.permisoId }).from(rolPermiso).where(eq(rolPermiso.rolId, existente.id)).limit(1);
      if (asignados.length > 0) {
        console.log(`Rol ${codigo} ya existía con permisos; se deja como está.`);
        continue;
      }
      await tx.update(rol).set({ nombre: def.nombre, descripcion: def.descripcion }).where(eq(rol.id, existente.id));
      const ids = def.permisos.flatMap((item) => idPermiso.get(item) ?? []);
      if (ids.length > 0) await tx.insert(rolPermiso).values(ids.map((permisoId) => ({ rolId: existente.id, permisoId })));
      console.log(`Rol ${codigo} existía sin permisos; se le asignaron los de base.`);
      continue;
    }

    let rolId = existente?.id;
    if (!rolId) {
      const [creado] = await tx
        .insert(rol)
        .values({
          codigo,
          nombre: def.nombre,
          descripcion: def.descripcion,
          esSistema: esAdmin,
        })
        .returning({ id: rol.id });
      if (!creado) throw new Error(`No se pudo crear el rol ${codigo}.`);
      rolId = creado.id;
    } else {
      await tx
        .update(rol)
        .set({ nombre: def.nombre, descripcion: def.descripcion, esSistema: true })
        .where(eq(rol.id, rolId));
    }

    const codigos = esAdmin ? CODIGOS_PERMISO : def.permisos;
    await tx.delete(rolPermiso).where(eq(rolPermiso.rolId, rolId));
    const ids = codigos.flatMap((item) => {
      const permisoId = idPermiso.get(item);
      return permisoId === undefined ? [] : [permisoId];
    });
    if (ids.length > 0) {
      await tx.insert(rolPermiso).values(ids.map((permisoId) => ({ rolId: rolId!, permisoId })));
    }
  }

  await tx
    .insert(campoAdicional)
    .values([
      {
        codigo: 'telefono',
        etiqueta: 'Teléfono de la farmacia',
        tipo: 'telefono',
        visiblePublico: true,
        orden: 1,
      },
      {
        codigo: 'horario',
        etiqueta: 'Horario de atención',
        tipo: 'texto',
        visiblePublico: true,
        orden: 2,
      },
      {
        codigo: 'tipo_establecimiento',
        etiqueta: 'Tipo de establecimiento',
        tipo: 'opcion',
        opciones: ['Farmacia', 'Botica', 'Droguería o distribuidora', 'Otro'],
        visiblePublico: true,
        orden: 3,
      },
      {
        codigo: 'regente',
        etiqueta: 'Regente farmacéutico',
        tipo: 'texto',
        visiblePublico: false,
        orden: 4,
      },
    ])
    .onConflictDoNothing({ target: campoAdicional.codigo });
  console.log('Permisos, roles base y campos de ejemplo listos.');
}

async function sembrarAdmin(tx: Tx, admin: { correo: string; nombre: string; hash: string }): Promise<string | null> {
  const [existente] = await tx
    .select({ id: usuario.id })
    .from(usuario)
    .where(sql`lower(${usuario.correo}) = ${admin.correo.toLowerCase()}`)
    .limit(1);
  if (existente) {
    console.log('El administrador ya existía.');
    return existente.id;
  }
  const [rolAdmin] = await tx.select({ id: rol.id }).from(rol).where(eq(rol.codigo, 'administrador')).limit(1);
  if (!rolAdmin) throw new Error('Falta el rol administrador.');
  const [creado] = await tx
    .insert(usuario)
    .values({
      correo: admin.correo,
      nombre: admin.nombre,
      contrasenaHash: admin.hash,
      rolId: rolAdmin.id,
      debeCambiarContrasena: false,
    })
    .returning({ id: usuario.id });
  console.log('Administrador creado.');
  return creado?.id ?? null;
}

async function sembrarFarmacias(tx: Tx, municipioId: number, usuarioId: string | null): Promise<void> {
  const ruta = join(import.meta.dirname, '../../../../database/seeds/farmacias-iies-jom.json');
  const bytes = readFileSync(ruta);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const crudo: unknown = JSON.parse(bytes.toString('utf8'));
  if (!Array.isArray(crudo) || !crudo.every(esFila)) {
    throw new Error('La semilla de farmacias no tiene el formato esperado.');
  }
  const filas = crudo;

  const [estado] = await tx
    .select({ id: estadoFarmacia.id })
    .from(estadoFarmacia)
    .where(eq(estadoFarmacia.codigo, 'confirmada'))
    .limit(1);
  const fuentes = await tx.select({ id: fuenteUbicacion.id, codigo: fuenteUbicacion.codigo }).from(fuenteUbicacion);
  const fuentePorCodigo = new Map(fuentes.map((f) => [f.codigo, f.id]));
  const fuenteDe = (fila: FilaSemilla): number => {
    const id = fuentePorCodigo.get(fila.fuente ?? 'importacion_excel');
    if (id === undefined) throw new Error(`Fuente desconocida en ${fila.codigo}: ${fila.fuente}`);
    return id;
  };
  if (!estado) throw new Error('Falta el catálogo de estados.');

  const [creada] = await tx
    .insert(importacion)
    .values({
      archivo: 'farmacias-iies-jom.json',
      sha256,
      totalRegistros: filas.length,
      usuarioId,
    })
    .onConflictDoNothing({ target: importacion.sha256 })
    .returning({ id: importacion.id });
  const importacionId =
    creada?.id ??
    (
      await tx.select({ id: importacion.id }).from(importacion).where(eq(importacion.sha256, sha256)).limit(1)
    )[0]?.id;
  if (!importacionId) throw new Error('No se pudo registrar la importación.');

  await tx
    .insert(farmacia)
    .values(
      filas.map((fila) => ({
        codigo: fila.codigo,
        nombre: fila.nombre,
        direccion: fila.direccion,
        latitud: fila.latitud,
        longitud: fila.longitud,
        municipioId,
        estadoId: estado.id,
        fuenteId: fuenteDe(fila),
        enlaceOriginal: fila.enlaceOriginal,
        importacionId,
        reportadoEn: fila.reportadoEn ? new Date(fila.reportadoEn) : null,
      })),
    )
    .onConflictDoNothing({ target: farmacia.codigo });

  const guardadas = await tx
    .select({ id: farmacia.id, codigo: farmacia.codigo })
    .from(farmacia)
    .where(
      inArray(
        farmacia.codigo,
        filas.map((fila) => fila.codigo),
      ),
    );
  const porCodigo = new Map(guardadas.map((fila) => [fila.codigo, fila.id]));

  const caracteristicas = await tx.select({ id: caracteristica.id, codigo: caracteristica.codigo }).from(caracteristica);
  const caracteristicaPorCodigo = new Map(caracteristicas.map((fila) => [fila.codigo, fila.id]));

  const valores = filas.flatMap((fila) => {
    const farmaciaId = porCodigo.get(fila.codigo);
    if (!farmaciaId || !fila.caracteristicas) return [];
    return Object.entries(fila.caracteristicas).flatMap(([codigo, valor]) => {
      const caracteristicaId = caracteristicaPorCodigo.get(codigo);
      if (!caracteristicaId || valor === null || valor === undefined) return [];
      return [{ farmaciaId, caracteristicaId, valor }];
    });
  });
  if (valores.length > 0) {
    await tx.insert(farmaciaCaracteristica).values(valores).onConflictDoNothing();
  }

  const ids = [...porCodigo.values()];
  const observacionesExistentes =
    ids.length === 0
      ? []
      : await tx
          .select({ farmaciaId: observacion.farmaciaId, texto: observacion.texto })
          .from(observacion)
          .where(inArray(observacion.farmaciaId, ids));
  const yaEsta = new Set(observacionesExistentes.map((fila) => `${fila.farmaciaId}::${fila.texto}`));
  const nuevas = filas.flatMap((fila) => {
    const farmaciaId = porCodigo.get(fila.codigo);
    const texto = fila.observacion?.trim();
    if (!farmaciaId || !texto || yaEsta.has(`${farmaciaId}::${texto}`)) return [];
    return [{ farmaciaId, texto, usuarioId }];
  });
  if (nuevas.length > 0) await tx.insert(observacion).values(nuevas);

  await tx.execute(sql`
    SELECT setval(
      'farmacia_codigo_seq',
      GREATEST(
        COALESCE((SELECT MAX((substring(codigo FROM '^F-([0-9]+)$'))::int) FROM farmacia), 1),
        (SELECT last_value FROM farmacia_codigo_seq)
      )
    )
  `);
  console.log(`Farmacias de la semilla: ${filas.length}. Secuencia ajustada.`);
}

try {
  await main();
} catch (error) {
  console.error('La semilla falló.');
  console.error(error instanceof Error ? error.message : 'Error desconocido');
  process.exitCode = 1;
}
