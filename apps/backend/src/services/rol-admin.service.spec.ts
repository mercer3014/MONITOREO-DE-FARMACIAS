import type { CodigoPermiso, RolAdmin } from '@farmacia/shared';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import type { ActorAdmin } from '../models/usuario.model.js';
import { RolAdminService } from './rol-admin.service.js';

function actor(parcial: Partial<ActorAdmin> = {}): ActorAdmin {
  return {
    id: 'actor',
    rol: 'administrador',
    permisos: [],
    esSistema: true,
    ...parcial,
  };
}

function rol(parcial: Partial<RolAdmin> = {}): RolAdmin {
  return {
    id: 1,
    codigo: 'administrador',
    nombre: 'Administrador',
    descripcion: 'Acceso completo al sistema.',
    esSistema: true,
    permisos: [],
    usuarios: 1,
    ...parcial,
  };
}

const editor = actor({
  rol: 'editor',
  esSistema: false,
  permisos: ['roles.gestionar', 'farmacias.ver'] as CodigoPermiso[],
});

describe('RolAdminService', () => {
  function armar(actual = rol()) {
    const roles = {
      obtener: vi.fn().mockResolvedValue(actual),
      obtenerPorCodigo: vi.fn().mockResolvedValue(null),
      actualizar: vi.fn(),
      eliminar: vi.fn(),
      crear: vi.fn(),
      idsPermiso: vi.fn().mockResolvedValue(new Map()),
    };
    const auditoria = { registrar: vi.fn() };
    const service = new RolAdminService(roles as never, auditoria as never);
    return { service, roles };
  }

  const cuerpo = { codigo: 'otro', nombre: 'Otro', descripcion: null, permisos: [] as CodigoPermiso[] };

  it('no se puede editar un rol de sistema', async () => {
    const { service, roles } = armar();
    await expect(service.actualizar(1, cuerpo, actor())).rejects.toMatchObject({
      codigo: 'rol_de_sistema',
    });
    expect(roles.actualizar).not.toHaveBeenCalled();
  });

  it('no se puede borrar un rol de sistema', async () => {
    const { service, roles } = armar();
    await expect(service.eliminar(1, actor())).rejects.toMatchObject({ codigo: 'rol_de_sistema' });
    expect(roles.eliminar).not.toHaveBeenCalled();
  });

  it('no se puede borrar un rol que tiene usuarios', async () => {
    const { service, roles } = armar(rol({ id: 4, codigo: 'turno', esSistema: false, usuarios: 2 }));
    await expect(service.eliminar(4, actor())).rejects.toMatchObject({ codigo: 'rol_en_uso' });
    expect(roles.eliminar).not.toHaveBeenCalled();
  });

  it('quien no es de sistema no concede permisos que no tiene', async () => {
    const { service, roles } = armar();
    const datos = { ...cuerpo, codigo: 'turno', permisos: ['usuarios.gestionar'] as CodigoPermiso[] };

    const error = await service.crear(datos, editor).catch((causa: unknown) => causa);
    expect(error).toBeInstanceOf(ErrorAplicacion);
    expect((error as ErrorAplicacion).codigo).toBe('permiso_no_delegable');
    expect((error as ErrorAplicacion).getStatus()).toBe(403);
    expect((error as ErrorAplicacion).getResponse()).toMatchObject({
      mensaje: expect.stringContaining('usuarios.gestionar'),
    });
    expect(roles.crear).not.toHaveBeenCalled();

    const turno = rol({ id: 4, codigo: 'turno', esSistema: false, permisos: ['farmacias.ver'], usuarios: 0 });
    const edicion = armar(turno);
    await expect(edicion.service.actualizar(4, { ...datos, nombre: 'Turno' }, editor)).rejects.toMatchObject({
      codigo: 'permiso_no_delegable',
    });
    expect(edicion.roles.actualizar).not.toHaveBeenCalled();
  });

  it('quien no es de sistema no edita ni borra su propio rol', async () => {
    const propio = rol({ id: 4, codigo: 'editor', esSistema: false, permisos: ['farmacias.ver'], usuarios: 0 });
    const { service, roles } = armar(propio);
    const datos = { codigo: 'editor', nombre: 'Editor', descripcion: null, permisos: ['farmacias.ver'] as CodigoPermiso[] };

    await expect(service.actualizar(4, datos, editor)).rejects.toMatchObject({ codigo: 'rol_propio' });
    await expect(service.eliminar(4, editor)).rejects.toMatchObject({ codigo: 'rol_propio' });
    expect(roles.actualizar).not.toHaveBeenCalled();
    expect(roles.eliminar).not.toHaveBeenCalled();
    expect(roles.idsPermiso).not.toHaveBeenCalled();
  });

  it('quien no es de sistema puede editar otro rol si solo delega permisos propios', async () => {
    const turno = rol({ id: 4, codigo: 'turno', esSistema: false, permisos: [], usuarios: 0, nombre: 'Turno' });
    const { service, roles } = armar(turno);
    roles.idsPermiso.mockResolvedValue(new Map([['farmacias.ver', 2]]));

    await service.actualizar(
      4,
      { codigo: 'turno', nombre: 'Turno', descripcion: null, permisos: ['farmacias.ver'] },
      editor,
    );

    expect(roles.actualizar).toHaveBeenCalledWith(4, expect.objectContaining({ permisoIds: [2] }));
  });

  it('un administrador de sistema puede crear, editar y borrar concediendo cualquier permiso', async () => {
    const sistema = actor({ esSistema: true, permisos: [], rol: 'editor' });
    const libre = rol({ id: 4, codigo: 'turno', esSistema: false, permisos: [], usuarios: 0, nombre: 'Turno' });
    const { service, roles } = armar(libre);
    roles.idsPermiso.mockResolvedValue(new Map([['usuarios.gestionar', 9]]));
    roles.crear.mockResolvedValue({ id: 8 });
    const datos = {
      codigo: 'turno',
      nombre: 'Turno nuevo',
      descripcion: null,
      permisos: ['usuarios.gestionar'] as CodigoPermiso[],
    };

    await service.crear(datos, sistema);
    await service.actualizar(4, datos, sistema);
    await service.eliminar(4, sistema);

    expect(roles.crear).toHaveBeenCalledWith(expect.objectContaining({ permisoIds: [9] }));
    expect(roles.actualizar).toHaveBeenCalledWith(4, expect.objectContaining({ permisoIds: [9] }));
    expect(roles.eliminar).toHaveBeenCalledWith(4);
  });
});
