import { Injectable } from '@nestjs/common';
import type { CampoAdicional, TipoCampo } from '@farmacia/shared';
import { cambiosDe } from '../common/cambios.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import type { GuardarCampo } from '../dtos/administracion.dto.js';
import { CampoRepository } from '../repositories/campo.repository.js';
import { AuditoriaService } from './auditoria.service.js';

@Injectable()
export class CampoAdminService {
  constructor(
    private readonly campos: CampoRepository,
    private readonly auditoria: AuditoriaService,
  ) {}

  listar(): Promise<CampoAdicional[]> {
    return this.campos.listar();
  }

  async crear(datos: GuardarCampo, actorId: string, ip?: string | null): Promise<CampoAdicional> {
    if (await this.campos.obtenerPorCodigo(datos.codigo)) {
      throw new ErrorAplicacion(409, 'codigo_en_uso', 'Ya existe un campo con ese código.');
    }
    const creado = await this.campos.crear(this.aRepo(datos));
    if ('duplicado' in creado) {
      throw new ErrorAplicacion(409, 'codigo_en_uso', 'Ya existe un campo con ese código.');
    }
    const campo = await this.exigir(creado.id);
    await this.auditoria.registrar({
      usuarioId: actorId,
      accion: 'campo.crear',
      entidad: 'campo_adicional',
      entidadId: String(campo.id),
      datos: this.resumen(campo),
      ip,
    });
    return campo;
  }

  async actualizar(id: number, datos: GuardarCampo, actorId: string, ip?: string | null): Promise<CampoAdicional> {
    const actual = await this.exigir(id);
    if (datos.tipo !== actual.tipo && (await this.campos.contarValores(id)) > 0) {
      throw new ErrorAplicacion(
        409,
        'campo_con_datos',
        `No se puede cambiar el tipo del campo ${actual.codigo} porque ya tiene valores.`,
      );
    }
    const siguiente = this.aRepo({ ...datos, codigo: actual.codigo });
    const cambios = cambiosDe(this.resumen(actual), {
      codigo: actual.codigo,
      etiqueta: siguiente.etiqueta,
      tipo: siguiente.tipo,
      opciones: siguiente.opciones,
      ayuda: siguiente.ayuda,
      visiblePublico: siguiente.visiblePublico,
      orden: siguiente.orden,
      activo: siguiente.activo,
    });
    if (Object.keys(cambios).length === 0) return actual;
    if (actual.tipo === 'opcion' && siguiente.tipo === 'opcion') {
      await this.exigirOpcionesLibres(id, actual.opciones ?? [], siguiente.opciones ?? []);
    }
    await this.campos.actualizar(id, {
      etiqueta: siguiente.etiqueta,
      tipo: siguiente.tipo,
      opciones: siguiente.opciones,
      ayuda: siguiente.ayuda,
      visiblePublico: siguiente.visiblePublico,
      orden: siguiente.orden,
      activo: siguiente.activo,
    });
    const campo = await this.exigir(id);
    await this.auditoria.registrar({
      usuarioId: actorId,
      accion: actual.activo && !campo.activo ? 'campo.desactivar' : 'campo.editar',
      entidad: 'campo_adicional',
      entidadId: String(id),
      datos: { codigo: actual.codigo, cambios },
      ip,
    });
    return campo;
  }

  async desactivar(id: number, actorId: string, ip?: string | null): Promise<CampoAdicional> {
    const actual = await this.exigir(id);
    const campo = await this.campos.desactivar(id);
    if (!campo) throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró el campo.');
    await this.auditoria.registrar({
      usuarioId: actorId,
      accion: 'campo.desactivar',
      entidad: 'campo_adicional',
      entidadId: String(id),
      datos: { codigo: actual.codigo, etiqueta: actual.etiqueta },
      ip,
    });
    return campo;
  }

  private async exigir(id: number): Promise<CampoAdicional> {
    const campo = await this.campos.obtener(id);
    if (!campo) throw new ErrorAplicacion(404, 'no_encontrado', 'No se encontró el campo.');
    return campo;
  }

  /** No se quita una opción si alguna farmacia ya la tiene guardada. */
  private async exigirOpcionesLibres(
    id: number,
    anteriores: readonly string[],
    siguientes: readonly string[],
  ): Promise<void> {
    const quedan = new Set(siguientes);
    const quitadas = anteriores.filter((opcion) => !quedan.has(opcion));
    if (quitadas.length === 0) return;
    const enUso = await this.campos.opcionesEnUso(id, quitadas);
    if (enUso.length === 0) return;
    const lista = enUso.map((opcion) => `«${opcion}»`).join(', ');
    throw new ErrorAplicacion(
      409,
      'opcion_en_uso',
      enUso.length === 1
        ? `La opción ${lista} está en uso y no se puede quitar.`
        : `Las opciones ${lista} están en uso y no se pueden quitar.`,
    );
  }

  private aRepo(datos: GuardarCampo) {
    return {
      codigo: datos.codigo,
      etiqueta: datos.etiqueta,
      tipo: datos.tipo,
      opciones: datos.tipo === 'opcion' ? (datos.opciones ?? null) : null,
      ayuda: datos.ayuda ?? null,
      visiblePublico: datos.visiblePublico,
      orden: datos.orden,
      activo: datos.activo,
    };
  }

  private resumen(campo: CampoAdicional): Record<string, unknown> {
    return {
      codigo: campo.codigo,
      etiqueta: campo.etiqueta,
      tipo: campo.tipo satisfies TipoCampo,
      opciones: campo.opciones,
      ayuda: campo.ayuda,
      visiblePublico: campo.visiblePublico,
      orden: campo.orden,
      activo: campo.activo,
    };
  }
}
