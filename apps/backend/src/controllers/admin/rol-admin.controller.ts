import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { esquemaGuardarRol, esquemaIdNumerico, type GuardarRol } from '../../dtos/administracion.dto.js';
import { actorAdmin, type UsuarioSesion } from '../../models/usuario.model.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { UsuarioActual } from '../../security/decorators/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';
import { RolAdminService } from '../../services/rol-admin.service.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, PermisosGuard)
export class RolAdminController {
  constructor(private readonly roles: RolAdminService) {}

  @Get('permisos')
  @Permisos('roles.gestionar', 'usuarios.ver')
  permisos() {
    return this.roles.listarPermisos();
  }

  @Get('roles')
  @Permisos('roles.gestionar', 'usuarios.ver')
  listar() {
    return this.roles.listar();
  }

  @Post('roles')
  @HttpCode(201)
  @Permisos('roles.gestionar')
  crear(
    @Body({ schema: esquemaGuardarRol }) cuerpo: GuardarRol,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.roles.crear(cuerpo, actorAdmin(actor), solicitud.ip);
  }

  @Put('roles/:id')
  @Permisos('roles.gestionar')
  actualizar(
    @Param('id', { schema: esquemaIdNumerico }) id: number,
    @Body({ schema: esquemaGuardarRol }) cuerpo: GuardarRol,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.roles.actualizar(id, cuerpo, actorAdmin(actor), solicitud.ip);
  }

  @Delete('roles/:id')
  @Permisos('roles.gestionar')
  eliminar(
    @Param('id', { schema: esquemaIdNumerico }) id: number,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.roles.eliminar(id, actorAdmin(actor), solicitud.ip);
  }
}
