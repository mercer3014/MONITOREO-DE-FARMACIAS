import { HttpException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorAplicacion } from '../../common/error-aplicacion.js';
import { COOKIE_ACCESO } from '../cookies.js';
import { OMITIR_CAMBIO_CONTRASENA } from '../decorators/omitir-cambio-contrasena.decorator.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

function contexto(solicitud: object, handler: () => void = () => undefined): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => solicitud }),
    getHandler: () => handler,
    getClass: () => class Control {},
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  function armar(usuario: unknown) {
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({ sub: 'usuario-1' }) };
    const auth = { usuarioActual: vi.fn().mockResolvedValue(usuario) };
    return { guard: new JwtAuthGuard(jwt as never, auth as never, new Reflector()), auth };
  }

  it('rechaza con sesion_invalida si el usuario no está vigente', async () => {
    const { guard, auth } = armar(null);
    const solicitud = { cookies: { [COOKIE_ACCESO]: 'jwt-acceso' }, headers: {} };

    await expect(guard.canActivate(contexto(solicitud))).rejects.toBeInstanceOf(ErrorAplicacion);
    await expect(guard.canActivate(contexto(solicitud))).rejects.toMatchObject({ codigo: 'sesion_invalida' });
    expect(auth.usuarioActual).toHaveBeenCalledWith('usuario-1');
  });

  it('deja pasar a una cuenta vigente', async () => {
    const usuario = { id: 'usuario-1', nombre: 'Admin', correo: 'admin@farmacias.test', rol: 'administrador' };
    const { guard } = armar(usuario);
    const solicitud: { cookies: Record<string, string>; headers: Record<string, never>; usuario?: unknown } = {
      cookies: { [COOKIE_ACCESO]: 'jwt-acceso' },
      headers: {},
    };

    await expect(guard.canActivate(contexto(solicitud))).resolves.toBe(true);
    expect(solicitud.usuario).toEqual(usuario);
  });

  it('responde no_autorizado si no hay token', async () => {
    const { guard, auth } = armar(null);
    const solicitud = { cookies: {}, headers: {} };

    await expect(guard.canActivate(contexto(solicitud))).rejects.toBeInstanceOf(HttpException);
    try {
      await guard.canActivate(contexto(solicitud));
      expect.fail('debía rechazar');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(401);
      expect((error as HttpException).getResponse()).toMatchObject({ codigo: 'no_autorizado' });
    }
    expect(auth.usuarioActual).not.toHaveBeenCalled();
  });

  it('bloquea el resto si la cuenta debe cambiar la contraseña', async () => {
    const usuario = {
      id: 'usuario-1',
      nombre: 'Admin',
      correo: 'admin@farmacias.test',
      rol: 'editor',
      permisos: ['farmacias.ver'],
      debeCambiarContrasena: true,
    };
    const { guard } = armar(usuario);
    const solicitud = { cookies: { [COOKIE_ACCESO]: 'jwt-acceso' }, headers: {} };

    await expect(guard.canActivate(contexto(solicitud))).rejects.toBeInstanceOf(ErrorAplicacion);
    await expect(guard.canActivate(contexto(solicitud))).rejects.toMatchObject({ codigo: 'debe_cambiar_contrasena' });
  });

  it('deja pasar yo y cambiar-contrasena aunque deba cambiar la contraseña', async () => {
    const usuario = {
      id: 'usuario-1',
      nombre: 'Admin',
      correo: 'admin@farmacias.test',
      rol: 'editor',
      permisos: [],
      debeCambiarContrasena: true,
    };
    const { guard } = armar(usuario);
    const handler = function permitido() {};
    Reflect.defineMetadata(OMITIR_CAMBIO_CONTRASENA, true, handler);
    const solicitud: { cookies: Record<string, string>; headers: Record<string, never>; usuario?: unknown } = {
      cookies: { [COOKIE_ACCESO]: 'jwt-acceso' },
      headers: {},
    };

    await expect(guard.canActivate(contexto(solicitud, handler))).resolves.toBe(true);
    expect(solicitud.usuario).toEqual(usuario);
  });
});
