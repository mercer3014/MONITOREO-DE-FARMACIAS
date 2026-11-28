import { usuario } from '../database/schema/index.js';
import { UsuarioRepository } from './usuario.repository.js';

const ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

interface Consulta {
  where: ReturnType<typeof vi.fn>;
  for: ReturnType<typeof vi.fn>;
  set: ReturnType<typeof vi.fn>;
  condiciones: unknown[];
}

function consulta(filas: unknown[], orden: string[], marca: string): Consulta {
  const q = {} as Consulta & Record<string, unknown>;
  const volver = () => q;
  q.condiciones = [];
  q.from = vi.fn(volver);
  q.innerJoin = vi.fn(volver);
  q.orderBy = vi.fn(volver);
  q.limit = vi.fn(volver);
  q.set = vi.fn(volver);
  q.where = vi.fn((condicion: unknown) => {
    q.condiciones.push(condicion);
    return q;
  });
  q.for = vi.fn((modo: string) => {
    orden.push(`for:${modo}`);
    return q;
  });
  q.then = (resolve: (valor: unknown) => unknown, reject?: (error: unknown) => unknown) => {
    orden.push(marca);
    return Promise.resolve(filas).then(resolve, reject);
  };
  return q;
}

/** Nombres de columna que aparecen en un filtro de Drizzle, sin recorrer el grafo entero. */
function columnasDe(valor: unknown, vistos = new Set<object>()): string[] {
  if (!valor || typeof valor !== 'object') return [];
  if (vistos.has(valor)) return [];
  vistos.add(valor);
  if ('queryChunks' in valor && Array.isArray((valor as { queryChunks: unknown[] }).queryChunks)) {
    return (valor as { queryChunks: unknown[] }).queryChunks.flatMap((trozo) => columnasDe(trozo, vistos));
  }
  const columna = valor as { name?: unknown; table?: unknown };
  if (typeof columna.name === 'string' && columna.table) return [columna.name];
  return [];
}

function armar(lectura: unknown[], conteo: unknown[] = []) {
  const orden: string[] = [];
  const consultas: Consulta[] = [];
  const tx = {
    select: vi.fn(() => {
      const indice = consultas.length;
      const filas = indice === 0 ? [] : indice === 1 ? lectura : conteo;
      const marca = indice === 0 ? 'bloqueo' : indice === 1 ? 'lectura' : 'conteo';
      const q = consulta(filas, orden, marca);
      consultas.push(q);
      return q;
    }),
    update: vi.fn(() => consulta([], orden, 'actualizacion')),
  };
  const db = {
    select: () => {
      throw new Error('el conteo salió de la transacción');
    },
    update: () => {
      throw new Error('la actualización salió de la transacción');
    },
    transaction: vi.fn(async (fn: (cliente: typeof tx) => Promise<unknown>) => fn(tx)),
  };
  return { repo: new UsuarioRepository(db as never), tx, db, orden, consultas };
}

describe('UsuarioRepository.actualizar', () => {
  const cambios = { nombre: 'Admin', rolId: 1, activo: false };

  it('bloquea los usuarios con rol de sistema y no escribe si no queda otro activo', async () => {
    const { repo, tx, db, orden, consultas } = armar([{ activo: true, esSistema: true }], [{ total: 0 }]);

    await expect(repo.actualizar(ID, cambios, true)).resolves.toBe('sin_administrador');

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(consultas[0]?.for).toHaveBeenCalledWith('update', { of: usuario });
    expect(orden).toEqual(['for:update', 'bloqueo', 'lectura', 'conteo']);
    expect(tx.update).not.toHaveBeenCalled();
    expect(columnasDe(consultas[0]?.condiciones[0])).toContain('es_sistema');
    expect(columnasDe(consultas[2]?.condiciones[0])).toEqual(expect.arrayContaining(['activo', 'es_sistema']));
    expect(columnasDe(consultas[2]?.condiciones[0])).not.toContain('codigo');
  });

  it('cuenta dentro de la transacción y recién entonces actualiza si queda otro administrador', async () => {
    const { repo, tx, orden } = armar([{ activo: true, esSistema: true }], [{ total: 1 }]);

    await expect(repo.actualizar(ID, cambios, true)).resolves.toBe('ok');

    expect(orden).toEqual(['for:update', 'bloqueo', 'lectura', 'conteo', 'actualizacion']);
    expect(tx.update).toHaveBeenCalledTimes(1);
  });

  it('no cuenta si la cuenta no deja de ser administrador de sistema', async () => {
    const { repo, orden, consultas } = armar([{ activo: true, esSistema: true }]);

    await expect(repo.actualizar(ID, { nombre: 'Nuevo', rolId: 1, activo: true }, true)).resolves.toBe('ok');

    expect(orden).toEqual(['for:update', 'bloqueo', 'lectura', 'actualizacion']);
    expect(consultas).toHaveLength(2);
  });
});
