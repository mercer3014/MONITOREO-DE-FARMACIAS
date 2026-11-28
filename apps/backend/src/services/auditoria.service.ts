import { Injectable } from '@nestjs/common';
import type { EntradaBitacora, FiltroBitacora, Paginado } from '@farmacia/shared';
import type { RegistroAuditoria } from '../models/catalogo.model.js';
import { AuditoriaRepository, type FilaBitacora } from '../repositories/auditoria.repository.js';

@Injectable()
export class AuditoriaService {
  constructor(private readonly auditoria: AuditoriaRepository) {}

  registrar(registro: RegistroAuditoria): Promise<void> {
    return this.auditoria.registrar(registro);
  }

  async listar(filtro: FiltroBitacora): Promise<Paginado<EntradaBitacora>> {
    const { filas, total } = await this.auditoria.listar({
      usuarioId: filtro.usuarioId,
      accion: filtro.accion || undefined,
      entidad: filtro.entidad || undefined,
      desde: filtro.desde,
      hasta: filtro.hasta,
      pagina: filtro.pagina,
      porPagina: filtro.porPagina,
    });
    return {
      datos: filas.map(aEntrada),
      total,
      pagina: filtro.pagina,
      porPagina: filtro.porPagina,
    };
  }

  acciones(): Promise<string[]> {
    return this.auditoria.acciones();
  }
}

function aEntrada(fila: FilaBitacora): EntradaBitacora {
  const usuario =
    fila.usuarioId && fila.usuarioNombre && fila.usuarioCorreo
      ? { id: fila.usuarioId, nombre: fila.usuarioNombre, correo: fila.usuarioCorreo }
      : null;
  return {
    id: fila.id,
    creadoEn: fila.creadoEn.toISOString(),
    usuario,
    accion: fila.accion,
    entidad: fila.entidad,
    entidadId: fila.entidadId,
    datos: fila.datos,
    ip: fila.ip,
  };
}
