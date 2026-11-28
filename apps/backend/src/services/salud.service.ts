import { Injectable, Logger } from '@nestjs/common';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import { SaludRepository } from '../repositories/salud.repository.js';

@Injectable()
export class SaludService {
  private readonly logger = new Logger(SaludService.name);

  constructor(private readonly salud: SaludRepository) {}

  async estado(): Promise<{ estado: 'ok'; base: 'ok' }> {
    try {
      await this.salud.ping();
    } catch {
      this.logger.error('No se pudo consultar la base de datos.');
      throw new ErrorAplicacion(503, 'base_no_disponible', 'La base de datos no responde.');
    }
    return { estado: 'ok', base: 'ok' };
  }
}
