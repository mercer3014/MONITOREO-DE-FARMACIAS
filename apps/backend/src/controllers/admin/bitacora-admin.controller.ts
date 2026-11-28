import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { esquemaFiltroBitacora, type FiltroBitacora } from '../../dtos/administracion.dto.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';
import { AuditoriaService } from '../../services/auditoria.service.js';

@Controller('admin/bitacora')
@UseGuards(JwtAuthGuard, PermisosGuard)
@Permisos('bitacora.ver')
export class BitacoraAdminController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Get('acciones')
  acciones() {
    return this.auditoria.acciones();
  }

  @Get()
  listar(@Query({ schema: esquemaFiltroBitacora }) filtro: FiltroBitacora) {
    return this.auditoria.listar(filtro);
  }
}
