import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, ne, sql, type SQL } from 'drizzle-orm';
import { ESTADOS_FARMACIA, type EstadoFarmacia, type FuenteUbicacion, type ResumenAdmin } from '@farmacia/shared';
import { esTipoCampo } from '../common/campos.js';
import { DB, type BaseDatos } from '../database/database.provider.js';
import {
  campoAdicional,
  caracteristica,
  estadoFarmacia,
  farmacia,
  farmaciaCampoValor,
  farmaciaCaracteristica,
  fuenteUbicacion,
  nivelRiesgo,
  observacion,
} from '../database/schema/index.js';
import type {
  BBox,
  CambiosFarmacia,
  CampoValorDetalle,
  CampoValorParche,
  CaracteristicaValor,
  EstadisticasPublicas,
  FarmaciaCercana,
  FarmaciaDetalle,
  NuevaFarmacia,
} from '../models/farmacia.model.js';

interface FilaBase {
  id: string;
  codigo: string;
  nombre: string | null;
  direccion: string | null;
  latitud: number;
  longitud: number;
  estado: string;
  fuente: string;
  enlaceOriginal: string | null;
  nivelCodigo: string | null;
  nivelNombre: string | null;
  nivelColor: string | null;
  creadoEn: Date;
  actualizadoEn: Date;
  eliminadoEn: Date | null;
  creadoPor: string | null;
  actualizadoPor: string | null;
}

export interface FiltroAdmin {
  q?: string;
  estado?: EstadoFarmacia;
  pagina: number;
  porPagina: number;
}

export interface CaracteristicaParche {
  caracteristicaId: number;
  valor: boolean | null;
}

export interface ActualizarFarmaciaRepo {
  cambios: CambiosFarmacia;
  textoObservacion?: string;
  caracteristicas?: CaracteristicaParche[];
  campos?: CampoValorParche[];
}

type Tx = Parameters<Parameters<BaseDatos['transaction']>[0]>[0];

function patron(q: string): string {
  return `%${q.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`;
}

function condicionNombre(q: string): SQL {
  return sql`unaccent(lower(${farmacia.nombre})) ILIKE unaccent(lower(${patron(q)})) ESCAPE '\\'`;
}

function condicionBbox(bbox: BBox): SQL {
  return sql`ST_Intersects(${farmacia.ubicacion}, ST_MakeEnvelope(${bbox.oeste}, ${bbox.sur}, ${bbox.este}, ${bbox.norte}, 4326)::geography)`;
}

function punto(latitud: number, longitud: number): SQL {
  return sql`ST_SetSRID(ST_MakePoint(${longitud}, ${latitud}), 4326)::geography`;
}

