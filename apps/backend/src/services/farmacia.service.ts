import { Injectable } from '@nestjs/common';
import {
  type ColeccionFarmacias,
  type FarmaciaAdmin,
  type FarmaciaPublica,
  type FeatureFarmacia,
  type Paginado,
  type ResumenAdmin,
} from '@farmacia/shared';
import type { ActualizarFarmacia, CrearFarmacia, FiltroFarmacias, FiltroPublico } from '../dtos/farmacia.dto.js';
import type {
  BBox,
  CambiosFarmacia,
  EstadisticasPublicas,
  FarmaciaCreada,
  FarmaciaDetalle,
} from '../models/farmacia.model.js';
import { FarmaciaRepository } from '../repositories/farmacia.repository.js';
import { AuditoriaService } from './auditoria.service.js';
import { CatalogoService } from './catalogo.service.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';

export function esVisibleAlPublico(farmacia: FarmaciaDetalle): boolean {
  return farmacia.estado === 'confirmada' && farmacia.eliminadoEn === null;
}

export function aPublica(farmacia: FarmaciaDetalle): FarmaciaPublica {
  return {
    codigo: farmacia.codigo,
    nombre: farmacia.nombre,
    direccion: farmacia.direccion,
    latitud: farmacia.latitud,
    longitud: farmacia.longitud,
    nivelRiesgo: farmacia.nivelRiesgo,
    caracteristicas: farmacia.caracteristicas,
    actualizadoEn: farmacia.actualizadoEn.toISOString(),
  };
}

export function aAdmin(farmacia: FarmaciaDetalle): FarmaciaAdmin {
  return {
    ...aPublica(farmacia),
    id: farmacia.id,
    estado: farmacia.estado,
    fuente: farmacia.fuente,
    enlaceOriginal: farmacia.enlaceOriginal,
    creadoEn: farmacia.creadoEn.toISOString(),
    ultimaObservacion: farmacia.ultimaObservacion ?? null,
  };
}

function aFeature(farmacia: FarmaciaDetalle): FeatureFarmacia {
  const { latitud, longitud, ...properties } = aPublica(farmacia);
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [longitud, latitud] },
    properties,
  };
}

function partirBbox(valor: string): BBox {
  const [oeste, sur, este, norte] = valor.split(',').map(Number);
  if (![oeste, sur, este, norte].every((n) => Number.isFinite(n))) {
    throw new ErrorAplicacion(400, 'bbox_invalido', 'El recuadro del mapa no es válido.');
  }
  return { oeste: oeste!, sur: sur!, este: este!, norte: norte! };
}

