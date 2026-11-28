import { Inject, Injectable } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { ENTORNO, type Entorno } from '../config/env.config.js';
import * as esquema from './schema/index.js';

export const DB = Symbol('DB');

export type BaseDatos = NodePgDatabase<typeof esquema> & { $client: pg.Pool };

export const databaseProvider = {
  provide: DB,
  inject: [ENTORNO],
  useFactory: (entorno: Entorno): BaseDatos => {
    const pool = new pg.Pool({ connectionString: entorno.databaseUrl });
    return drizzle(pool, { schema: esquema });
  },
};

@Injectable()
export class CierreBase {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async cerrar(): Promise<void> {
    const cliente = this.db.$client;
    if (cliente && typeof cliente.end === 'function') await cliente.end();
  }
}
