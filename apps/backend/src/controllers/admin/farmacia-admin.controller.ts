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
import { Roles } from '../../security/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../security/guards/roles.guard.js';

@Controller('admin/farmacias')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrador', 'editor')
export class FarmaciaAdminController {
  constructor(private readonly farmacias: FarmaciaService) {}

  @Get()
  listar(@Query({ schema: esquemaFiltroFarmacias }) filtro: FiltroFarmacias) {
    return this.farmacias.listarAdmin(filtro);
  }

  @Get(':id')
  obtener(@Param('id', { schema: esquemaId }) id: string) {
    return this.farmacias.obtenerAdmin(id);
  }

  @Post()
  @HttpCode(201)
  crear(
    @Body({ schema: esquemaCrearFarmacia }) cuerpo: CrearFarmacia,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.farmacias.crear(cuerpo, usuario.id, solicitud.ip);
  }

  @Patch(':id')
  actualizar(
    @Param('id', { schema: esquemaId }) id: string,
    @Body({ schema: esquemaActualizarFarmacia }) cuerpo: ActualizarFarmacia,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.farmacias.actualizar(id, cuerpo, usuario.id, solicitud.ip);
  }

  @Delete(':id')
  @Roles('administrador')
  @HttpCode(200)
  eliminar(
    @Param('id', { schema: esquemaId }) id: string,
    @UsuarioActual() usuario: UsuarioSesion,
    @Req() solicitud: Request,
  ) {
    return this.farmacias.eliminar(id, usuario.id, solicitud.ip);
  }
}
