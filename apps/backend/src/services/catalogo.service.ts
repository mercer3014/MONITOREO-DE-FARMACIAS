import { Injectable } from '@nestjs/common';
import type { CampoActivo, CatalogosPublicos } from '../models/catalogo.model.js';
import { CatalogoRepository } from '../repositories/catalogo.repository.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';

@Injectable()
export class CatalogoService {
  constructor(private readonly catalogos: CatalogoRepository) {}

  listarPublicos(): Promise<CatalogosPublicos> {
    return this.catalogos.listarPublicos();
  }

  camposActivos(codigos: string[]): Promise<CampoActivo[]> {
    return this.catalogos.camposActivos(codigos);
  }

  async idEstado(codigo: string): Promise<number> {
    const id = await this.catalogos.idEstado(codigo);
    if (id === null) {
      throw new ErrorAplicacion(422, 'estado_desconocido', 'El estado indicado no existe.');
    }
    return id;
  }

  async idFuente(codigo: string): Promise<number> {
    const id = await this.catalogos.idFuente(codigo);
    if (id === null) {
      throw new ErrorAplicacion(422, 'fuente_desconocida', 'La fuente indicada no existe.');
    }
    return id;
  }

  async idsCaracteristica(codigos: string[]): Promise<Map<string, number>> {
    const mapa = await this.catalogos.idsCaracteristica(codigos);
    const faltantes = codigos.filter((codigo) => !mapa.has(codigo));
    if (faltantes.length > 0) {
      throw new ErrorAplicacion(422, 'caracteristica_desconocida', 'Hay características que no existen o no están activas.');
    }
    return mapa;
  }
}
