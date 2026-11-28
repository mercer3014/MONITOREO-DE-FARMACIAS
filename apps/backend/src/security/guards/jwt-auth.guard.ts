import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { ErrorAplicacion } from '../../common/error-aplicacion.js';
import type { UsuarioSesion } from '../../models/usuario.model.js';
import { AuthService } from '../../services/auth.service.js';
import { COOKIE_ACCESO } from '../cookies.js';
import { OMITIR_CAMBIO_CONTRASENA } from '../decorators/omitir-cambio-contrasena.decorator.js';

type SolicitudAuth = Request & { cookies?: Record<string, string>; usuario?: UsuarioSesion };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const solicitud = context.switchToHttp().getRequest<SolicitudAuth>();
    const token = this.leerToken(solicitud);
    if (!token) this.rechazar();
    const sub = await this.leerSujeto(token);
    const usuario = await this.auth.usuarioActual(sub);
    if (!usuario) this.sesionInvalida();
    if (usuario.debeCambiarContrasena && !this.omiteCambio(context)) {
      throw new ErrorAplicacion(
        403,
        'debe_cambiar_contrasena',
        'Debes cambiar tu contraseña antes de continuar.',
      );
    }
    solicitud.usuario = usuario;
    return true;
  }

  private omiteCambio(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(OMITIR_CAMBIO_CONTRASENA, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    );
  }

  private async leerSujeto(token: string): Promise<string> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token);
      if (!payload.sub) this.rechazar();
      return payload.sub;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.rechazar();
    }
  }

  private leerToken(solicitud: SolicitudAuth): string | undefined {
    const cookie = solicitud.cookies?.[COOKIE_ACCESO];
    if (cookie) return cookie;
    const encabezado = solicitud.headers.authorization;
    if (encabezado?.startsWith('Bearer ')) return encabezado.slice('Bearer '.length).trim();
    return undefined;
  }

  private rechazar(): never {
    throw new UnauthorizedException({
      codigo: 'no_autorizado',
      mensaje: 'Inicia sesión para continuar.',
    });
  }

  /** Cuenta borrada, inactiva o bloqueada: el JWT ya no representa una sesión. */
  private sesionInvalida(): never {
    throw new ErrorAplicacion(401, 'sesion_invalida', 'La sesión no es válida.');
  }
}
