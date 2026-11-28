import { Module } from '@nestjs/common';
import { AuditoriaRepository } from '../repositories/auditoria.repository.js';
import { AuditoriaService } from '../services/auditoria.service.js';

@Module({
  providers: [AuditoriaService, AuditoriaRepository],
  exports: [AuditoriaService],
})
export class AuditoriaModule {}
