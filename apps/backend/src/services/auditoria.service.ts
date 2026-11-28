import { Injectable } from '@nestjs/common';
import type { RegistroAuditoria } from '../models/catalogo.model.js';
import { AuditoriaRepository } from '../repositories/auditoria.repository.js';

@Injectable()
export class AuditoriaService {
  constructor(private readonly auditoria: AuditoriaRepository) {}

  registrar(registro: RegistroAuditoria): Promise<void> {
    return this.auditoria.registrar(registro);
  }
}
