import { HttpException, type ExecutionContext } from '@nestjs/common';
import { ErrorAplicacion } from '../../common/error-aplicacion.js';
import { COOKIE_ACCESO } from '../cookies.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

function contexto(solicitud: object): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => solicitud }),
  } as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  function armar(usuario: unknown) {
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({ sub: 'usuario-1' }) };
    const auth = { usuarioActual: vi.fn().mockResolvedValue(usuario) };
    return { guard: new JwtAuthGuard(jwt as never, auth as never), auth };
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
});
