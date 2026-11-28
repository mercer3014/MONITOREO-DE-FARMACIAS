import { Controller, Get } from '@nestjs/common';
import { CatalogoService } from '../../services/catalogo.service.js';

@Controller('publico')
export class CatalogoPublicoController {
  constructor(private readonly catalogos: CatalogoService) {}

  @Get('catalogos')
  listar() {
    return this.catalogos.listarPublicos();
  }
}
