import type { FarmaciaDetalle } from '../models/farmacia.model.js';
import { FarmaciaService } from './farmacia.service.js';

function detalle(parcial: Partial<FarmaciaDetalle> = {}): FarmaciaDetalle {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    codigo: 'F-001',
    nombre: 'Farmacia del centro',
    direccion: 'Calle 1',
    latitud: -17.78,
    longitud: -63.18,
    estado: 'confirmada',
    fuente: 'importacion_excel',
    enlaceOriginal: 'https://maps.example/privado',
    nivelRiesgo: { codigo: 'verde', nombre: 'Riesgo bajo', color: '#2D6A4F' },
    caracteristicas: [{ codigo: 'aire_acondicionado', nombre: 'Aire acondicionado', valor: true }],
    campos: [],
    creadoEn: new Date('2026-11-24T14:00:00.000Z'),
    actualizadoEn: new Date('2026-11-24T15:00:00.000Z'),
    eliminadoEn: null,
    creadoPor: 'usuario-interno',
    actualizadoPor: 'usuario-interno',
    ...parcial,
  };
}

describe('FarmaciaService público', () => {
  function armar(filas: FarmaciaDetalle[]) {
    const farmacias = {
      listarPublicas: vi.fn().mockResolvedValue(filas),
      obtenerPorCodigo: vi.fn().mockImplementation(async (codigo: string) => filas.find((fila) => fila.codigo === codigo) ?? null),
    };
    const service = new FarmaciaService(farmacias as never, {} as never, {} as never);
    return service;
  }

  it('no expone ids, enlaces ni autores en el mapa público', async () => {
    const visible = detalle();
    const oculta = detalle({
      id: '22222222-2222-4222-8222-222222222222',
      codigo: 'F-002',
      estado: 'pendiente_revision',
      enlaceOriginal: 'https://maps.example/no-publicar',
    });
    const borrada = detalle({
      id: '33333333-3333-4333-8333-333333333333',
      codigo: 'F-003',
      eliminadoEn: new Date(),
    });
    const service = armar([visible, oculta, borrada]);

    const coleccion = await service.listarPublicas({});
    const serializado = JSON.stringify(coleccion);

    expect(coleccion.type).toBe('FeatureCollection');
    expect(coleccion.features).toHaveLength(1);
    expect(coleccion.features[0]?.geometry.coordinates).toEqual([visible.longitud, visible.latitud]);
    expect(coleccion.features[0]?.properties).toEqual({
      codigo: visible.codigo,
      nombre: visible.nombre,
      direccion: visible.direccion,
      nivelRiesgo: visible.nivelRiesgo,
      caracteristicas: visible.caracteristicas,
      campos: [],
      actualizadoEn: visible.actualizadoEn.toISOString(),
    });
    expect(coleccion.features[0]?.properties).not.toHaveProperty('id');
    expect(coleccion.features[0]?.properties).not.toHaveProperty('enlaceOriginal');
    expect(coleccion.features[0]?.properties).not.toHaveProperty('creadoPor');
    expect(coleccion.features[0]?.properties).not.toHaveProperty('estado');
    expect(serializado).not.toContain(visible.id);
    expect(serializado).not.toContain('usuario-interno');
    expect(serializado).not.toContain('https://maps.example/privado');
    expect(serializado).not.toContain('no-publicar');
    expect(serializado).not.toContain(borrada.id);
  });

  it('responde 404 si la ficha no es pública', async () => {
    const service = armar([detalle({ estado: 'descartada' })]);
    await expect(service.obtenerPublica('F-001')).rejects.toMatchObject({ codigo: 'no_encontrado' });
  });

  it('la ficha pública individual tampoco lleva campos internos', async () => {
    const fila = detalle();
    const service = armar([fila]);
    const publica = await service.obtenerPublica('F-001');
    expect(publica).not.toHaveProperty('id');
    expect(publica).not.toHaveProperty('enlaceOriginal');
    expect(publica).not.toHaveProperty('fuente');
    expect(publica.codigo).toBe('F-001');
    expect(JSON.stringify(publica)).not.toContain(fila.id);
  });

  it('en lo público no salen los campos que no son públicos', async () => {
    const fila = detalle({
      campos: [
        {
          codigo: 'telefono',
          etiqueta: 'Teléfono de la farmacia',
          tipo: 'telefono',
          valor: '70000000',
          visiblePublico: true,
        },
        {
          codigo: 'regente',
          etiqueta: 'Regente farmacéutico',
          tipo: 'texto',
          valor: 'Ana Pérez',
          visiblePublico: false,
        },
      ],
    });
    const service = armar([fila]);
    const publica = await service.obtenerPublica('F-001');
    expect(publica.campos).toEqual([
      { codigo: 'telefono', etiqueta: 'Teléfono de la farmacia', tipo: 'telefono', valor: '70000000' },
    ]);
    expect(JSON.stringify(publica)).not.toContain('Ana Pérez');
    expect(JSON.stringify(publica)).not.toContain('regente');
  });
});

