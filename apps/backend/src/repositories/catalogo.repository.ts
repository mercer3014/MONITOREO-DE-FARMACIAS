import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { esTipoCampo, opcionesDe } from '../common/campos.js';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { campoAdicional, caracteristica, estadoFarmacia, fuenteUbicacion, nivelRiesgo } from '../database/schema/index.js';
import type { CampoActivo, CatalogosPublicos } from '../models/catalogo.model.js';

@Injectable()
export class CatalogoRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async idEstado(codigo: string): Promise<number | null> {
    const [fila] = await this.db
      .select({ id: estadoFarmacia.id })
      .from(estadoFarmacia)
      .where(eq(estadoFarmacia.codigo, codigo))
      .limit(1);
    return fila?.id ?? null;
  }

  async idFuente(codigo: string): Promise<number | null> {
    const [fila] = await this.db
      .select({ id: fuenteUbicacion.id })
      .from(fuenteUbicacion)
      .where(eq(fuenteUbicacion.codigo, codigo))
      .limit(1);
    return fila?.id ?? null;
  }

  async idsCaracteristica(codigos: string[]): Promise<Map<string, number>> {
    if (codigos.length === 0) return new Map();
    const filas = await this.db
      .select({ id: caracteristica.id, codigo: caracteristica.codigo })
      .from(caracteristica)
      .where(and(inArray(caracteristica.codigo, codigos), eq(caracteristica.activa, true)));
    return new Map(filas.map((fila) => [fila.codigo, fila.id]));
  }

  async camposActivos(codigos: string[]): Promise<CampoActivo[]> {
    if (codigos.length === 0) return [];
    const filas = await this.db
      .select({
        id: campoAdicional.id,
        codigo: campoAdicional.codigo,
        etiqueta: campoAdicional.etiqueta,
        tipo: campoAdicional.tipo,
        opciones: campoAdicional.opciones,
        visiblePublico: campoAdicional.visiblePublico,
      })
      .from(campoAdicional)
      .where(and(inArray(campoAdicional.codigo, codigos), eq(campoAdicional.activo, true)));
    return filas.flatMap((fila) => {
      if (!esTipoCampo(fila.tipo)) return [];
      return [
        {
          id: fila.id,
          codigo: fila.codigo,
          etiqueta: fila.etiqueta,
          tipo: fila.tipo,
          opciones: opcionesDe(fila.opciones),
          visiblePublico: fila.visiblePublico,
        },
      ];
    });
  }

  async listarPublicos(): Promise<CatalogosPublicos> {
    const caracteristicas = await this.db
      .select({
        codigo: caracteristica.codigo,
        nombre: caracteristica.nombre,
        descripcion: caracteristica.descripcion,
      })
      .from(caracteristica)
      .where(eq(caracteristica.activa, true))
      .orderBy(asc(caracteristica.nombre));
    const niveles = await this.db
      .select({
        codigo: nivelRiesgo.codigo,
        nombre: nivelRiesgo.nombre,
        color: nivelRiesgo.colorHex,
        orden: nivelRiesgo.orden,
      })
      .from(nivelRiesgo)
      .orderBy(asc(nivelRiesgo.orden));
    const campos = await this.db
      .select({
        codigo: campoAdicional.codigo,
        etiqueta: campoAdicional.etiqueta,
        tipo: campoAdicional.tipo,
        opciones: campoAdicional.opciones,
      })
      .from(campoAdicional)
      .where(and(eq(campoAdicional.activo, true), eq(campoAdicional.visiblePublico, true)))
      .orderBy(asc(campoAdicional.orden), asc(campoAdicional.etiqueta));
    return {
      caracteristicas,
      nivelesRiesgo: niveles,
      campos: campos.flatMap((fila) => {
        if (!esTipoCampo(fila.tipo)) return [];
        return [{ codigo: fila.codigo, etiqueta: fila.etiqueta, tipo: fila.tipo, opciones: opcionesDe(fila.opciones) }];
      }),
    };
  }
}
