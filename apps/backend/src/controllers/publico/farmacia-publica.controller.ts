import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { esquemaCodigo, esquemaFiltroPublico, type FiltroPublico } from '../../dtos/farmacia.dto.js';
import { FarmaciaService } from '../../services/farmacia.service.js';

@Controller('publico')
export class FarmaciaPublicaController {
  constructor(private readonly farmacias: FarmaciaService) {}

  @Get('farmacias')
  @Header('Cache-Control', 'public, max-age=60')
  listar(@Query({ schema: esquemaFiltroPublico }) filtro: FiltroPublico) {
    return this.farmacias.listarPublicas(filtro);
  }

  @Get('farmacias/:codigo')
  obtener(@Param('codigo', { schema: esquemaCodigo }) codigo: string) {
    return this.farmacias.obtenerPublica(codigo);
  }

  @Get('estadisticas')
  estadisticas() {
    return this.farmacias.estadisticas();
  }
}
