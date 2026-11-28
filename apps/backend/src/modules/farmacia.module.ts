import { Module } from '@nestjs/common';
import { FarmaciaAdminController } from '../controllers/admin/farmacia-admin.controller.js';
import { ResumenAdminController } from '../controllers/admin/resumen-admin.controller.js';
import { FarmaciaPublicaController } from '../controllers/publico/farmacia-publica.controller.js';
import { FarmaciaRepository } from '../repositories/farmacia.repository.js';
import { FarmaciaService } from '../services/farmacia.service.js';
import { AuditoriaModule } from './auditoria.module.js';
import { AuthModule } from './auth.module.js';
import { CatalogoModule } from './catalogo.module.js';

@Module({
  imports: [AuthModule, CatalogoModule, AuditoriaModule],
  controllers: [FarmaciaPublicaController, FarmaciaAdminController, ResumenAdminController],
  providers: [FarmaciaService, FarmaciaRepository],
  exports: [FarmaciaRepository],
})
export class FarmaciaModule {}
