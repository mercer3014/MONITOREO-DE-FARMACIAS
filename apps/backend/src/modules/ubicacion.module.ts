import { Module } from '@nestjs/common';
import { UbicacionAdminController } from '../controllers/admin/ubicacion-admin.controller.js';
import { UbicacionService } from '../services/ubicacion.service.js';
import { AuthModule } from './auth.module.js';
import { FarmaciaModule } from './farmacia.module.js';
import { LimiteModule } from './limite.module.js';

@Module({
  imports: [AuthModule, FarmaciaModule, LimiteModule],
  controllers: [UbicacionAdminController],
  providers: [UbicacionService],
})
export class UbicacionModule {}
