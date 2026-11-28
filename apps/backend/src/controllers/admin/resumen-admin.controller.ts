import { Controller, Get, UseGuards } from '@nestjs/common';
import { FarmaciaService } from '../../services/farmacia.service.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../security/guards/roles.guard.js';
import { Roles } from '../../security/decorators/roles.decorator.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrador', 'editor')
export class ResumenAdminController {
  constructor(private readonly farmacias: FarmaciaService) {}

  @Get('resumen')
  resumen() {
    return this.farmacias.resumenAdmin();
  }
}