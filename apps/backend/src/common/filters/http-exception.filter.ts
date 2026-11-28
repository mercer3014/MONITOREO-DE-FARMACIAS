import { Catch, type ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import type { ErrorApi } from '@farmacia/shared';
import type { Response } from 'express';

const CODIGOS: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'solicitud_invalida',
  [HttpStatus.UNAUTHORIZED]: 'no_autorizado',
  [HttpStatus.FORBIDDEN]: 'prohibido',
  [HttpStatus.NOT_FOUND]: 'no_encontrado',
  [HttpStatus.CONFLICT]: 'conflicto',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'solicitud_no_procesable',
  [HttpStatus.TOO_MANY_REQUESTS]: 'demasiadas_solicitudes',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'servicio_no_disponible',
};

const MENSAJES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'La solicitud no es válida.',
  [HttpStatus.UNAUTHORIZED]: 'Inicia sesión para continuar.',
  [HttpStatus.FORBIDDEN]: 'No tienes permiso para esta acción.',
  [HttpStatus.NOT_FOUND]: 'No se encontró el recurso.',
  [HttpStatus.CONFLICT]: 'El recurso ya existe.',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'No se pudo procesar la solicitud.',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Demasiadas solicitudes. Espera un momento.',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'El servicio no está disponible.',
};

function esCuerpoApi(
  valor: unknown,
): valor is { codigo: string; mensaje: string; detalles?: unknown; esValidacion?: boolean } {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'codigo' in valor &&
    'mensaje' in valor &&
    typeof valor.codigo === 'string' &&
    typeof valor.mensaje === 'string'
  );
}

@Catch()
export class FiltroExcepcionHttp implements ExceptionFilter {
  private readonly logger = new Logger(FiltroExcepcionHttp.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const respuesta = host.switchToHttp().getResponse<Response>();
    const estado = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (estado >= 500) {
      this.registrar(exception);
      respuesta.status(estado).json(this.errorInterno(estado));
      return;
    }
    respuesta.status(estado).json(this.normalizar4xx(exception, estado));
  }

  private errorInterno(estado: number): ErrorApi {
    return { estado, codigo: 'error_interno', mensaje: 'Ocurrió un error inesperado.' };
  }

  private registrar(exception: unknown): void {
    if (exception instanceof HttpException) {
      const crudo = exception.getResponse();
      let detalle: string;
      try {
        detalle = typeof crudo === 'string' ? crudo : JSON.stringify(crudo);
      } catch {
        detalle = exception.message;
      }
      this.logger.error(`${detalle}\n${exception.stack ?? exception.message}`);
      return;
    }
    if (exception instanceof Error) {
      this.logger.error(exception.stack ?? exception.message);
      return;
    }
    this.logger.error('Error no controlado');
  }

  private normalizar4xx(exception: unknown, estado: number): ErrorApi {
    if (exception instanceof HttpException) {
      const crudo = exception.getResponse();
      if (esCuerpoApi(crudo)) {
        const cuerpo: ErrorApi = { estado, codigo: crudo.codigo, mensaje: crudo.mensaje };
        if (crudo.esValidacion === true && crudo.detalles !== undefined) cuerpo.detalles = crudo.detalles;
        return cuerpo;
      }
    }
    return {
      estado,
      codigo: CODIGOS[estado] ?? 'solicitud_invalida',
      mensaje: MENSAJES[estado] ?? 'No se pudo completar la solicitud.',
    };
  }
}
