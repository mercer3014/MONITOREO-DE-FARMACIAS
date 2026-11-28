import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { esquemaResolverUbicacion, type ResolverUbicacion } from '../../dtos/ubicacion.dto.js';
import { UbicacionService } from '../../services/ubicacion.service.js';
import { Permisos } from '../../security/decorators/permisos.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { PermisosGuard } from '../../security/guards/permisos.guard.js';

@Controller('admin/ubicaciones')
@UseGuards(JwtAuthGuard, PermisosGuard, ThrottlerGuard)
export class UbicacionAdminController {
  constructor(private readonly ubicaciones: UbicacionService) {}

  @Post('resolver')
  @HttpCode(200)
  @Permisos('farmacias.crear', 'farmacias.editar')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  resolver(@Body({ schema: esquemaResolverUbicacion }) cuerpo: ResolverUbicacion) {
    return this.ubicaciones.resolver(cuerpo.texto);
  }
}
