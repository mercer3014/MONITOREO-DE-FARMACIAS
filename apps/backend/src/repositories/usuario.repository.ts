import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, ne, sql, type SQL } from 'drizzle-orm';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { permiso, rol, rolPermiso, usuario } from '../database/schema/index.js';
import { esViolacionUnica } from '../common/postgres.js';
import type { UsuarioAuth, UsuarioCuenta, UsuarioDetalle } from '../models/usuario.model.js';
import { resolverPermisos } from '../security/permisos.js';

interface FilaAuth {
  id: string;
  correo: string;
  nombre: string;
  rol: string;
  esSistema: boolean;
  activo: boolean;
  contrasenaHash: string;
  intentosFallidos: number;
  bloqueadoHasta: Date | null;
  debeCambiarContrasena: boolean;
  permiso: string | null;
}

export interface FiltroUsuariosRepo {
  q?: string;
  pagina: number;
  porPagina: number;
}

export interface NuevaCuenta {
  correo: string;
  nombre: string;
  contrasenaHash: string;
  rolId: number;
}

export interface CambiosCuenta {
  nombre?: string;
  rolId?: number;
  activo?: boolean;
}

function patron(q: string): string {
  return `%${q.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`;
}

@Injectable()
export class UsuarioRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async buscarPorCorreo(correo: string): Promise<UsuarioAuth | null> {
    const filas = await this.seleccionAuth().where(sql`lower(${usuario.correo}) = ${correo.toLowerCase()}`);
    return this.agruparAuth(filas);
  }

  async buscarPorId(id: string): Promise<UsuarioCuenta | null> {
    const auth = await this.buscarAuthPorId(id);
    if (!auth) return null;
    return {
      id: auth.id,
      correo: auth.correo,
      nombre: auth.nombre,
      rol: auth.rol,
      permisos: auth.permisos,
      esSistema: auth.esSistema,
      debeCambiarContrasena: auth.debeCambiarContrasena,
      activo: auth.activo,
      bloqueadoHasta: auth.bloqueadoHasta,
    };
  }

  async buscarAuthPorId(id: string): Promise<UsuarioAuth | null> {
    const filas = await this.seleccionAuth().where(eq(usuario.id, id));
    return this.agruparAuth(filas);
  }

  async existeCorreo(correo: string): Promise<boolean> {
    const [fila] = await this.db
      .select({ id: usuario.id })
      .from(usuario)
      .where(sql`lower(${usuario.correo}) = ${correo.toLowerCase()}`)
      .limit(1);
    return Boolean(fila);
  }

  async listar(filtro: FiltroUsuariosRepo): Promise<{ filas: UsuarioDetalle[]; total: number }> {
    const where = filtro.q ? this.condicionBusqueda(filtro.q) : undefined;
    const [conteo] = await this.db.select({ total: sql<number>`count(*)::int` }).from(usuario).where(where);
    const filas = await this.db
      .select({
        id: usuario.id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        rolId: rol.id,
        rolCodigo: rol.codigo,
        rolNombre: rol.nombre,
        rolEsSistema: rol.esSistema,
        activo: usuario.activo,
        bloqueadoHasta: usuario.bloqueadoHasta,
        debeCambiarContrasena: usuario.debeCambiarContrasena,
        ultimoAccesoEn: usuario.ultimoAccesoEn,
        creadoEn: usuario.creadoEn,
      })
      .from(usuario)
      .innerJoin(rol, eq(usuario.rolId, rol.id))
      .where(where)
      .orderBy(asc(usuario.nombre), asc(usuario.correo))
      .limit(filtro.porPagina)
      .offset((filtro.pagina - 1) * filtro.porPagina);
    return {
      total: Number(conteo?.total ?? 0),
      filas: filas.map((fila) => ({
        id: fila.id,
        correo: fila.correo,
        nombre: fila.nombre,
        rol: { id: fila.rolId, codigo: fila.rolCodigo, nombre: fila.rolNombre, esSistema: fila.rolEsSistema },
        activo: fila.activo,
        bloqueadoHasta: fila.bloqueadoHasta,
        debeCambiarContrasena: fila.debeCambiarContrasena,
        ultimoAccesoEn: fila.ultimoAccesoEn,
        creadoEn: fila.creadoEn,
      })),
    };
  }

  async obtener(id: string): Promise<UsuarioDetalle | null> {
    const [fila] = await this.db
      .select({
        id: usuario.id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        rolId: rol.id,
        rolCodigo: rol.codigo,
        rolNombre: rol.nombre,
        rolEsSistema: rol.esSistema,
        activo: usuario.activo,
        bloqueadoHasta: usuario.bloqueadoHasta,
        debeCambiarContrasena: usuario.debeCambiarContrasena,
        ultimoAccesoEn: usuario.ultimoAccesoEn,
        creadoEn: usuario.creadoEn,
      })
      .from(usuario)
      .innerJoin(rol, eq(usuario.rolId, rol.id))
      .where(eq(usuario.id, id))
      .limit(1);
    if (!fila) return null;
    return {
      id: fila.id,
      correo: fila.correo,
      nombre: fila.nombre,
      rol: { id: fila.rolId, codigo: fila.rolCodigo, nombre: fila.rolNombre, esSistema: fila.rolEsSistema },
      activo: fila.activo,
      bloqueadoHasta: fila.bloqueadoHasta,
      debeCambiarContrasena: fila.debeCambiarContrasena,
      ultimoAccesoEn: fila.ultimoAccesoEn,
      creadoEn: fila.creadoEn,
    };
  }

  /** `duplicado` si el índice único de correo rechaza la fila. */
  async crear(datos: NuevaCuenta): Promise<{ id: string } | { duplicado: true }> {
    try {
      const [fila] = await this.db
        .insert(usuario)
        .values({
          correo: datos.correo,
          nombre: datos.nombre,
          contrasenaHash: datos.contrasenaHash,
          rolId: datos.rolId,
          debeCambiarContrasena: true,
        })
        .returning({ id: usuario.id });
      if (!fila) throw new Error('No se pudo crear el usuario.');
      return { id: fila.id };
    } catch (error) {
      if (esViolacionUnica(error)) return { duplicado: true };
      throw error;
    }
  }

  /**
   * Guarda la cuenta y, si esa escritura dejaría el sistema sin un administrador
   * activo, no escribe. El conteo va en la misma transacción que el UPDATE:
   * antes se bloquean las filas de usuarios con rol de sistema, para que dos
   * bajas simultáneas no pasen las dos el conteo.
   */
  async actualizar(
    id: string,
    cambios: CambiosCuenta,
    destinoEsSistema: boolean,
  ): Promise<'ok' | 'sin_administrador'> {
    return this.db.transaction(async (tx) => {
      await tx
        .select({ id: usuario.id })
        .from(usuario)
        .innerJoin(rol, eq(usuario.rolId, rol.id))
        .where(eq(rol.esSistema, true))
        .orderBy(asc(usuario.id))
        .for('update', { of: usuario });

      const [fila] = await tx
        .select({ activo: usuario.activo, esSistema: rol.esSistema })
        .from(usuario)
        .innerJoin(rol, eq(usuario.rolId, rol.id))
        .where(eq(usuario.id, id))
        .limit(1);

      const activoSiguiente = cambios.activo ?? fila?.activo ?? true;
      const eraAdminActivo = Boolean(fila?.activo && fila.esSistema);
      const seraAdminActivo = destinoEsSistema && activoSiguiente;
      if (eraAdminActivo && !seraAdminActivo) {
        const [conteo] = await tx
          .select({ total: sql<number>`count(*)::int` })
          .from(usuario)
          .innerJoin(rol, eq(usuario.rolId, rol.id))
          .where(and(eq(usuario.activo, true), eq(rol.esSistema, true), ne(usuario.id, id)));
        if (Number(conteo?.total ?? 0) < 1) return 'sin_administrador';
      }

      await tx
        .update(usuario)
        .set({ ...cambios, actualizadoEn: new Date() })
        .where(eq(usuario.id, id));
      return 'ok';
    });
  }

  async guardarContrasena(
    id: string,
    contrasenaHash: string,
    opciones: { debeCambiarContrasena: boolean; limpiarBloqueo: boolean },
  ): Promise<void> {
    await this.db
      .update(usuario)
      .set({
        contrasenaHash,
        debeCambiarContrasena: opciones.debeCambiarContrasena,
        actualizadoEn: new Date(),
        ...(opciones.limpiarBloqueo ? { intentosFallidos: 0, bloqueadoHasta: null } : {}),
      })
      .where(eq(usuario.id, id));
  }

  async desbloquear(id: string): Promise<void> {
    await this.db
      .update(usuario)
      .set({ intentosFallidos: 0, bloqueadoHasta: null, actualizadoEn: new Date() })
      .where(eq(usuario.id, id));
  }

  async guardarIntentos(id: string, intentos: number, bloqueadoHasta: Date | null): Promise<void> {
    await this.db
      .update(usuario)
      .set({ intentosFallidos: intentos, bloqueadoHasta, actualizadoEn: new Date() })
      .where(eq(usuario.id, id));
  }

  async registrarAcceso(id: string): Promise<void> {
    await this.db
      .update(usuario)
      .set({
        intentosFallidos: 0,
        bloqueadoHasta: null,
        ultimoAccesoEn: new Date(),
        actualizadoEn: new Date(),
      })
      .where(eq(usuario.id, id));
  }

  private seleccionAuth() {
    return this.db
      .select({
        id: usuario.id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        rol: rol.codigo,
        esSistema: rol.esSistema,
        activo: usuario.activo,
        contrasenaHash: usuario.contrasenaHash,
        intentosFallidos: usuario.intentosFallidos,
        bloqueadoHasta: usuario.bloqueadoHasta,
        debeCambiarContrasena: usuario.debeCambiarContrasena,
        permiso: permiso.codigo,
      })
      .from(usuario)
      .innerJoin(rol, eq(usuario.rolId, rol.id))
      .leftJoin(rolPermiso, eq(rolPermiso.rolId, rol.id))
      .leftJoin(permiso, eq(rolPermiso.permisoId, permiso.id));
  }

  private agruparAuth(filas: FilaAuth[]): UsuarioAuth | null {
    const primera = filas[0];
    if (!primera) return null;
    const codigos = filas.flatMap((fila) => (fila.permiso ? [fila.permiso] : []));
    return {
      id: primera.id,
      correo: primera.correo,
      nombre: primera.nombre,
      rol: primera.rol,
      esSistema: primera.esSistema,
      activo: primera.activo,
      contrasenaHash: primera.contrasenaHash,
      intentosFallidos: primera.intentosFallidos,
      bloqueadoHasta: primera.bloqueadoHasta,
      debeCambiarContrasena: primera.debeCambiarContrasena,
      permisos: resolverPermisos(primera.esSistema, codigos),
    };
  }

  private condicionBusqueda(q: string): SQL {
    const texto = patron(q);
    return sql`(
      unaccent(lower(${usuario.nombre})) ILIKE unaccent(lower(${texto})) ESCAPE '\\'
      OR unaccent(lower(${usuario.correo})) ILIKE unaccent(lower(${texto})) ESCAPE '\\'
    )`;
  }
}
