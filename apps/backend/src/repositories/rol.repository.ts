import { Inject, Injectable } from '@nestjs/common';
import { asc, eq, inArray, sql } from 'drizzle-orm';
import type { RolAdmin } from '@farmacia/shared';
import { esViolacionUnica } from '../common/postgres.js';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { permiso, rol, rolPermiso, usuario } from '../database/schema/index.js';
import { resolverPermisos } from '../security/permisos.js';

export interface GuardarRolRepo {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  permisoIds: number[];
}

@Injectable()
export class RolRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async listarPermisos(): Promise<{ codigo: string; nombre: string; modulo: string }[]> {
    return this.db
      .select({ codigo: permiso.codigo, nombre: permiso.nombre, modulo: permiso.modulo })
      .from(permiso)
      .orderBy(asc(permiso.modulo), asc(permiso.nombre));
  }

  async listar(): Promise<RolAdmin[]> {
    const roles = await this.db.select().from(rol).orderBy(asc(rol.nombre));
    if (roles.length === 0) return [];
    const ids = roles.map((fila) => fila.id);
    const [conteos, vinculos] = await Promise.all([
      this.db
        .select({ rolId: usuario.rolId, total: sql<number>`count(*)::int` })
        .from(usuario)
        .where(inArray(usuario.rolId, ids))
        .groupBy(usuario.rolId),
      this.db
        .select({ rolId: rolPermiso.rolId, codigo: permiso.codigo })
        .from(rolPermiso)
        .innerJoin(permiso, eq(rolPermiso.permisoId, permiso.id))
        .where(inArray(rolPermiso.rolId, ids)),
    ]);
    const usuariosPorRol = new Map(conteos.map((fila) => [fila.rolId, Number(fila.total)]));
    const permisosPorRol = new Map<number, string[]>();
    for (const vinculo of vinculos) {
      const lista = permisosPorRol.get(vinculo.rolId) ?? [];
      lista.push(vinculo.codigo);
      permisosPorRol.set(vinculo.rolId, lista);
    }
    return roles.map((fila) => this.aRol(fila, permisosPorRol.get(fila.id) ?? [], usuariosPorRol.get(fila.id) ?? 0));
  }

  async obtener(id: number): Promise<RolAdmin | null> {
    const [fila] = await this.db.select().from(rol).where(eq(rol.id, id)).limit(1);
    if (!fila) return null;
    const [permisos, conteo] = await Promise.all([
      this.db
        .select({ codigo: permiso.codigo })
        .from(rolPermiso)
        .innerJoin(permiso, eq(rolPermiso.permisoId, permiso.id))
        .where(eq(rolPermiso.rolId, id)),
      this.contarUsuarios(id),
    ]);
    return this.aRol(
      fila,
      permisos.map((item) => item.codigo),
      conteo,
    );
  }

  async obtenerPorCodigo(codigo: string): Promise<{ id: number } | null> {
    const [fila] = await this.db.select({ id: rol.id }).from(rol).where(eq(rol.codigo, codigo)).limit(1);
    return fila ?? null;
  }

  async idsPermiso(codigos: string[]): Promise<Map<string, number>> {
    if (codigos.length === 0) return new Map();
    const filas = await this.db
      .select({ id: permiso.id, codigo: permiso.codigo })
      .from(permiso)
      .where(inArray(permiso.codigo, codigos));
    return new Map(filas.map((fila) => [fila.codigo, fila.id]));
  }

  async contarUsuarios(rolId: number): Promise<number> {
    const [fila] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(usuario)
      .where(eq(usuario.rolId, rolId));
    return Number(fila?.total ?? 0);
  }

  async crear(datos: GuardarRolRepo): Promise<{ id: number } | { duplicado: true }> {
    try {
      return await this.db.transaction(async (tx) => {
        const [creado] = await tx
          .insert(rol)
          .values({
            codigo: datos.codigo,
            nombre: datos.nombre,
            descripcion: datos.descripcion,
            esSistema: false,
          })
          .returning({ id: rol.id });
        if (!creado) throw new Error('No se pudo crear el rol.');
        await this.reemplazarPermisos(tx, creado.id, datos.permisoIds);
        return { id: creado.id };
      });
    } catch (error) {
      if (esViolacionUnica(error)) return { duplicado: true };
      throw error;
    }
  }

  async actualizar(id: number, datos: Omit<GuardarRolRepo, 'codigo'>): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(rol)
        .set({ nombre: datos.nombre, descripcion: datos.descripcion })
        .where(eq(rol.id, id));
      await this.reemplazarPermisos(tx, id, datos.permisoIds);
    });
  }

  async eliminar(id: number): Promise<void> {
    await this.db.delete(rol).where(eq(rol.id, id));
  }

  private async reemplazarPermisos(
    tx: Parameters<Parameters<BaseDatos['transaction']>[0]>[0],
    rolId: number,
    permisoIds: number[],
  ): Promise<void> {
    await tx.delete(rolPermiso).where(eq(rolPermiso.rolId, rolId));
    if (permisoIds.length === 0) return;
    await tx.insert(rolPermiso).values(permisoIds.map((permisoId) => ({ rolId, permisoId })));
  }

  private aRol(
    fila: { id: number; codigo: string; nombre: string; descripcion: string | null; esSistema: boolean },
    codigos: string[],
    usuarios: number,
  ): RolAdmin {
    return {
      id: fila.id,
      codigo: fila.codigo,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      esSistema: fila.esSistema,
      permisos: resolverPermisos(fila.esSistema, codigos),
      usuarios,
    };
  }
}
