import { BadRequestException, type ArgumentsHost, Logger } from '@nestjs/common';
import { ErrorAplicacion } from '../error-aplicacion.js';
import { FiltroExcepcionHttp } from './http-exception.filter.js';

function host() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const argumentos = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as ArgumentsHost;
  return { argumentos, status, json };
}

describe('FiltroExcepcionHttp', () => {
  const filtro = new FiltroExcepcionHttp();

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('un 5xx no incluye detalles ni el mensaje original', () => {
    const { argumentos, status, json } = host();
    filtro.catch(
      new ErrorAplicacion(500, 'fallo_sql', 'relation "usuario" does not exist', { consulta: 'select secreto' }),
      argumentos,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      estado: 500,
      codigo: 'error_interno',
      mensaje: 'Ocurrió un error inesperado.',
    });
    const enviado = JSON.stringify(json.mock.calls);
    expect(enviado).not.toContain('secreto');
    expect(enviado).not.toContain('fallo_sql');
    expect(enviado).not.toContain('relation');
    expect(Logger.prototype.error).toHaveBeenCalled();
  });

  it('un error no controlado también sale genérico y queda en el log', () => {
    const { argumentos, json } = host();
    filtro.catch(new Error('password=supersecreto'), argumentos);

    expect(json).toHaveBeenCalledWith({
      estado: 500,
      codigo: 'error_interno',
      mensaje: 'Ocurrió un error inesperado.',
    });
    expect(JSON.stringify(json.mock.calls)).not.toContain('supersecreto');
    expect(Logger.prototype.error).toHaveBeenCalled();
  });

  it('un 503 tampoco reenvía el mensaje interno', () => {
    const { argumentos, status, json } = host();
    filtro.catch(new ErrorAplicacion(503, 'base_no_disponible', 'La base de datos no responde.'), argumentos);

    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith({
      estado: 503,
      codigo: 'error_interno',
      mensaje: 'Ocurrió un error inesperado.',
    });
  });

  it('en un 4xx incluye detalles solo si vienen de la validación de esquema', () => {
    const detalles = [{ camino: 'correo', mensaje: 'Correo inválido' }];
    const { argumentos, json } = host();
    filtro.catch(new ErrorAplicacion(400, 'solicitud_invalida', 'La solicitud no es válida.', detalles, true), argumentos);

    expect(json).toHaveBeenCalledWith({
      estado: 400,
      codigo: 'solicitud_invalida',
      mensaje: 'La solicitud no es válida.',
      detalles,
    });
  });

  it('un 4xx de negocio no copia detalles ni el message de Nest', () => {
    const { argumentos, json } = host();
    filtro.catch(
      new ErrorAplicacion(422, 'lugar_sin_coordenadas', 'El enlace corresponde a un lugar sin coordenadas.', {
        nombre: 'Farmacia Sur',
      }),
      argumentos,
    );
    expect(json).toHaveBeenCalledWith({
      estado: 422,
      codigo: 'lugar_sin_coordenadas',
      mensaje: 'El enlace corresponde a un lugar sin coordenadas.',
    });

    const otro = host();
    filtro.catch(new BadRequestException('detalle interno del validador'), otro.argumentos);
    expect(otro.json).toHaveBeenCalledWith({
      estado: 400,
      codigo: 'solicitud_invalida',
      mensaje: 'La solicitud no es válida.',
    });
    expect(JSON.stringify(otro.json.mock.calls)).not.toContain('detalle interno');
    expect(otro.json.mock.calls[0]?.[0]).not.toHaveProperty('detalles');
  });

  it('un 401 de sesión conserva código y mensaje', () => {
    const { argumentos, json } = host();
    filtro.catch(new ErrorAplicacion(401, 'sesion_invalida', 'La sesión no es válida.'), argumentos);
    expect(json).toHaveBeenCalledWith({
      estado: 401,
      codigo: 'sesion_invalida',
      mensaje: 'La sesión no es válida.',
    });
    expect(json.mock.calls[0]?.[0]).not.toHaveProperty('detalles');
  });
});
