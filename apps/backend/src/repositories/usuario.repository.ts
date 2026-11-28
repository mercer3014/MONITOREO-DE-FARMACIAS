import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import type { Rol } from '@farmacia/shared';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { rol, usuario } from '../database/schema/index.js';
import type { UsuarioAuth, UsuarioCuenta } from '../models/usuario.model.js';

function esRol(valor: string): valor is Rol {
  return valor === 'administrador' || valor === 'editor';
}

@Injectable()
export class UsuarioRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async buscarPorCorreo(correo: string): Promise<UsuarioAuth | null> {
    const [fila] = await this.db
      .select({
        id: usuario.id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        rol: rol.codigo,
        activo: usuario.activo,
        contrasenaHash: usuario.contrasenaHash,
        intentosFallidos: usuario.intentosFallidos,
        bloqueadoHasta: usuario.bloqueadoHasta,
      })
      .from(usuario)
      .innerJoin(rol, eq(usuario.rolId, rol.id))
      .where(sql`lower(${usuario.correo}) = ${correo.toLowerCase()}`)
      .limit(1);
    if (!fila || !esRol(fila.rol)) return null;
    return { ...fila, rol: fila.rol };
  }

  /**
   * Devuelve la cuenta aunque esté inactiva o bloqueada.
   * Quien la use (el guard y `renovar`) decide si la sesión sigue vigente.
   */
  async buscarPorId(id: string): Promise<UsuarioCuenta | null> {
    const [fila] = await this.db
      .select({
        id: usuario.id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        rol: rol.codigo,
        activo: usuario.activo,
        bloqueadoHasta: usuario.bloqueadoHasta,
      })
      .from(usuario)
      .innerJoin(rol, eq(usuario.rolId, rol.id))
      .where(eq(usuario.id, id))
      .limit(1);
    if (!fila || !esRol(fila.rol)) return null;
    return {
      id: fila.id,
      correo: fila.correo,
      nombre: fila.nombre,
      rol: fila.rol,
      activo: fila.activo,
      bloqueadoHasta: fila.bloqueadoHasta,
    };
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
}
