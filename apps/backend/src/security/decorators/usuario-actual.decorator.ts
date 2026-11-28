import { createParamDecorator, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { UsuarioSesion } from '../../models/usuario.model.js';

export const UsuarioActual = createParamDecorator((_: unknown, ctx: ExecutionContext): UsuarioSesion => {
  const solicitud = ctx.switchToHttp().getRequest<{ usuario?: UsuarioSesion }>();
  if (!solicitud.usuario) {
    throw new UnauthorizedException({
      codigo: 'no_autorizado',
      mensaje: 'Inicia sesión para continuar.',
    });
  }
  return solicitud.usuario;
});
