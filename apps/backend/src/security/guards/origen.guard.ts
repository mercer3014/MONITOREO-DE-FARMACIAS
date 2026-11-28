import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ENTORNO, type Entorno } from '../../config/env.config.js';

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Rechaza escrituras cuyo Origin no está en CORS_ORIGINS. */
@Injectable()
export class OrigenGuard implements CanActivate {
  constructor(@Inject(ENTORNO) private readonly entorno: Entorno) {}

  canActivate(context: ExecutionContext): boolean {
    const solicitud = context.switchToHttp().getRequest<Request>();
    if (METODOS_SEGUROS.has(solicitud.method.toUpperCase())) return true;
    const origen = solicitud.headers.origin;
    if (typeof origen !== 'string' || !this.entorno.corsOrigins.includes(origen)) {
      throw new ForbiddenException({
        codigo: 'origen_no_permitido',
        mensaje: 'El origen de la solicitud no está permitido.',
      });
    }
    return true;
  }
}
