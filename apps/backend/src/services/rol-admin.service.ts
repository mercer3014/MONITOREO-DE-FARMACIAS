import { Injectable } from '@nestjs/common';
import { CODIGOS_PERMISO, type CodigoPermiso, type PermisoInfo, type RolAdmin } from '@farmacia/shared';
import { cambiosDe } from '../common/cambios.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import type { GuardarRol } from '../dtos/administracion.dto.js';
import type { ActorAdmin } from '../models/usuario.model.js';
import { RolRepository } from '../repositories/rol.repository.js';
import { AuditoriaService } from './auditoria.service.js';

const CODIGO_ROL_MAX = 40;

@Injectable()
export class RolAdminService {
  constructor(
    private readonly roles: RolRepository,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listarPermisos(): Promise<PermisoInfo[]> {
    const filas = await this.roles.listarPermisos();
    const validos = new Set<string>(CODIGOS_PERMISO);
    return filas.filter((fila): fila is PermisoInfo => validos.has(fila.codigo));
  }

  listar(): Promise<RolAdmin[]> {
    return this.roles.listar();
  }

  async crear(datos: GuardarRol, actor: ActorAdmin, ip?: string | null): Promise<RolAdmin> {
    this.exigirLargo(datos.codigo);
    this.exigirDelegacion(actor, datos.permisos);
    if (await this.roles.obtenerPorCodigo(datos.codigo)) {
      throw new ErrorAplicacion(409, 'codigo_en_uso', 'Ya existe un rol con ese código.');
    }
    const permisoIds = await this.idsPermiso(datos.permisos);
    const creado = await this.roles.crear({
      codigo: datos.codigo,
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      permisoIds,
    });
    if ('duplicado' in creado) {
      throw new ErrorAplicacion(409, 'codigo_en_uso', 'Ya existe un rol con ese código.');
    }
    const rol = await this.exigir(creado.id);
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: 'rol.crear',
      entidad: 'rol',
      entidadId: String(rol.id),
      datos: { codigo: rol.codigo, nombre: rol.nombre, permisos: rol.permisos },
      ip,
    });
    return rol;
  }

  async actualizar(id: number, datos: GuardarRol, actor: ActorAdmin, ip?: string | null): Promise<RolAdmin> {
    const actual = await this.exigir(id);
    if (actual.esSistema) {
      throw new ErrorAplicacion(409, 'rol_de_sistema', 'Los roles de sistema no se pueden modificar.');
    }
    this.exigirRolAjeno(actor, actual);
    this.exigirDelegacion(actor, datos.permisos);
    const permisoIds = await this.idsPermiso(datos.permisos);
    const despues = {
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      permisos: [...datos.permisos].sort(),
    };
    const cambios = cambiosDe(
      {
        nombre: actual.nombre,
        descripcion: actual.descripcion,
        permisos: [...actual.permisos].sort(),
      },
      despues,
    );
    if (Object.keys(cambios).length === 0) return actual;
    await this.roles.actualizar(id, { nombre: despues.nombre, descripcion: despues.descripcion, permisoIds });
    const rol = await this.exigir(id);
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: 'rol.editar',
      entidad: 'rol',
      entidadId: String(id),
      datos: { codigo: actual.codigo, cambios },
      ip,
    });
    return rol;
  }

  async eliminar(id: number, actor: ActorAdmin, ip?: string | null): Promise<{ eliminado: true }> {
    const actual = await this.exigir(id);
    if (actual.esSistema) {
      throw new ErrorAplicacion(409, 'rol_de_sistema', 'Los roles de sistema no se pueden modificar.');
    }
    this.exigirRolAjeno(actor, actual);
    if (actual.usuarios > 0) {
      throw new ErrorAplicacion(409, 'rol_en_uso', 'El rol tiene usuarios asignados.');
    }
    await this.roles.eliminar(id);
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: 'rol.eliminar',
      entidad: 'rol',
      entidadId: String(id),
      datos: { codigo: actual.codigo, nombre: actual.nombre },
      ip,
    });
    return { eliminado: true };
  }

  private async exigir(id: number): Promise<RolAdmin> {
    const rol = await this.roles.obtener(id);
    if (!rol) throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró el rol.');
    return rol;
  }

  /** Un rol que no es de sistema solo puede repartir permisos que ya tiene. */
  private exigirDelegacion(actor: ActorAdmin, permisos: readonly CodigoPermiso[]): void {
    if (actor.esSistema) return;
    const propios = new Set<string>(actor.permisos);
    const ajenos = permisos.filter((codigo) => !propios.has(codigo));
    if (ajenos.length === 0) return;
    throw new ErrorAplicacion(
      403,
      'permiso_no_delegable',
      `No puedes conceder permisos que no tienes: ${ajenos.join(', ')}.`,
    );
  }

  /** Quien no es de sistema no edita ni borra el rol que tiene asignado. */
  private exigirRolAjeno(actor: ActorAdmin, rol: RolAdmin): void {
    if (actor.esSistema) return;
    if (actor.rol !== rol.codigo) return;
    throw new ErrorAplicacion(403, 'rol_propio', 'No puedes modificar tu propio rol.');
  }

  private exigirLargo(codigo: string): void {
    if (codigo.length > CODIGO_ROL_MAX) {
      throw new ErrorAplicacion(400, 'solicitud_invalida', 'El código del rol admite como máximo 40 caracteres.');
    }
  }

  private async idsPermiso(codigos: CodigoPermiso[]): Promise<number[]> {
    const mapa = await this.roles.idsPermiso(codigos);
    const faltantes = codigos.filter((codigo) => !mapa.has(codigo));
    if (faltantes.length > 0) {
      throw new ErrorAplicacion(422, 'permiso_desconocido', 'Hay permisos que todavía no están en el catálogo.');
    }
    return codigos.map((codigo) => mapa.get(codigo)!);
  }
}
