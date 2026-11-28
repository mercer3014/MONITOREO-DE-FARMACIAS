import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DB, type BaseDatos } from '../database/database.provider.js';

@Injectable()
export class SaludRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }
}
