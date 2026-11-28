import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { auditoria, usuario } from '../database/schema/index.js';
import type { RegistroAuditoria } from '../models/catalogo.model.js';
import { normalizarIp } from '../security/ip.js';

export interface FiltroBitacoraRepo {
  usuarioId?: string;
  accion?: string;
  entidad?: string;
  desde?: string;
  hasta?: string;
  pagina: number;
  porPagina: number;
}

export interface FilaBitacora {
  id: number;
  creadoEn: Date;
  usuarioId: string | null;
  usuarioNombre: string | null;
  usuarioCorreo: string | null;
  accion: string;
  entidad: string;
  entidadId: string | null;
  datos: unknown;
  ip: string | null;
}

@Injectable()
export class AuditoriaRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async registrar(registro: RegistroAuditoria): Promise<void> {
    await this.db.insert(auditoria).values({
      usuarioId: registro.usuarioId,
      accion: registro.accion,
      entidad: registro.entidad,
      entidadId: registro.entidadId ?? null,
      datos: registro.datos ?? null,
      ip: normalizarIp(registro.ip),
    });
  }

  async listar(filtro: FiltroBitacoraRepo): Promise<{ filas: FilaBitacora[]; total: number }> {
    const where = this.condiciones(filtro);
    const [conteo] = await this.db.select({ total: sql<number>`count(*)::int` }).from(auditoria).where(where);
    const filas = await this.db
      .select({
        id: auditoria.id,
        creadoEn: auditoria.creadoEn,
        usuarioId: auditoria.usuarioId,
        usuarioNombre: usuario.nombre,
        usuarioCorreo: usuario.correo,
        accion: auditoria.accion,
        entidad: auditoria.entidad,
        entidadId: auditoria.entidadId,
        datos: auditoria.datos,
        ip: auditoria.ip,
      })
      .from(auditoria)
      .leftJoin(usuario, eq(auditoria.usuarioId, usuario.id))
      .where(where)
      .orderBy(desc(auditoria.creadoEn), desc(auditoria.id))
      .limit(filtro.porPagina)
      .offset((filtro.pagina - 1) * filtro.porPagina);
    return { filas, total: Number(conteo?.total ?? 0) };
  }

  async acciones(): Promise<string[]> {
    const filas = await this.db
      .selectDistinct({ accion: auditoria.accion })
      .from(auditoria)
      .orderBy(asc(auditoria.accion));
    return filas.map((fila) => fila.accion);
  }

  private condiciones(filtro: FiltroBitacoraRepo): SQL | undefined {
    const partes: SQL[] = [];
    if (filtro.usuarioId) partes.push(eq(auditoria.usuarioId, filtro.usuarioId));
    if (filtro.accion) partes.push(eq(auditoria.accion, filtro.accion));
    if (filtro.entidad) partes.push(eq(auditoria.entidad, filtro.entidad));
    if (filtro.desde) partes.push(sql`${auditoria.creadoEn} >= ${filtro.desde}::date`);
    if (filtro.hasta) partes.push(sql`${auditoria.creadoEn} < (${filtro.hasta}::date + interval '1 day')`);
    return partes.length > 0 ? and(...partes) : undefined;
  }
}
