import 'reflect-metadata';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CODIGOS_PERMISO, type CodigoPermiso } from '@farmacia/shared';
import { ErrorAplicacion } from '../../common/error-aplicacion.js';
import type { UsuarioSesion } from '../../models/usuario.model.js';
import { PERMISOS_CLAVE } from '../decorators/permisos.decorator.js';
import { resolverPermisos } from '../permisos.js';
import { PermisosGuard } from './permisos.guard.js';

function usuario(parcial: Partial<UsuarioSesion>): UsuarioSesion {
  return {
    id: 'usuario-1',
    nombre: 'Editor',
    correo: 'editor@farmacias.test',
    rol: 'editor',
    permisos: [],
    esSistema: false,
    debeCambiarContrasena: false,
    ...parcial,
  };
}

function contexto(codigos: CodigoPermiso[], sesion: UsuarioSesion): ExecutionContext {
  const handler = function ruta() {};
  Reflect.defineMetadata(PERMISOS_CLAVE, codigos, handler);
  return {
    getHandler: () => handler,
    getClass: () => class Panel {},
    switchToHttp: () => ({ getRequest: () => ({ usuario: sesion }) }),
  } as unknown as ExecutionContext;
}

describe('resolverPermisos', () => {
  it('el administrador de sistema tiene todos los permisos', () => {
    expect(resolverPermisos(true, [])).toEqual([...CODIGOS_PERMISO]);
  });

  it('un rol normal solo conserva los códigos conocidos', () => {
    expect(resolverPermisos(false, ['farmacias.ver', 'farmacias.ver', 'no.existe'])).toEqual(['farmacias.ver']);
  });
});

describe('PermisosGuard', () => {
  const guard = new PermisosGuard(new Reflector());
  const editor = usuario({
    permisos: ['farmacias.ver', 'farmacias.crear', 'farmacias.editar'],
  });
  const admin = usuario({
    rol: 'administrador',
    permisos: resolverPermisos(true, []),
  });

  it('un editor no puede borrar farmacias ni ver usuarios', () => {
    expect(() => guard.canActivate(contexto(['farmacias.eliminar'], editor))).toThrow(ErrorAplicacion);
    expect(() => guard.canActivate(contexto(['farmacias.eliminar'], editor))).toThrow(
      expect.objectContaining({ codigo: 'sin_permiso' }),
    );
    expect(() => guard.canActivate(contexto(['usuarios.ver'], editor))).toThrow(
      expect.objectContaining({ codigo: 'sin_permiso' }),
    );
  });

  it('un editor sí puede ver farmacias', () => {
    expect(guard.canActivate(contexto(['farmacias.ver'], editor))).toBe(true);
  });

  it('el administrador de sistema pasa cualquier permiso', () => {
    expect(guard.canActivate(contexto(['farmacias.eliminar'], admin))).toBe(true);
    expect(guard.canActivate(contexto(['usuarios.ver'], admin))).toBe(true);
    expect(guard.canActivate(contexto(['roles.gestionar', 'usuarios.ver'], admin))).toBe(true);
  });
});
