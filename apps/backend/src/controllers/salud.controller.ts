import { Controller, Get } from '@nestjs/common';
import { SaludService } from '../services/salud.service.js';

@Controller()
export class SaludController {
  constructor(private readonly salud: SaludService) {}

  @Get('salud')
  estado() {
    return this.salud.estado();
  }
}
