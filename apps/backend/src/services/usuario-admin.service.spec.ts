import type { CodigoPermiso } from '@farmacia/shared';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import type { ActorAdmin, UsuarioDetalle } from '../models/usuario.model.js';
import { UsuarioAdminService } from './usuario-admin.service.js';

const ACTOR = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTRO = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function actor(parcial: Partial<ActorAdmin> = {}): ActorAdmin {
  return {
    id: ACTOR,
    rol: 'administrador',
    permisos: [] as CodigoPermiso[],
    esSistema: true,
    ...parcial,
  };
}

function detalle(parcial: Partial<UsuarioDetalle> = {}): UsuarioDetalle {
  return {
    id: ACTOR,
    correo: 'admin@farmacias.test',
    nombre: 'Admin',
    rol: { id: 1, codigo: 'administrador', nombre: 'Administrador', esSistema: true },
    activo: true,
    bloqueadoHasta: null,
    debeCambiarContrasena: false,
    ultimoAccesoEn: null,
    creadoEn: new Date('2026-11-01T00:00:00.000Z'),
    ...parcial,
  };
}

const rolEditor = {
  id: 2,
  codigo: 'editor',
  nombre: 'Editor',
  esSistema: false,
  permisos: [] as CodigoPermiso[],
  usuarios: 0,
  descripcion: null,
};

const rolSistema = {
  id: 1,
  codigo: 'root',
  nombre: 'Root',
  esSistema: true,
  permisos: [] as CodigoPermiso[],
  usuarios: 1,
  descripcion: null,
};