describe('FarmaciaService administración', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const usuarioId = '99999999-9999-4999-8999-999999999999';

  function armarAdmin(opciones: {
    farmacias?: Record<string, unknown>;
    catalogos?: Record<string, unknown>;
    auditoria?: Record<string, unknown>;
  } = {}) {
    const actualizarCompleto = vi.fn().mockImplementation(async () => detalle({ estado: 'pendiente_revision' }));
    const obtenerPorId = vi.fn().mockResolvedValue(detalle({ ultimaObservacion: 'anterior' }));
    const resumenAdmin = vi.fn().mockResolvedValue({
      total: 3,
      porEstado: {
        pendiente_revision: 1,
        confirmada: 2,
        descartada: 0,
      },
      creadasUltimos7Dias: 1,
    });
    const idEstado = vi.fn();
    const idsCaracteristica = vi.fn().mockResolvedValue(new Map([['aire_acondicionado', 1]]));
    const registrar = vi.fn().mockResolvedValue(undefined);

    const farmacias = {
      actualizarCompleto,
      obtenerPorId,
      resumenAdmin,
      ...opciones.farmacias,
    };
    const catalogos = {
      idEstado,
      idsCaracteristica,
      camposActivos: vi.fn().mockResolvedValue([]),
      ...opciones.catalogos,
    };
    const auditoria = { registrar, ...opciones.auditoria };

    const service = new FarmaciaService(farmacias as never, catalogos as never, auditoria as never);
    return { service, actualizarCompleto, idEstado, registrar, resumenAdmin };
  }

  it('PATCH sin estado no pide el catálogo ni envía estadoId', async () => {
    const { service, actualizarCompleto, idEstado } = armarAdmin();
    await service.actualizar(id, { nombre: 'Nuevo nombre' }, usuarioId);
    expect(idEstado).not.toHaveBeenCalled();
    expect(actualizarCompleto).toHaveBeenCalledWith(
      id,
      expect.objectContaining({
        cambios: expect.objectContaining({ nombre: 'Nuevo nombre', actualizadoPor: usuarioId }),
      }),
    );
    expect(actualizarCompleto.mock.calls[0]?.[1]?.cambios).not.toHaveProperty('estadoId');
  });

  it('PATCH con observacion nueva la incluye en el repositorio', async () => {
    const { service, actualizarCompleto } = armarAdmin();
    await service.actualizar(id, { observacion: 'Visita de verificación' }, usuarioId);
    expect(actualizarCompleto).toHaveBeenCalledWith(
      id,
      expect.objectContaining({ textoObservacion: 'Visita de verificación' }),
    );
  });

  it('resumen admin devuelve los tres estados', async () => {
    const { service, resumenAdmin } = armarAdmin();
    const resumen = await service.resumenAdmin();
    expect(resumenAdmin).toHaveBeenCalled();
    expect(resumen.porEstado).toEqual({
      pendiente_revision: 1,
      confirmada: 2,
      descartada: 0,
    });
    expect(Object.keys(resumen.porEstado)).toHaveLength(3);
  });

  it('un valor vacío borra el campo y uno inválido responde valor_invalido', async () => {
    const camposActivos = vi.fn().mockResolvedValue([
      {
        id: 4,
        codigo: 'telefono',
        tipo: 'telefono',
        opciones: null,
        etiqueta: 'Teléfono de la farmacia',
        visiblePublico: true,
      },
    ]);
    const { service, actualizarCompleto } = armarAdmin({ catalogos: { camposActivos } });

    await service.actualizar(id, { campos: { telefono: '   ' } }, usuarioId);
    expect(actualizarCompleto).toHaveBeenCalledWith(
      id,
      expect.objectContaining({ campos: [{ campoId: 4, valor: null }] }),
    );

    await expect(service.actualizar(id, { campos: { telefono: 'abc' } }, usuarioId)).rejects.toMatchObject({
      codigo: 'valor_invalido',
    });
    await expect(service.actualizar(id, { campos: { telefono: 'abc' } }, usuarioId)).rejects.toMatchObject({
      message: expect.anything(),
    });
    try {
      await service.actualizar(id, { campos: { telefono: '12' } }, usuarioId);
      expect.fail('debía rechazar el teléfono');
    } catch (error) {
      expect(error).toMatchObject({ codigo: 'valor_invalido' });
      expect((error as { getResponse: () => { mensaje: string } }).getResponse().mensaje).toContain('telefono');
    }
  });

  it('el panel conserva los campos activos que no son públicos', async () => {
    const conCampos = detalle({
      campos: [
        {
          codigo: 'telefono',
          etiqueta: 'Teléfono de la farmacia',
          tipo: 'telefono',
          valor: '70000000',
          visiblePublico: true,
        },
        {
          codigo: 'regente',
          etiqueta: 'Regente farmacéutico',
          tipo: 'texto',
          valor: 'Ana Pérez',
          visiblePublico: false,
        },
      ],
    });
    const { service } = armarAdmin({
      farmacias: { obtenerPorId: vi.fn().mockResolvedValue(conCampos) },
    });
    const admin = await service.obtenerAdmin(id);
    expect(admin.campos.map((campo) => campo.codigo)).toEqual(['telefono', 'regente']);
    expect(admin.campos[1]?.valor).toBe('Ana Pérez');
  });
});