@Injectable()
export class FarmaciaService {
  constructor(
    private readonly farmacias: FarmaciaRepository,
    private readonly catalogos: CatalogoService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listarPublicas(filtro: FiltroPublico): Promise<ColeccionFarmacias> {
    const filas = await this.farmacias.listarPublicas({
      q: filtro.q?.trim() || undefined,
      bbox: filtro.bbox ? partirBbox(filtro.bbox) : undefined,
    });
    return {
      type: 'FeatureCollection',
      features: filas.filter(esVisibleAlPublico).map(aFeature),
    };
  }

  async obtenerPublica(codigo: string): Promise<FarmaciaPublica> {
    const fila = await this.farmacias.obtenerPorCodigo(codigo);
    if (!fila || !esVisibleAlPublico(fila)) {
      throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró la farmacia.');
    }
    return aPublica(fila);
  }

  estadisticas(): Promise<EstadisticasPublicas> {
    return this.farmacias.estadisticas();
  }

  resumenAdmin(): Promise<ResumenAdmin> {
    return this.farmacias.resumenAdmin();
  }

  async listarAdmin(filtro: FiltroFarmacias): Promise<Paginado<FarmaciaAdmin>> {
    const { filas, total } = await this.farmacias.listarAdmin({
      q: filtro.q?.trim() || undefined,
      estado: filtro.estado,
      pagina: filtro.pagina,
      porPagina: filtro.porPagina,
    });
    return {
      datos: filas.filter((fila) => fila.eliminadoEn === null).map(aAdmin),
      total,
      pagina: filtro.pagina,
      porPagina: filtro.porPagina,
    };
  }

  async obtenerAdmin(id: string): Promise<FarmaciaAdmin> {
    const fila = await this.exigir(id);
    return aAdmin(fila);
  }

  async crear(datos: CrearFarmacia, usuarioId: string, ip?: string | null): Promise<FarmaciaCreada> {
    const estadoId = await this.catalogos.idEstado(datos.estado);
    const fuenteId = await this.catalogos.idFuente(datos.fuente);
    const id = await this.farmacias.insertar(
      {
        nombre: datos.nombre ?? null,
        direccion: datos.direccion ?? null,
        latitud: datos.latitud,
        longitud: datos.longitud,
        estadoId,
        fuenteId,
        enlaceOriginal: datos.enlaceOriginal ?? null,
        creadoPor: usuarioId,
      },
      datos.observacion ?? null,
    );
    const creada = await this.exigir(id);
    await this.auditoria.registrar({
      usuarioId,
      accion: 'crear',
      entidad: 'farmacia',
      entidadId: id,
      datos: { codigo: creada.codigo },
      ip,
    });
    const cercanas = await this.farmacias.cercanas(creada.latitud, creada.longitud, creada.id);
    return { ...aAdmin(creada), cercanas };
  }

  async actualizar(
    id: string,
    datos: ActualizarFarmacia,
    usuarioId: string,
    ip?: string | null,
  ): Promise<FarmaciaAdmin> {
    if ((datos.latitud === undefined) !== (datos.longitud === undefined)) {
      throw new ErrorAplicacion(422, 'coordenada_incompleta', 'Indica latitud y longitud juntas.');
    }
    const cambios: CambiosFarmacia = { actualizadoPor: usuarioId };
    if (datos.nombre !== undefined) cambios.nombre = datos.nombre;
    if (datos.direccion !== undefined) cambios.direccion = datos.direccion;
    if (datos.enlaceOriginal !== undefined) cambios.enlaceOriginal = datos.enlaceOriginal;
    if (datos.latitud !== undefined && datos.longitud !== undefined) {
      cambios.latitud = datos.latitud;
      cambios.longitud = datos.longitud;
    }
    if (datos.estado !== undefined) cambios.estadoId = await this.catalogos.idEstado(datos.estado);

    const textoObservacion = datos.observacion ?? undefined;
    let parchesCaracteristicas: { caracteristicaId: number; valor: boolean | null }[] | undefined;
    if (datos.caracteristicas !== undefined) {
      const codigos = Object.keys(datos.caracteristicas);
      const ids = await this.catalogos.idsCaracteristica(codigos);
      parchesCaracteristicas = codigos.map((codigo) => ({
        caracteristicaId: ids.get(codigo)!,
        valor: datos.caracteristicas![codigo] ?? null,
      }));
    }

    const hayCambios =
      datos.nombre !== undefined ||
      datos.direccion !== undefined ||
      datos.enlaceOriginal !== undefined ||
      (datos.latitud !== undefined && datos.longitud !== undefined) ||
      datos.estado !== undefined ||
      Boolean(textoObservacion) ||
      parchesCaracteristicas !== undefined;

    if (!hayCambios) {
      return aAdmin(await this.exigir(id));
    }

    const actualizada = await this.farmacias.actualizarCompleto(id, {
      cambios,
      textoObservacion,
      caracteristicas: parchesCaracteristicas,
    });
    if (!actualizada || actualizada.eliminadoEn) {
      throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró la farmacia.');
    }
    await this.auditoria.registrar({
      usuarioId,
      accion: 'actualizar',
      entidad: 'farmacia',
      entidadId: id,
      datos: { codigo: actualizada.codigo },
      ip,
    });
    return aAdmin(actualizada);
  }

  async eliminar(id: string, usuarioId: string, ip?: string | null): Promise<{ codigo: string }> {
    const eliminada = await this.farmacias.eliminar(id, usuarioId);
    if (!eliminada) throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró la farmacia.');
    await this.auditoria.registrar({
      usuarioId,
      accion: 'eliminar',
      entidad: 'farmacia',
      entidadId: id,
      datos: { codigo: eliminada.codigo },
      ip,
    });
    return eliminada;
  }

  private async exigir(id: string): Promise<FarmaciaDetalle> {
    const fila = await this.farmacias.obtenerPorId(id);
    if (!fila || fila.eliminadoEn) {
      throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró la farmacia.');
    }
    return fila;
  }
}
