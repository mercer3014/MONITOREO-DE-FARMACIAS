import { Injectable } from '@nestjs/common';
import { argon2id, hash } from 'argon2';
import type { UsuarioAdmin } from '@farmacia/shared';
import { cambiosDe } from '../common/cambios.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import type { ActualizarUsuario, CrearUsuario, FiltroUsuarios } from '../dtos/administracion.dto.js';
import type { ActorAdmin, UsuarioDetalle } from '../models/usuario.model.js';
import { RolRepository } from '../repositories/rol.repository.js';
import { UsuarioRepository } from '../repositories/usuario.repository.js';
import { AuditoriaService } from './auditoria.service.js';
import { AuthService } from './auth.service.js';

@Injectable()
export class UsuarioAdminService {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly roles: RolRepository,
    private readonly auth: AuthService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listar(filtro: FiltroUsuarios) {
    const q = filtro.q?.trim() || undefined;
    const { filas, total } = await this.usuarios.listar({
      q,
      pagina: filtro.pagina,
      porPagina: filtro.porPagina,
    });
    return { datos: filas.map(aUsuario), total, pagina: filtro.pagina, porPagina: filtro.porPagina };
  }

  async crear(datos: CrearUsuario, actor: ActorAdmin, ip?: string | null): Promise<UsuarioAdmin> {
    const rol = await this.roles.obtener(datos.rolId);
    if (!rol) throw new ErrorAplicacion(422, 'rol_desconocido', 'El rol indicado no existe.');
    if (rol.esSistema) this.exigirAdministradorDeSistema(actor);
    if (await this.usuarios.existeCorreo(datos.correo)) {
      throw new ErrorAplicacion(409, 'correo_en_uso', 'Ya existe un usuario con ese correo.');
    }
    const contrasenaHash = await hash(datos.contrasena, { type: argon2id });
    const creado = await this.usuarios.crear({
      correo: datos.correo,
      nombre: datos.nombre,
      contrasenaHash,
      rolId: rol.id,
    });
    if ('duplicado' in creado) {
      throw new ErrorAplicacion(409, 'correo_en_uso', 'Ya existe un usuario con ese correo.');
    }
    const usuario = await this.exigir(creado.id);
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: 'usuario.crear',
      entidad: 'usuario',
      entidadId: usuario.id,
      datos: { correo: usuario.correo, nombre: usuario.nombre, rol: usuario.rol.codigo },
      ip,
    });
    return aUsuario(usuario);
  }

  async actualizar(id: string, datos: ActualizarUsuario, actor: ActorAdmin, ip?: string | null): Promise<UsuarioAdmin> {
    const actual = await this.exigir(id);
    const rolDestino = datos.rolId !== undefined ? await this.exigirRol(datos.rolId) : actual.rol;
    if (actual.rol.esSistema || rolDestino.esSistema) this.exigirAdministradorDeSistema(actor);
    const siguiente = {
      nombre: datos.nombre ?? actual.nombre,
      rolId: rolDestino.id,
      activo: datos.activo ?? actual.activo,
    };
    const sinCambios =
      siguiente.nombre === actual.nombre && siguiente.rolId === actual.rol.id && siguiente.activo === actual.activo;
    if (sinCambios) return aUsuario(actual);

    if (actor.id === actual.id && actual.activo && !siguiente.activo) {
      throw new ErrorAplicacion(409, 'auto_desactivacion', 'No puedes desactivar tu propia cuenta.');
    }
    if (actor.id === actual.id && actual.rol.esSistema && !rolDestino.esSistema) {
      throw new ErrorAplicacion(409, 'auto_cambio_rol', 'No puedes quitarte el rol de administrador.');
    }

    const resultado = await this.usuarios.actualizar(
      actual.id,
      {
        nombre: siguiente.nombre,
        rolId: siguiente.rolId,
        activo: siguiente.activo,
      },
      rolDestino.esSistema,
    );
    if (resultado === 'sin_administrador') {
      throw new ErrorAplicacion(409, 'sin_administrador', 'Debe quedar al menos un administrador activo.');
    }
    if (actual.activo && !siguiente.activo) await this.auth.revocarTodas(actual.id);

    const guardado = await this.exigir(actual.id);
    const cambios = cambiosDe(
      { nombre: actual.nombre, rol: actual.rol.codigo, activo: actual.activo },
      { nombre: guardado.nombre, rol: guardado.rol.codigo, activo: guardado.activo },
    );
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: actual.activo && !guardado.activo ? 'usuario.desactivar' : 'usuario.editar',
      entidad: 'usuario',
      entidadId: actual.id,
      datos: { correo: actual.correo, cambios },
      ip,
    });
    return aUsuario(guardado);
  }

  async restablecer(id: string, contrasena: string, actor: ActorAdmin, ip?: string | null): Promise<UsuarioAdmin> {
    const actual = await this.exigir(id);
    if (actual.rol.esSistema) this.exigirAdministradorDeSistema(actor);
    const contrasenaHash = await hash(contrasena, { type: argon2id });
    await this.usuarios.guardarContrasena(actual.id, contrasenaHash, {
      debeCambiarContrasena: true,
      limpiarBloqueo: true,
    });
    await this.auth.revocarTodas(actual.id);
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: 'usuario.restablecer_contrasena',
      entidad: 'usuario',
      entidadId: actual.id,
      datos: { correo: actual.correo },
      ip,
    });
    return aUsuario(await this.exigir(actual.id));
  }

  async desbloquear(id: string, actor: ActorAdmin, ip?: string | null): Promise<UsuarioAdmin> {
    const actual = await this.exigir(id);
    if (actual.rol.esSistema) this.exigirAdministradorDeSistema(actor);
    await this.usuarios.desbloquear(actual.id);
    await this.auditoria.registrar({
      usuarioId: actor.id,
      accion: 'usuario.desbloquear',
      entidad: 'usuario',
      entidadId: actual.id,
      datos: { correo: actual.correo, bloqueadoHasta: actual.bloqueadoHasta?.toISOString() ?? null },
      ip,
    });
    return aUsuario(await this.exigir(actual.id));
  }

  private async exigir(id: string): Promise<UsuarioDetalle> {
    const usuario = await this.usuarios.obtener(id);
    if (!usuario) throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró el usuario.');
    return usuario;
  }

  private async exigirRol(id: number): Promise<UsuarioDetalle['rol']> {
    const rol = await this.roles.obtener(id);
    if (!rol) throw new ErrorAplicacion(422, 'rol_desconocido', 'El rol indicado no existe.');
    return { id: rol.id, codigo: rol.codigo, nombre: rol.nombre, esSistema: rol.esSistema };
  }

  private exigirAdministradorDeSistema(actor: ActorAdmin): void {
    if (actor.esSistema) return;
    throw new ErrorAplicacion(
      403,
      'requiere_administrador',
      'Solo un administrador de sistema puede gestionar cuentas con rol de sistema.',
    );
  }
}

function aUsuario(fila: UsuarioDetalle): UsuarioAdmin {
  return {
    id: fila.id,
    correo: fila.correo,
    nombre: fila.nombre,
    rol: { id: fila.rol.id, codigo: fila.rol.codigo, nombre: fila.rol.nombre },
    activo: fila.activo,
    bloqueadoHasta: fila.bloqueadoHasta?.toISOString() ?? null,
    debeCambiarContrasena: fila.debeCambiarContrasena,
    ultimoAccesoEn: fila.ultimoAccesoEn?.toISOString() ?? null,
    creadoEn: fila.creadoEn.toISOString(),
  };
}