@Injectable()
export class FarmaciaRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async listarPublicas(filtro: { q?: string; bbox?: BBox }): Promise<FarmaciaDetalle[]> {
    const condiciones: SQL[] = [isNull(farmacia.eliminadoEn), eq(estadoFarmacia.codigo, 'confirmada')];
    if (filtro.q) condiciones.push(condicionNombre(filtro.q));
    if (filtro.bbox) condiciones.push(condicionBbox(filtro.bbox));
    const filas = await this.base().where(and(...condiciones)).orderBy(desc(farmacia.creadoEn));
    return this.conRelaciones(filas);
  }

  async obtenerPorCodigo(codigo: string): Promise<FarmaciaDetalle | null> {
    const filas = await this.base().where(eq(farmacia.codigo, codigo)).limit(1);
    const [detalle] = await this.conRelaciones(filas);
    return detalle ?? null;
  }

  async obtenerPorId(id: string): Promise<FarmaciaDetalle | null> {
    const filas = await this.base().where(eq(farmacia.id, id)).limit(1);
    const [detalle] = await this.conRelaciones(filas);
    if (!detalle) return null;
    const ultimas = await this.ultimasObservaciones([detalle.id]);
    return { ...detalle, ultimaObservacion: ultimas.get(detalle.id) ?? null };
  }

  async listarAdmin(filtro: FiltroAdmin): Promise<{ filas: FarmaciaDetalle[]; total: number }> {
    const condiciones: SQL[] = [isNull(farmacia.eliminadoEn)];
    if (filtro.estado) condiciones.push(eq(estadoFarmacia.codigo, filtro.estado));
    if (filtro.q) condiciones.push(condicionNombre(filtro.q));
    const where = and(...condiciones);
    const [conteo] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(farmacia)
      .innerJoin(estadoFarmacia, eq(farmacia.estadoId, estadoFarmacia.id))
      .where(where);
    const filas = await this.base()
      .where(where)
      .orderBy(desc(farmacia.creadoEn), desc(farmacia.codigo))
      .limit(filtro.porPagina)
      .offset((filtro.pagina - 1) * filtro.porPagina);
    const detalles = await this.conRelaciones(filas);
    const ultimas = await this.ultimasObservaciones(detalles.map((fila) => fila.id));
    return {
      filas: detalles.map((fila) => ({
        ...fila,
        ultimaObservacion: ultimas.get(fila.id) ?? null,
      })),
      total: Number(conteo?.total ?? 0),
    };
  }

  async insertar(
    datos: NuevaFarmacia,
    textoObservacion: string | null,
    campos: CampoValorParche[] = [],
  ): Promise<string> {
    return this.db.transaction(async (tx) => {
      const [fila] = await tx
        .insert(farmacia)
        .values({
          nombre: datos.nombre,
          direccion: datos.direccion,
          latitud: datos.latitud,
          longitud: datos.longitud,
          estadoId: datos.estadoId,
          fuenteId: datos.fuenteId,
          enlaceOriginal: datos.enlaceOriginal,
          creadoPor: datos.creadoPor,
          actualizadoPor: datos.creadoPor,
        })
        .returning({ id: farmacia.id });
      if (!fila) throw new Error('No se pudo crear la farmacia.');
      if (textoObservacion) {
        await tx.insert(observacion).values({
          farmaciaId: fila.id,
          texto: textoObservacion,
          usuarioId: datos.creadoPor,
        });
      }
      await aplicarCampos(tx, fila.id, datos.creadoPor, campos);
      return fila.id;
    });
  }

  async actualizarCompleto(id: string, payload: ActualizarFarmaciaRepo): Promise<FarmaciaDetalle | null> {
    const { cambios, textoObservacion, caracteristicas, campos } = payload;
    const hayColumnas =
      cambios.nombre !== undefined ||
      cambios.direccion !== undefined ||
      cambios.latitud !== undefined ||
      cambios.longitud !== undefined ||
      cambios.estadoId !== undefined ||
      cambios.enlaceOriginal !== undefined;
    const hayRelaciones = Boolean(textoObservacion) || (caracteristicas?.length ?? 0) > 0 || (campos?.length ?? 0) > 0;

    const ok = await this.db.transaction(async (tx) => {
      const [existe] = await tx
        .select({ id: farmacia.id })
        .from(farmacia)
        .where(and(eq(farmacia.id, id), isNull(farmacia.eliminadoEn)))
        .limit(1);
      if (!existe) return false;

      if (hayColumnas || hayRelaciones) {
        const set: Record<string, unknown> = {
          actualizadoPor: cambios.actualizadoPor,
          actualizadoEn: new Date(),
        };
        if (cambios.nombre !== undefined) set.nombre = cambios.nombre;
        if (cambios.direccion !== undefined) set.direccion = cambios.direccion;
        if (cambios.latitud !== undefined) set.latitud = cambios.latitud;
        if (cambios.longitud !== undefined) set.longitud = cambios.longitud;
        if (cambios.estadoId !== undefined) set.estadoId = cambios.estadoId;
        if (cambios.enlaceOriginal !== undefined) set.enlaceOriginal = cambios.enlaceOriginal;
        await tx.update(farmacia).set(set).where(eq(farmacia.id, id));
      }

      if (textoObservacion) {
        const [ultima] = await tx
          .select({ texto: observacion.texto })
          .from(observacion)
          .where(eq(observacion.farmaciaId, id))
          .orderBy(desc(observacion.creadoEn))
          .limit(1);
        if (ultima?.texto !== textoObservacion) {
          await tx.insert(observacion).values({
            farmaciaId: id,
            texto: textoObservacion,
            usuarioId: cambios.actualizadoPor,
          });
        }
      }

      for (const parche of caracteristicas ?? []) {
        if (parche.valor === null) {
          await tx
            .delete(farmaciaCaracteristica)
            .where(
              and(
                eq(farmaciaCaracteristica.farmaciaId, id),
                eq(farmaciaCaracteristica.caracteristicaId, parche.caracteristicaId),
              ),
            );
        } else {
          await tx
            .insert(farmaciaCaracteristica)
            .values({
              farmaciaId: id,
              caracteristicaId: parche.caracteristicaId,
              valor: parche.valor,
              registradoPor: cambios.actualizadoPor,
              registradoEn: new Date(),
            })
            .onConflictDoUpdate({
              target: [farmaciaCaracteristica.farmaciaId, farmaciaCaracteristica.caracteristicaId],
              set: {
                valor: parche.valor,
                registradoPor: cambios.actualizadoPor,
                registradoEn: new Date(),
              },
            });
        }
      }

      await aplicarCampos(tx, id, cambios.actualizadoPor, campos ?? []);

      return true;
    });

    if (!ok) return null;
    return this.obtenerPorId(id);
  }

  async resumenAdmin(): Promise<ResumenAdmin> {
    const porEstado: ResumenAdmin['porEstado'] = Object.fromEntries(
      ESTADOS_FARMACIA.map((estado) => [estado, 0]),
    ) as ResumenAdmin['porEstado'];

    const filas = await this.db
      .select({
        codigo: estadoFarmacia.codigo,
        total: sql<number>`count(*)::int`,
      })
      .from(farmacia)
      .innerJoin(estadoFarmacia, eq(farmacia.estadoId, estadoFarmacia.id))
      .where(isNull(farmacia.eliminadoEn))
      .groupBy(estadoFarmacia.codigo);

    for (const fila of filas) {
      if (ESTADOS_FARMACIA.includes(fila.codigo as EstadoFarmacia)) {
        porEstado[fila.codigo as EstadoFarmacia] = Number(fila.total);
      }
    }

    const [totales] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(farmacia)
      .where(isNull(farmacia.eliminadoEn));

    const [recientes] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(farmacia)
      .where(and(isNull(farmacia.eliminadoEn), sql`${farmacia.creadoEn} >= now() - interval '7 days'`));

    return {
      total: Number(totales?.total ?? 0),
      porEstado,
      creadasUltimos7Dias: Number(recientes?.total ?? 0),
    };
  }

  async eliminar(id: string, usuarioId: string): Promise<{ codigo: string } | null> {
    const [fila] = await this.db
      .update(farmacia)
      .set({ eliminadoEn: new Date(), actualizadoEn: new Date(), actualizadoPor: usuarioId })
      .where(and(eq(farmacia.id, id), isNull(farmacia.eliminadoEn)))
      .returning({ codigo: farmacia.codigo });
    return fila ?? null;
  }

  async cercanas(latitud: number, longitud: number, excluirId?: string): Promise<FarmaciaCercana[]> {
    const referencia = punto(latitud, longitud);
    const filas = await this.db
      .select({
        codigo: farmacia.codigo,
        nombre: farmacia.nombre,
        latitud: farmacia.latitud,
        longitud: farmacia.longitud,
        distanciaMetros: sql<number>`ST_Distance(${farmacia.ubicacion}, ${referencia})`,
      })
      .from(farmacia)
      .where(
        and(
          isNull(farmacia.eliminadoEn),
          excluirId ? ne(farmacia.id, excluirId) : undefined,
          sql`ST_DWithin(${farmacia.ubicacion}, ${referencia}, 25)`,
        ),
      )
      .orderBy(sql`ST_Distance(${farmacia.ubicacion}, ${referencia})`);
    return filas.map((fila) => ({
      codigo: fila.codigo,
      nombre: fila.nombre,
      latitud: Number(fila.latitud),
      longitud: Number(fila.longitud),
      distanciaMetros: Math.round(Number(fila.distanciaMetros) * 10) / 10,
    }));
  }

  async estadisticas(): Promise<EstadisticasPublicas> {
    const [totales] = await this.db
      .select({
        farmacias: sql<number>`count(*)::int`,
        conNombre: sql<number>`count(*) FILTER (WHERE ${farmacia.nombre} IS NOT NULL AND btrim(${farmacia.nombre}) <> '')::int`,
      })
      .from(farmacia)
      .innerJoin(estadoFarmacia, eq(farmacia.estadoId, estadoFarmacia.id))
      .where(and(eq(estadoFarmacia.codigo, 'confirmada'), isNull(farmacia.eliminadoEn)));

    const porCaracteristica = await this.db
      .select({
        codigo: caracteristica.codigo,
        nombre: caracteristica.nombre,
        si: sql<number>`count(${farmacia.id}) FILTER (WHERE ${farmaciaCaracteristica.valor} IS TRUE)::int`,
        no: sql<number>`count(${farmacia.id}) FILTER (WHERE ${farmaciaCaracteristica.valor} IS FALSE)::int`,
        sinDato: sql<number>`count(${farmacia.id}) FILTER (WHERE ${farmacia.id} IS NOT NULL AND ${farmaciaCaracteristica.valor} IS NULL)::int`,
      })
      .from(caracteristica)
      .leftJoin(
        farmacia,
        sql`${farmacia.eliminadoEn} IS NULL AND ${farmacia.estadoId} = (SELECT id FROM ${estadoFarmacia} WHERE ${estadoFarmacia.codigo} = 'confirmada')`,
      )
      .leftJoin(
        farmaciaCaracteristica,
        and(
          eq(farmaciaCaracteristica.farmaciaId, farmacia.id),
          eq(farmaciaCaracteristica.caracteristicaId, caracteristica.id),
        ),
      )
      .where(eq(caracteristica.activa, true))
      .groupBy(caracteristica.id, caracteristica.codigo, caracteristica.nombre)
      .orderBy(asc(caracteristica.codigo));

    return {
      farmacias: Number(totales?.farmacias ?? 0),
      conNombre: Number(totales?.conNombre ?? 0),
      porCaracteristica: porCaracteristica.map((fila) => ({
        codigo: fila.codigo,
        nombre: fila.nombre,
        si: Number(fila.si),
        no: Number(fila.no),
        sinDato: Number(fila.sinDato),
      })),
    };
  }

  private base() {
    return this.db
      .select({
        id: farmacia.id,
        codigo: farmacia.codigo,
        nombre: farmacia.nombre,
        direccion: farmacia.direccion,
        latitud: farmacia.latitud,
        longitud: farmacia.longitud,
        estado: estadoFarmacia.codigo,
        fuente: fuenteUbicacion.codigo,
        enlaceOriginal: farmacia.enlaceOriginal,
        nivelCodigo: nivelRiesgo.codigo,
        nivelNombre: nivelRiesgo.nombre,
        nivelColor: nivelRiesgo.colorHex,
        creadoEn: farmacia.creadoEn,
        actualizadoEn: farmacia.actualizadoEn,
        eliminadoEn: farmacia.eliminadoEn,
        creadoPor: farmacia.creadoPor,
        actualizadoPor: farmacia.actualizadoPor,
      })
      .from(farmacia)
      .innerJoin(estadoFarmacia, eq(farmacia.estadoId, estadoFarmacia.id))
      .innerJoin(fuenteUbicacion, eq(farmacia.fuenteId, fuenteUbicacion.id))
      .leftJoin(nivelRiesgo, eq(farmacia.nivelRiesgoId, nivelRiesgo.id));
  }

  private async conRelaciones(filas: FilaBase[]): Promise<FarmaciaDetalle[]> {
    const ids = filas.map((fila) => fila.id);
    const [caracteristicas, campos] = await Promise.all([this.caracteristicasDe(ids), this.camposDe(ids)]);
    return filas.map((fila) => this.aDetalle(fila, caracteristicas.get(fila.id) ?? [], campos.get(fila.id) ?? []));
  }

  private async ultimasObservaciones(ids: string[]): Promise<Map<string, string>> {
    const mapa = new Map<string, string>();
    if (ids.length === 0) return mapa;
    const filas = await this.db
      .select({
        farmaciaId: observacion.farmaciaId,
        texto: observacion.texto,
        creadoEn: observacion.creadoEn,
      })
      .from(observacion)
      .where(inArray(observacion.farmaciaId, ids))
      .orderBy(observacion.farmaciaId, desc(observacion.creadoEn));
    for (const fila of filas) {
      if (!mapa.has(fila.farmaciaId)) mapa.set(fila.farmaciaId, fila.texto);
    }
    return mapa;
  }

  private async caracteristicasDe(ids: string[]): Promise<Map<string, CaracteristicaValor[]>> {
    const mapa = new Map<string, CaracteristicaValor[]>();
    if (ids.length === 0) return mapa;
    const filas = await this.db
      .select({
        farmaciaId: farmaciaCaracteristica.farmaciaId,
        codigo: caracteristica.codigo,
        nombre: caracteristica.nombre,
        valor: farmaciaCaracteristica.valor,
      })
      .from(farmaciaCaracteristica)
      .innerJoin(caracteristica, eq(farmaciaCaracteristica.caracteristicaId, caracteristica.id))
      .where(inArray(farmaciaCaracteristica.farmaciaId, ids))
      .orderBy(asc(caracteristica.codigo));
    for (const fila of filas) {
      const lista = mapa.get(fila.farmaciaId) ?? [];
      lista.push({ codigo: fila.codigo, nombre: fila.nombre, valor: fila.valor });
      mapa.set(fila.farmaciaId, lista);
    }
    return mapa;
  }

  private async camposDe(ids: string[]): Promise<Map<string, CampoValorDetalle[]>> {
    const mapa = new Map<string, CampoValorDetalle[]>();
    if (ids.length === 0) return mapa;
    const filas = await this.db
      .select({
        farmaciaId: farmaciaCampoValor.farmaciaId,
        codigo: campoAdicional.codigo,
        etiqueta: campoAdicional.etiqueta,
        tipo: campoAdicional.tipo,
        valor: farmaciaCampoValor.valor,
        visiblePublico: campoAdicional.visiblePublico,
      })
      .from(farmaciaCampoValor)
      .innerJoin(campoAdicional, eq(farmaciaCampoValor.campoId, campoAdicional.id))
      .where(and(inArray(farmaciaCampoValor.farmaciaId, ids), eq(campoAdicional.activo, true)))
      .orderBy(asc(campoAdicional.orden), asc(campoAdicional.etiqueta));
    for (const fila of filas) {
      if (!esTipoCampo(fila.tipo)) continue;
      const lista = mapa.get(fila.farmaciaId) ?? [];
      lista.push({
        codigo: fila.codigo,
        etiqueta: fila.etiqueta,
        tipo: fila.tipo,
        valor: fila.valor,
        visiblePublico: fila.visiblePublico,
      });
      mapa.set(fila.farmaciaId, lista);
    }
    return mapa;
  }

  private aDetalle(fila: FilaBase, caracteristicas: CaracteristicaValor[], campos: CampoValorDetalle[]): FarmaciaDetalle {
    return {
      id: fila.id,
      codigo: fila.codigo,
      nombre: fila.nombre,
      direccion: fila.direccion,
      latitud: Number(fila.latitud),
      longitud: Number(fila.longitud),
      estado: fila.estado as EstadoFarmacia,
      fuente: fila.fuente as FuenteUbicacion,
      enlaceOriginal: fila.enlaceOriginal,
      nivelRiesgo:
        fila.nivelCodigo && fila.nivelNombre && fila.nivelColor
          ? { codigo: fila.nivelCodigo, nombre: fila.nivelNombre, color: fila.nivelColor }
          : null,
      caracteristicas,
      campos,
      creadoEn: fila.creadoEn,
      actualizadoEn: fila.actualizadoEn,
      eliminadoEn: fila.eliminadoEn,
      creadoPor: fila.creadoPor,
      actualizadoPor: fila.actualizadoPor,
    };
  }
}

async function aplicarCampos(tx: Tx, farmaciaId: string, usuarioId: string, campos: CampoValorParche[]): Promise<void> {
  if (campos.length === 0) return;
  const borrar = campos.filter((campo) => campo.valor === null).map((campo) => campo.campoId);
  const poner = campos.flatMap((campo) =>
    campo.valor === null
      ? []
      : [{ farmaciaId, campoId: campo.campoId, valor: campo.valor, actualizadoPor: usuarioId }],
  );
  if (borrar.length > 0) {
    await tx
      .delete(farmaciaCampoValor)
      .where(and(eq(farmaciaCampoValor.farmaciaId, farmaciaId), inArray(farmaciaCampoValor.campoId, borrar)));
  }
  if (poner.length > 0) {
    await tx
      .insert(farmaciaCampoValor)
      .values(poner)
      .onConflictDoUpdate({
        target: [farmaciaCampoValor.farmaciaId, farmaciaCampoValor.campoId],
        set: {
          valor: sql`excluded.valor`,
          actualizadoPor: sql`excluded.actualizado_por`,
          actualizadoEn: sql`now()`,
        },
      });
  }
}
