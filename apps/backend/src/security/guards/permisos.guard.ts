import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { CodigoPermiso } from '@farmacia/shared';
import { ErrorAplicacion } from '../../common/error-aplicacion.js';
import type { UsuarioSesion } from '../../models/usuario.model.js';
import { PERMISOS_CLAVE } from '../decorators/permisos.decorator.js';

@Injectable()
export class PermisosGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<CodigoPermiso[] | undefined>(PERMISOS_CLAVE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requeridos?.length) return true;
    const solicitud = context.switchToHttp().getRequest<{ usuario?: UsuarioSesion }>();
    const permisos = solicitud.usuario?.permisos ?? [];
    if (!requeridos.some((codigo) => permisos.includes(codigo))) {
      throw new ErrorAplicacion(403, 'sin_permiso', 'No tienes permiso para esta acción.');
    }
    return true;
  }
}
