import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import {
  esquemaActualizarUsuario,
  esquemaCrearUsuario,
  esquemaFiltroUsuarios,
  esquemaRestablecerContrasena,
  type ActualizarUsuario,
  type CrearUsuario,
  type FiltroUsuarios,
} from '../../dtos/administracion.dto.js';
import { esquemaId } from '../../dtos/farmacia.dto.js';
import { actorAdmin, type UsuarioSesion } from '../../models/usuario.model.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { UsuarioActual } from '../../security/decorators/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';
import { UsuarioAdminService } from '../../services/usuario-admin.service.js';

@Controller('admin/usuarios')
@UseGuards(JwtAuthGuard, PermisosGuard)
export class UsuarioAdminController {
  constructor(private readonly usuarios: UsuarioAdminService) {}

  @Get()
  @Permisos('usuarios.ver')
  listar(@Query({ schema: esquemaFiltroUsuarios }) filtro: FiltroUsuarios) {
    return this.usuarios.listar(filtro);
  }

  @Post()
  @HttpCode(201)
  @Permisos('usuarios.gestionar')
  crear(
    @Body({ schema: esquemaCrearUsuario }) cuerpo: CrearUsuario,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.usuarios.crear(cuerpo, actorAdmin(actor), solicitud.ip);
  }

  @Patch(':id')
  @Permisos('usuarios.gestionar')
  actualizar(
    @Param('id', { schema: esquemaId }) id: string,
    @Body({ schema: esquemaActualizarUsuario }) cuerpo: ActualizarUsuario,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.usuarios.actualizar(id, cuerpo, actorAdmin(actor), solicitud.ip);
  }

  @Post(':id/restablecer-contrasena')
  @HttpCode(200)
  @Permisos('usuarios.gestionar')
  restablecer(
    @Param('id', { schema: esquemaId }) id: string,
    @Body({ schema: esquemaRestablecerContrasena }) cuerpo: { contrasena: string },
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.usuarios.restablecer(id, cuerpo.contrasena, actorAdmin(actor), solicitud.ip);
  }

  @Post(':id/desbloquear')
  @HttpCode(200)
  @Permisos('usuarios.gestionar')
  desbloquear(
    @Param('id', { schema: esquemaId }) id: string,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.usuarios.desbloquear(id, actorAdmin(actor), solicitud.ip);
  }
}
