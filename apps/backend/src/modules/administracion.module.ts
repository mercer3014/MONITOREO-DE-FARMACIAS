import { Module } from '@nestjs/common';
import { BitacoraAdminController } from '../controllers/admin/bitacora-admin.controller.js';
import { CampoAdminController } from '../controllers/admin/campo-admin.controller.js';
import { RolAdminController } from '../controllers/admin/rol-admin.controller.js';
import { UsuarioAdminController } from '../controllers/admin/usuario-admin.controller.js';
import { CampoRepository } from '../repositories/campo.repository.js';
import { RolRepository } from '../repositories/rol.repository.js';
import { CampoAdminService } from '../services/campo-admin.service.js';
import { RolAdminService } from '../services/rol-admin.service.js';
import { UsuarioAdminService } from '../services/usuario-admin.service.js';
import { AuditoriaModule } from './auditoria.module.js';
import { AuthModule } from './auth.module.js';

@Module({
  imports: [AuthModule, AuditoriaModule],
  controllers: [UsuarioAdminController, RolAdminController, CampoAdminController, BitacoraAdminController],
  providers: [UsuarioAdminService, RolAdminService, CampoAdminService, RolRepository, CampoRepository],
})
export class AdministracionModule {}
