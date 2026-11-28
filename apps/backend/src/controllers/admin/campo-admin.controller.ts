import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { esquemaGuardarCampo, esquemaIdNumerico, type GuardarCampo } from '../../dtos/administracion.dto.js';
import type { UsuarioSesion } from '../../models/usuario.model.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { UsuarioActual } from '../../security/decorators/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';
import { CampoAdminService } from '../../services/campo-admin.service.js';

@Controller('admin/campos')
@UseGuards(JwtAuthGuard, PermisosGuard)
export class CampoAdminController {
  constructor(private readonly campos: CampoAdminService) {}

  @Get()
  @Permisos('farmacias.ver')
  listar() {
    return this.campos.listar();
  }

  @Post()
  @HttpCode(201)
  @Permisos('campos.gestionar')
  crear(
    @Body({ schema: esquemaGuardarCampo }) cuerpo: GuardarCampo,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.campos.crear(cuerpo, actor.id, solicitud.ip);
  }

  @Put(':id')
  @Permisos('campos.gestionar')
  actualizar(
    @Param('id', { schema: esquemaIdNumerico }) id: number,
    @Body({ schema: esquemaGuardarCampo }) cuerpo: GuardarCampo,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.campos.actualizar(id, cuerpo, actor.id, solicitud.ip);
  }

  @Delete(':id')
  @Permisos('campos.gestionar')
  desactivar(
    @Param('id', { schema: esquemaIdNumerico }) id: number,
    @UsuarioActual() actor: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.campos.desactivar(id, actor.id, solicitud.ip);
  }
}
