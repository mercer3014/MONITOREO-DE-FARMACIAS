import { createHash } from 'node:crypto';
import { argon2id, hash } from 'argon2';
import type { UsuarioAuth } from '../models/usuario.model.js';
import type { SesionGuardada } from '../models/sesion.model.js';
import { AuthService } from './auth.service.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';

const CLAVE = 'clave-correcta-12';

function usuario(parcial: Partial<UsuarioAuth> = {}): UsuarioAuth {
  return {
    id: 'usuario-1',
    correo: 'admin@farmacias.test',
    nombre: 'Admin',
    rol: 'administrador',
    esSistema: true,
    activo: true,
    contrasenaHash: '',
    intentosFallidos: 0,
    bloqueadoHasta: null,
    permisos: [],
    debeCambiarContrasena: false,
    ...parcial,
  };
}

describe('AuthService', () => {
  let contrasenaHash: string;

  beforeAll(async () => {
    contrasenaHash = await hash(CLAVE, { type: argon2id });
  });

  function armar() {
    const usuarios = {
      buscarPorCorreo: vi.fn(),
      buscarPorId: vi.fn(),
      buscarAuthPorId: vi.fn(),
      guardarIntentos: vi.fn(),
      guardarContrasena: vi.fn(),
      registrarAcceso: vi.fn(),
    };
    const sesiones = {
      crear: vi.fn(),
      buscarPorHash: vi.fn(),
      revocar: vi.fn(),
      revocarPorHash: vi.fn(),
      revocarTodas: vi.fn(),
      revocarOtras: vi.fn(),
      rotar: vi.fn().mockResolvedValue(true),
    };
    const tokens = {
      firmarAcceso: vi.fn().mockResolvedValue('jwt-acceso'),
      nuevoRefresh: vi.fn().mockReturnValue({ token: 'renovar-nuevo', hash: 'hash-nuevo' }),
      hash: (token: string) => createHash('sha256').update(token).digest('hex'),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new AuthService(usuarios as never, sesiones as never, tokens as never, auditoria as never);
    return { service, usuarios, sesiones, tokens, auditoria };
  }

  it('bloquea la cuenta al quinto fallo seguido', async () => {
    const { service, usuarios, sesiones } = armar();
    usuarios.buscarPorCorreo.mockResolvedValue(usuario({ contrasenaHash, intentosFallidos: 4 }));

    await expect(
      service.iniciar({ correo: 'admin@farmacias.test', contrasena: 'clave-incorrecta' }, {}),
    ).rejects.toMatchObject({ codigo: 'credenciales_invalidas' });

    expect(usuarios.guardarIntentos).toHaveBeenCalledTimes(1);
    const [id, intentos, hasta] = usuarios.guardarIntentos.mock.calls[0] as [string, number, Date];
    expect(id).toBe('usuario-1');
    expect(intentos).toBe(5);
    expect(hasta).toBeInstanceOf(Date);
    expect(hasta.getTime()).toBeGreaterThan(Date.now() + 14 * 60 * 1000);
    expect(hasta.getTime()).toBeLessThan(Date.now() + 16 * 60 * 1000);
    expect(sesiones.crear).not.toHaveBeenCalled();
  });

  it('rechaza la contraseña correcta mientras el bloqueo sigue vigente', async () => {
    const { service, usuarios, sesiones } = armar();
    usuarios.buscarPorCorreo.mockResolvedValue(
      usuario({
        contrasenaHash,
        intentosFallidos: 5,
        bloqueadoHasta: new Date(Date.now() + 10 * 60 * 1000),
      }),
    );

    await expect(service.iniciar({ correo: 'admin@farmacias.test', contrasena: CLAVE }, {})).rejects.toBeInstanceOf(
      ErrorAplicacion,
    );
    expect(usuarios.guardarIntentos).not.toHaveBeenCalled();
    expect(sesiones.crear).not.toHaveBeenCalled();
  });

  it('rota el token de renovación y revoca el anterior', async () => {
    const { service, usuarios, sesiones } = armar();
    const token = 'token-vigente';
    const sesion: SesionGuardada = {
      id: 'sesion-1',
      usuarioId: 'usuario-1',
      expiraEn: new Date(Date.now() + 60_000),
      revocadaEn: null,
    };
    sesiones.buscarPorHash.mockResolvedValue(sesion);
    usuarios.buscarPorId.mockResolvedValue(usuario());

    const resultado = await service.renovar(token, { ip: '127.0.0.1' });

    expect(sesiones.buscarPorHash).toHaveBeenCalledWith(createHash('sha256').update(token).digest('hex'));
    expect(sesiones.rotar).toHaveBeenCalledWith(
      expect.objectContaining({ sesionId: 'sesion-1', refreshHash: 'hash-nuevo', usuarioId: 'usuario-1' }),
    );
    expect(sesiones.revocar).not.toHaveBeenCalled();
    expect(sesiones.crear).not.toHaveBeenCalled();
    expect(resultado.tokens).toEqual({ acceso: 'jwt-acceso', renovar: 'renovar-nuevo' });
    expect(resultado.usuario).toEqual({
      id: 'usuario-1',
      nombre: 'Admin',
      correo: 'admin@farmacias.test',
      rol: 'administrador',
      permisos: [],
      esSistema: true,
      debeCambiarContrasena: false,
    });
    expect(sesiones.revocarTodas).not.toHaveBeenCalled();
  });

  it('rechaza la renovación cuando el UPDATE no devuelve fila', async () => {
    const { service, usuarios, sesiones, tokens } = armar();
    sesiones.buscarPorHash.mockResolvedValue({
      id: 'sesion-1',
      usuarioId: 'usuario-1',
      expiraEn: new Date(Date.now() + 60_000),
      revocadaEn: new Date(),
    } satisfies SesionGuardada);
    usuarios.buscarPorId.mockResolvedValue(usuario());
    sesiones.rotar.mockResolvedValue(false);

    await expect(service.renovar('token-viejo', {})).rejects.toMatchObject({ codigo: 'sesion_invalida' });
    expect(sesiones.rotar).toHaveBeenCalledWith(expect.objectContaining({ sesionId: 'sesion-1', usuarioId: 'usuario-1' }));
    expect(tokens.firmarAcceso).not.toHaveBeenCalled();
    expect(sesiones.crear).not.toHaveBeenCalled();
  });

  it.each([
    ['inactivo', { activo: false }],
    ['bloqueado', { bloqueadoHasta: new Date(Date.now() + 60_000) }],
    ['inexistente', null],
  ] as const)('rechaza renovar si el usuario está %s', async (_caso, parcial) => {
    const { service, usuarios, sesiones } = armar();
    sesiones.buscarPorHash.mockResolvedValue({
      id: 'sesion-1',
      usuarioId: 'usuario-1',
      expiraEn: new Date(Date.now() + 60_000),
      revocadaEn: null,
    } satisfies SesionGuardada);
    usuarios.buscarPorId.mockResolvedValue(parcial === null ? null : usuario(parcial));

    await expect(service.renovar('token-vigente', {})).rejects.toMatchObject({ codigo: 'sesion_invalida' });
    expect(sesiones.rotar).not.toHaveBeenCalled();
  });

  it('usuarioActual no devuelve una cuenta inactiva ni bloqueada', async () => {
    const { service, usuarios } = armar();
    usuarios.buscarPorId.mockResolvedValueOnce(usuario({ activo: false }));
    await expect(service.usuarioActual('usuario-1')).resolves.toBeNull();

    usuarios.buscarPorId.mockResolvedValueOnce(usuario({ bloqueadoHasta: new Date(Date.now() + 60_000) }));
    await expect(service.usuarioActual('usuario-1')).resolves.toBeNull();

    usuarios.buscarPorId.mockResolvedValueOnce(null);
    await expect(service.usuarioActual('usuario-1')).resolves.toBeNull();
  });

  it('revocarTodas delega en el repositorio de sesiones', async () => {
    const { service, sesiones } = armar();
    await service.revocarTodas('usuario-1');
    expect(sesiones.revocarTodas).toHaveBeenCalledWith('usuario-1');
  });

  it('la bitácora de un intento fallido no guarda la contraseña', async () => {
    const { service, usuarios, auditoria } = armar();
    const claveMala = 'clave-que-no-debe-guardarse';
    usuarios.buscarPorCorreo.mockResolvedValue(usuario({ contrasenaHash }));

    await expect(
      service.iniciar({ correo: 'admin@farmacias.test', contrasena: claveMala }, { ip: '127.0.0.1' }),
    ).rejects.toMatchObject({ codigo: 'credenciales_invalidas' });

    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'sesion.fallida',
        usuarioId: 'usuario-1',
        datos: { correo: 'admin@farmacias.test' },
        ip: '127.0.0.1',
      }),
    );
    expect(JSON.stringify(auditoria.registrar.mock.calls)).not.toContain(claveMala);
  });

  it('cambiar la contraseña no deja la clave ni el hash en la bitácora', async () => {
    const { service, usuarios, sesiones, auditoria } = armar();
    const nueva = 'clave-nueva-segura-99';
    usuarios.buscarAuthPorId.mockResolvedValue(usuario({ contrasenaHash }));

    await service.cambiarContrasena('usuario-1', { actual: CLAVE, nueva }, { ip: '127.0.0.1' }, 'cookie-actual');

    expect(sesiones.revocarOtras).toHaveBeenCalledWith(
      'usuario-1',
      createHash('sha256').update('cookie-actual').digest('hex'),
    );
    expect(usuarios.guardarContrasena).toHaveBeenCalledWith(
      'usuario-1',
      expect.any(String),
      { debeCambiarContrasena: false, limpiarBloqueo: false },
    );
    const registro = auditoria.registrar.mock.calls[0]?.[0] as { accion: string; datos: unknown };
    expect(registro.accion).toBe('sesion.cambiar_contrasena');
    expect(registro.datos).toBeNull();
    expect(JSON.stringify(auditoria.registrar.mock.calls)).not.toContain(CLAVE);
    expect(JSON.stringify(auditoria.registrar.mock.calls)).not.toContain(nueva);
  });
});
