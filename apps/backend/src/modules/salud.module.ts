import { Module } from '@nestjs/common';
import { SaludController } from '../controllers/salud.controller.js';
import { SaludRepository } from '../repositories/salud.repository.js';
import { SaludService } from '../services/salud.service.js';

@Module({
  controllers: [SaludController],
  providers: [SaludService, SaludRepository],
})
export class SaludModule {}
