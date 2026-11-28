import { Module } from '@nestjs/common';
import { CatalogoPublicoController } from '../controllers/publico/catalogo-publico.controller.js';
import { CatalogoRepository } from '../repositories/catalogo.repository.js';
import { CatalogoService } from '../services/catalogo.service.js';

@Module({
  controllers: [CatalogoPublicoController],
  providers: [CatalogoService, CatalogoRepository],
  exports: [CatalogoService],
})
export class CatalogoModule {}
