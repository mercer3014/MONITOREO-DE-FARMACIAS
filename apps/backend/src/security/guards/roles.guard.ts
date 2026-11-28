import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Rol } from '@farmacia/shared';
import type { UsuarioSesion } from '../../models/usuario.model.js';
import { ROLES_CLAVE } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Rol[] | undefined>(ROLES_CLAVE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;
    const solicitud = context.switchToHttp().getRequest<{ usuario?: UsuarioSesion }>();
    const rol = solicitud.usuario?.rol;
    if (!rol || !roles.some((requerido) => requerido === rol)) {
      throw new ForbiddenException({
        codigo: 'prohibido',
        mensaje: 'No tienes permiso para esta acción.',
      });
    }
    return true;
  }
}
