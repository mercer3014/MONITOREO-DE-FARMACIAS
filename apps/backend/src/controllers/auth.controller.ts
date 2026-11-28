import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { SesionUsuario } from '@farmacia/shared';
import type { Request, Response } from 'express';
import { ENTORNO, type Entorno } from '../config/env.config.js';
import { esquemaCambiarMiContrasena, esquemaInicioSesion, type CambiarMiContrasena, type InicioSesion } from '../dtos/auth.dto.js';
import type { UsuarioSesion } from '../models/usuario.model.js';
import { AuthService } from '../services/auth.service.js';
import { COOKIE_RENOVAR, borrarCookies, escribirCookies } from '../security/cookies.js';
import { OmitirCambioContrasena } from '../security/decorators/omitir-cambio-contrasena.decorator.js';
import { UsuarioActual } from '../security/decorators/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../security/guards/jwt-auth.guard.js';

type Solicitud = Request & { cookies?: Record<string, string> };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(ENTORNO) private readonly entorno: Entorno,
  ) {}

  @Post('iniciar-sesion')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async iniciar(
    @Body({ schema: esquemaInicioSesion }) cuerpo: InicioSesion,
    @Req() solicitud: Solicitud,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    const resultado = await this.auth.iniciar(cuerpo, {
      ip: solicitud.ip,
      agente: agente(solicitud),
    });
    escribirCookies(respuesta, resultado.tokens, this.entorno.produccion);
    return { usuario: resultado.usuario };
  }

  @Post('renovar')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async renovar(@Req() solicitud: Solicitud, @Res({ passthrough: true }) respuesta: Response) {
    const resultado = await this.auth.renovar(solicitud.cookies?.[COOKIE_RENOVAR], {
      ip: solicitud.ip,
      agente: agente(solicitud),
    });
    escribirCookies(respuesta, resultado.tokens, this.entorno.produccion);
    return { usuario: resultado.usuario };
  }

  @Post('cerrar-sesion')
  @HttpCode(200)
  async cerrar(@Req() solicitud: Solicitud, @Res({ passthrough: true }) respuesta: Response) {
    await this.auth.cerrar(solicitud.cookies?.[COOKIE_RENOVAR], solicitud.ip);
    borrarCookies(respuesta, this.entorno.produccion);
    return { cerrado: true };
  }

  @Get('yo')
  @UseGuards(JwtAuthGuard)
  @OmitirCambioContrasena()
  yo(@UsuarioActual() usuario: UsuarioSesion): SesionUsuario {
    return {
      id: usuario.id,
      correo: usuario.correo,
      nombre: usuario.nombre,
      rol: usuario.rol,
      permisos: usuario.permisos,
      debeCambiarContrasena: usuario.debeCambiarContrasena,
    };
  }

  @Post('cambiar-contrasena')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @OmitirCambioContrasena()
  async cambiarContrasena(
    @Body({ schema: esquemaCambiarMiContrasena }) cuerpo: CambiarMiContrasena,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Solicitud,
  ) {
    await this.auth.cambiarContrasena(
      usuario.id,
      cuerpo,
      { ip: solicitud.ip, agente: agente(solicitud) },
      solicitud.cookies?.[COOKIE_RENOVAR],
    );
    return { cambiado: true };
  }
}

function agente(solicitud: Request): string | null {
  const valor = solicitud.headers['user-agent'];
  return typeof valor === 'string' ? valor : null;
}
