import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { CampoAdicional, TipoCampo } from '@farmacia/shared';
import { esTipoCampo, opcionesDe } from '../common/campos.js';
import { esViolacionUnica } from '../common/postgres.js';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { campoAdicional, farmaciaCampoValor } from '../database/schema/index.js';

export interface GuardarCampoRepo {
  codigo: string;
  etiqueta: string;
  tipo: TipoCampo;
  opciones: string[] | null;
  ayuda: string | null;
  visiblePublico: boolean;
  orden: number;
  activo: boolean;
}

type FilaCampo = typeof campoAdicional.$inferSelect;

@Injectable()
export class CampoRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async listar(): Promise<CampoAdicional[]> {
    const filas = await this.db
      .select()
      .from(campoAdicional)
      .orderBy(asc(campoAdicional.orden), asc(campoAdicional.etiqueta));
    return filas.flatMap((fila) => {
      const campo = this.aCampo(fila);
      return campo ? [campo] : [];
    });
  }

  async obtener(id: number): Promise<CampoAdicional | null> {
    const [fila] = await this.db.select().from(campoAdicional).where(eq(campoAdicional.id, id)).limit(1);
    return fila ? this.aCampo(fila) : null;
  }

  async obtenerPorCodigo(codigo: string): Promise<{ id: number } | null> {
    const [fila] = await this.db
      .select({ id: campoAdicional.id })
      .from(campoAdicional)
      .where(eq(campoAdicional.codigo, codigo))
      .limit(1);
    return fila ?? null;
  }

  /** Opciones pedidas que ya están guardadas como valor de alguna farmacia, en el mismo orden. */
  async opcionesEnUso(campoId: number, opciones: readonly string[]): Promise<string[]> {
    if (opciones.length === 0) return [];
    const filas = await this.db
      .selectDistinct({ valor: farmaciaCampoValor.valor })
      .from(farmaciaCampoValor)
      .where(and(eq(farmaciaCampoValor.campoId, campoId), inArray(farmaciaCampoValor.valor, [...opciones])));
    const usadas = new Set(filas.map((fila) => fila.valor));
    return opciones.filter((opcion) => usadas.has(opcion));
  }

  async contarValores(campoId: number): Promise<number> {
    const [fila] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(farmaciaCampoValor)
      .where(eq(farmaciaCampoValor.campoId, campoId));
    return Number(fila?.total ?? 0);
  }

  async crear(datos: GuardarCampoRepo): Promise<{ id: number } | { duplicado: true }> {
    try {
      const [fila] = await this.db.insert(campoAdicional).values(datos).returning({ id: campoAdicional.id });
      if (!fila) throw new Error('No se pudo crear el campo.');
      return { id: fila.id };
    } catch (error) {
      if (esViolacionUnica(error)) return { duplicado: true };
      throw error;
    }
  }

  async actualizar(id: number, datos: Omit<GuardarCampoRepo, 'codigo'>): Promise<void> {
    await this.db.update(campoAdicional).set(datos).where(eq(campoAdicional.id, id));
  }

  /** Borrado lógico: los valores guardados se conservan. */
  async desactivar(id: number): Promise<CampoAdicional | null> {
    const [fila] = await this.db
      .update(campoAdicional)
      .set({ activo: false })
      .where(and(eq(campoAdicional.id, id)))
      .returning();
    return fila ? this.aCampo(fila) : null;
  }

  private aCampo(fila: FilaCampo): CampoAdicional | null {
    if (!esTipoCampo(fila.tipo)) return null;
    return {
      id: fila.id,
      codigo: fila.codigo,
      etiqueta: fila.etiqueta,
      tipo: fila.tipo,
      opciones: opcionesDe(fila.opciones),
      ayuda: fila.ayuda,
      visiblePublico: fila.visiblePublico,
      orden: fila.orden,
      activo: fila.activo,
    };
  }
}
