import type { CampoAdicional, GuardarCampo } from '@farmacia/shared';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import { CampoAdminService } from './campo-admin.service.js';

function campo(parcial: Partial<CampoAdicional> = {}): CampoAdicional {
  return {
    id: 3,
    codigo: 'tipo_establecimiento',
    etiqueta: 'Tipo',
    tipo: 'opcion',
    opciones: ['Farmacia', 'Botica'],
    ayuda: null,
    visiblePublico: true,
    orden: 0,
    activo: true,
    ...parcial,
  };
}

function guardar(parcial: Partial<GuardarCampo> = {}): GuardarCampo {
  return {
    codigo: 'tipo_establecimiento',
    etiqueta: 'Tipo',
    tipo: 'opcion',
    opciones: ['Farmacia', 'Botica'],
    ayuda: null,
    visiblePublico: true,
    orden: 0,
    activo: true,
    ...parcial,
  };
}

describe('CampoAdminService', () => {
  function armar(actual = campo()) {
    const campos = {
      obtener: vi.fn().mockResolvedValue(actual),
      actualizar: vi.fn().mockResolvedValue(undefined),
      contarValores: vi.fn().mockResolvedValue(0),
      opcionesEnUso: vi.fn().mockResolvedValue([]),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new CampoAdminService(campos as never, auditoria as never);
    return { service, campos };
  }

  it('no quita una opción que ya está guardada en una farmacia', async () => {
    const { service, campos } = armar();
    campos.opcionesEnUso.mockResolvedValue(['Botica']);

    const error = await service
      .actualizar(3, guardar({ opciones: ['Farmacia'] }), 'actor')
      .catch((causa: unknown) => causa);

    expect(error).toBeInstanceOf(ErrorAplicacion);
    expect((error as ErrorAplicacion).codigo).toBe('opcion_en_uso');
    expect((error as ErrorAplicacion).getStatus()).toBe(409);
    expect((error as ErrorAplicacion).getResponse()).toMatchObject({
      mensaje: expect.stringContaining('Botica'),
    });
    expect(campos.opcionesEnUso).toHaveBeenCalledWith(3, ['Botica']);
    expect(campos.actualizar).not.toHaveBeenCalled();
  });

  it('indica cada opción en uso cuando se quitan varias', async () => {
    const { service, campos } = armar();
    campos.opcionesEnUso.mockResolvedValue(['Farmacia', 'Botica']);

    const error = await service
      .actualizar(3, guardar({ opciones: ['Droguería'] }), 'actor')
      .catch((causa: unknown) => causa);

    const mensaje = ((error as ErrorAplicacion).getResponse() as { mensaje: string }).mensaje;
    expect(mensaje).toContain('Farmacia');
    expect(mensaje).toContain('Botica');
    expect(campos.actualizar).not.toHaveBeenCalled();
  });

  it('permite quitar una opción que ninguna farmacia usa', async () => {
    const actual = campo();
    const { service, campos } = armar(actual);
    campos.opcionesEnUso.mockResolvedValue([]);
    campos.obtener
      .mockResolvedValueOnce(actual)
      .mockResolvedValueOnce({ ...actual, opciones: ['Farmacia'] });

    await service.actualizar(3, guardar({ opciones: ['Farmacia'] }), 'actor');

    expect(campos.opcionesEnUso).toHaveBeenCalledWith(3, ['Botica']);
    expect(campos.actualizar).toHaveBeenCalledWith(3, expect.objectContaining({ opciones: ['Farmacia'] }));
  });

  it('agregar una opción no consulta las que están en uso', async () => {
    const actual = campo();
    const { service, campos } = armar(actual);
    campos.obtener.mockResolvedValueOnce(actual).mockResolvedValueOnce({
      ...actual,
      opciones: ['Farmacia', 'Botica', 'Droguería'],
    });

    await service.actualizar(3, guardar({ opciones: ['Farmacia', 'Botica', 'Droguería'] }), 'actor');

    expect(campos.opcionesEnUso).not.toHaveBeenCalled();
    expect(campos.actualizar).toHaveBeenCalled();
  });
});
