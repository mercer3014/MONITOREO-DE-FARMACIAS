import { Controller, Get, UseGuards } from '@nestjs/common';
import { FarmaciaService } from '../../services/farmacia.service.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, PermisosGuard)
export class ResumenAdminController {
  constructor(private readonly farmacias: FarmaciaService) {}

  @Get('resumen')
  @Permisos('farmacias.ver')
  resumen() {
    return this.farmacias.resumenAdmin();
  }
}
