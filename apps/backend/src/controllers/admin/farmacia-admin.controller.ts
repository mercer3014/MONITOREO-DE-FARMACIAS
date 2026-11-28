import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import {
  esquemaActualizarFarmacia,
  esquemaCrearFarmacia,
  esquemaFiltroFarmacias,
  esquemaId,
  type ActualizarFarmacia,
  type CrearFarmacia,
  type FiltroFarmacias,
} from '../../dtos/farmacia.dto.js';
import type { UsuarioSesion } from '../../models/usuario.model.js';
import { FarmaciaService } from '../../services/farmacia.service.js';
import { UsuarioActual } from '../../security/decorators/usuario-actual.decorator.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';

@Controller('admin/farmacias')
@UseGuards(JwtAuthGuard, PermisosGuard)
export class FarmaciaAdminController {
  constructor(private readonly farmacias: FarmaciaService) {}

  @Get()
  @Permisos('farmacias.ver')
  listar(@Query({ schema: esquemaFiltroFarmacias }) filtro: FiltroFarmacias) {
    return this.farmacias.listarAdmin(filtro);
  }

  @Get(':id')
  @Permisos('farmacias.ver')
  obtener(@Param('id', { schema: esquemaId }) id: string) {
    return this.farmacias.obtenerAdmin(id);
  }

  @Post()
  @HttpCode(201)
  @Permisos('farmacias.crear')
  crear(
    @Body({ schema: esquemaCrearFarmacia }) cuerpo: CrearFarmacia,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.farmacias.crear(cuerpo, usuario.id, solicitud.ip);
  }

  @Patch(':id')
  @Permisos('farmacias.editar')
  actualizar(
    @Param('id', { schema: esquemaId }) id: string,
    @Body({ schema: esquemaActualizarFarmacia }) cuerpo: ActualizarFarmacia,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.farmacias.actualizar(id, cuerpo, usuario.id, solicitud.ip);
  }

  @Delete(':id')
  @Permisos('farmacias.eliminar')
  @HttpCode(200)
  eliminar(
    @Param('id', { schema: esquemaId }) id: string,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.farmacias.eliminar(id, usuario.id, solicitud.ip);
  }
}
