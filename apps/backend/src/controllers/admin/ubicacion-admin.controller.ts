import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { esquemaResolverUbicacion, type ResolverUbicacion } from '../../dtos/ubicacion.dto.js';
import { UbicacionService } from '../../services/ubicacion.service.js';
import { Roles } from '../../security/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../security/guards/roles.guard.js';

@Controller('admin/ubicaciones')
@UseGuards(JwtAuthGuard, RolesGuard, ThrottlerGuard)
@Roles('administrador', 'editor')
export class UbicacionAdminController {
  constructor(private readonly ubicaciones: UbicacionService) {}

  @Post('resolver')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  resolver(@Body({ schema: esquemaResolverUbicacion }) cuerpo: ResolverUbicacion) {
    return this.ubicaciones.resolver(cuerpo.texto);
  }
}
