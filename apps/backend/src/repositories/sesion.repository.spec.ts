import { SesionRepository } from './sesion.repository.js';

function baseCon(filas: { id: string }[]) {
  const returning = vi.fn().mockResolvedValue(filas);
  const where = vi.fn().mockImplementation(() => Object.assign(Promise.resolve(), { returning }));
  const set = vi.fn().mockReturnValue({ where });
  const update = vi.fn().mockReturnValue({ set });
  const values = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn().mockReturnValue({ values });
  const tx = { update, insert };
  const db = { transaction: vi.fn(async (fn: (cliente: typeof tx) => Promise<boolean>) => fn(tx)) };
  return { db, update, insert, values, returning };
}

describe('SesionRepository.rotar', () => {
  const datos = {
    sesionId: 'sesion-1',
    usuarioId: 'usuario-1',
    refreshHash: 'hash-nuevo',
    expiraEn: new Date('2026-12-01T00:00:00.000Z'),
    ip: '203.0.113.8',
    agente: 'vitest',
  };

  it('revoca todas las sesiones si el UPDATE no devuelve fila', async () => {
    const { db, update, insert, returning } = baseCon([]);
    const repo = new SesionRepository(db as never);

    await expect(repo.rotar(datos)).resolves.toBe(false);

    expect(returning).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(2);
    expect(insert).not.toHaveBeenCalled();
  });

  it('crea la sesión nueva en la misma transacción si el UPDATE devuelve fila', async () => {
    const { db, update, insert, values } = baseCon([{ id: 'sesion-1' }]);
    const repo = new SesionRepository(db as never);

    await expect(repo.rotar(datos)).resolves.toBe(true);

    expect(update).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ usuarioId: 'usuario-1', refreshHash: 'hash-nuevo', ip: '203.0.113.8' }),
    );
  });
});