describe('UsuarioAdminService', () => {
  function armar(actual = detalle()) {
    const usuarios = {
      obtener: vi.fn().mockResolvedValue(actual),
      actualizar: vi.fn().mockResolvedValue('ok'),
      crear: vi.fn(),
      existeCorreo: vi.fn(),
      guardarContrasena: vi.fn().mockResolvedValue(undefined),
      desbloquear: vi.fn(),
    };
    const roles = { obtener: vi.fn() };
    const auth = { revocarTodas: vi.fn().mockResolvedValue(undefined) };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new UsuarioAdminService(usuarios as never, roles as never, auth as never, auditoria as never);
    return { service, usuarios, roles, auth, auditoria };
  }

  it('nadie puede desactivarse a sí mismo', async () => {
    const { service, usuarios, auth } = armar();
    await expect(service.actualizar(ACTOR, { activo: false }, actor())).rejects.toMatchObject({
      codigo: 'auto_desactivacion',
    });
    expect(usuarios.actualizar).not.toHaveBeenCalled();
    expect(auth.revocarTodas).not.toHaveBeenCalled();
  });

  it('no se puede quitar el último administrador activo', async () => {
    const { service, usuarios, auth } = armar();
    usuarios.actualizar.mockResolvedValue('sin_administrador');
    await expect(service.actualizar(ACTOR, { activo: false }, actor({ id: OTRO }))).rejects.toMatchObject({
      codigo: 'sin_administrador',
    });
    expect(usuarios.actualizar).toHaveBeenCalledWith(
      ACTOR,
      expect.objectContaining({ activo: false, rolId: 1 }),
      true,
    );
    expect(auth.revocarTodas).not.toHaveBeenCalled();
  });

  it('desactivar a otro usuario revoca sus sesiones', async () => {
    const editor = detalle({
      id: OTRO,
      correo: 'editor@farmacias.test',
      rol: { id: 2, codigo: 'editor', nombre: 'Editor', esSistema: false },
    });
    const { service, usuarios, auth } = armar(editor);
    usuarios.obtener.mockResolvedValueOnce(editor).mockResolvedValueOnce({ ...editor, activo: false });

    await service.actualizar(OTRO, { activo: false }, actor({ esSistema: false, rol: 'editor' }), '127.0.0.1');

    expect(usuarios.actualizar).toHaveBeenCalledWith(OTRO, expect.objectContaining({ activo: false }), false);
    expect(auth.revocarTodas).toHaveBeenCalledWith(OTRO);
  });

  it('crear y restablecer no guardan la contraseña en la bitácora', async () => {
    const temporal = 'temporal-secreta-99';
    const creado = detalle({
      id: OTRO,
      correo: 'nuevo@farmacias.test',
      rol: { id: 2, codigo: 'editor', nombre: 'Editor', esSistema: false },
    });
    const { service, usuarios, roles, auditoria } = armar(creado);
    roles.obtener.mockResolvedValue(rolEditor);
    usuarios.existeCorreo.mockResolvedValue(false);
    usuarios.crear.mockResolvedValue({ id: OTRO });
    usuarios.obtener.mockResolvedValue(creado);

    await service.crear(
      { correo: 'nuevo@farmacias.test', nombre: 'Nuevo', rolId: 2, contrasena: temporal },
      actor(),
    );
    await service.restablecer(OTRO, temporal, actor());

    const texto = JSON.stringify(auditoria.registrar.mock.calls);
    expect(texto).not.toContain(temporal);
    expect(texto).not.toContain('contrasenaHash');
    expect(auditoria.registrar).toHaveBeenCalledWith(expect.objectContaining({ accion: 'usuario.crear' }));
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'usuario.restablecer_contrasena', datos: { correo: creado.correo } }),
    );
  });

  it('quien no es de sistema no asigna ni administra un rol de sistema', async () => {
    const editor = actor({ id: OTRO, rol: 'editor', esSistema: false, permisos: ['usuarios.gestionar'] });
    const { service, usuarios, roles, auth } = armar();
    roles.obtener.mockResolvedValue(rolSistema);

    const crear = await service
      .crear({ correo: 'nuevo@farmacias.test', nombre: 'Nuevo', rolId: 1, contrasena: 'temporal-segura-99' }, editor)
      .catch((error: unknown) => error);
    expect(crear).toBeInstanceOf(ErrorAplicacion);
    expect((crear as ErrorAplicacion).codigo).toBe('requiere_administrador');
    expect((crear as ErrorAplicacion).getStatus()).toBe(403);
    expect(usuarios.crear).not.toHaveBeenCalled();

    const editar = await service.actualizar(ACTOR, { nombre: 'Otro nombre' }, editor).catch((error: unknown) => error);
    expect(editar).toMatchObject({ codigo: 'requiere_administrador' });
    expect(usuarios.actualizar).not.toHaveBeenCalled();

    const clave = await service.restablecer(ACTOR, 'temporal-segura-99', editor).catch((error: unknown) => error);
    expect(clave).toMatchObject({ codigo: 'requiere_administrador' });
    expect(usuarios.guardarContrasena).not.toHaveBeenCalled();

    const desbloqueo = await service.desbloquear(ACTOR, editor).catch((error: unknown) => error);
    expect(desbloqueo).toMatchObject({ codigo: 'requiere_administrador' });
    expect(usuarios.desbloquear).not.toHaveBeenCalled();
    expect(auth.revocarTodas).not.toHaveBeenCalled();
  });

  it('quien no es de sistema no puede dar un rol de sistema a otra cuenta', async () => {
    const editor = detalle({
      id: OTRO,
      rol: { id: 2, codigo: 'editor', nombre: 'Editor', esSistema: false },
    });
    const { service, usuarios, roles } = armar(editor);
    roles.obtener.mockResolvedValue(rolSistema);

    await expect(
      service.actualizar(OTRO, { rolId: 1 }, actor({ esSistema: false, rol: 'editor' })),
    ).rejects.toMatchObject({ codigo: 'requiere_administrador' });
    expect(usuarios.actualizar).not.toHaveBeenCalled();
  });

  it('un administrador de sistema puede crear, editar, restablecer y desbloquear cuentas de sistema', async () => {
    const sistema = actor({ esSistema: true, permisos: [] });
    const cuenta = detalle({ id: OTRO, correo: 'root@farmacias.test', rol: { ...detalle().rol, esSistema: true } });
    const { service, usuarios, roles, auth } = armar(cuenta);
    roles.obtener.mockResolvedValue(rolSistema);
    usuarios.existeCorreo.mockResolvedValue(false);
    usuarios.crear.mockResolvedValue({ id: OTRO });
    usuarios.obtener.mockResolvedValue(cuenta);

    await service.crear(
      { correo: 'root@farmacias.test', nombre: 'Root', rolId: 1, contrasena: 'temporal-segura-99' },
      sistema,
    );
    await service.actualizar(OTRO, { nombre: 'Root dos' }, sistema);
    await service.restablecer(OTRO, 'temporal-segura-99', sistema);
    await service.desbloquear(OTRO, sistema);

    expect(usuarios.crear).toHaveBeenCalledWith(expect.objectContaining({ rolId: 1, correo: 'root@farmacias.test' }));
    expect(usuarios.actualizar).toHaveBeenCalledWith(OTRO, expect.objectContaining({ nombre: 'Root dos' }), true);
    expect(usuarios.guardarContrasena).toHaveBeenCalled();
    expect(usuarios.desbloquear).toHaveBeenCalledWith(OTRO);
    expect(auth.revocarTodas).toHaveBeenCalledWith(OTRO);
  });

  it('no puede quitarse un rol de sistema aunque el código no sea administrador', async () => {
    const actual = detalle({ rol: { id: 7, codigo: 'root', nombre: 'Root', esSistema: true } });
    const { service, usuarios, roles } = armar(actual);
    roles.obtener.mockResolvedValue(rolEditor);

    await expect(service.actualizar(ACTOR, { rolId: 2 }, actor({ rol: 'root' }))).rejects.toMatchObject({
      codigo: 'auto_cambio_rol',
    });
    expect(usuarios.actualizar).not.toHaveBeenCalled();
  });
});
