import { Inject, Injectable } from '@nestjs/common';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { auditoria } from '../database/schema/index.js';
import type { RegistroAuditoria } from '../models/catalogo.model.js';
import { normalizarIp } from '../security/ip.js';

@Injectable()
export class AuditoriaRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async registrar(registro: RegistroAuditoria): Promise<void> {
    await this.db.insert(auditoria).values({
      usuarioId: registro.usuarioId,
      accion: registro.accion,
      entidad: registro.entidad,
      entidadId: registro.entidadId,
      datos: registro.datos ?? null,
      ip: normalizarIp(registro.ip),
    });
  }
}
