import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, isNull, ne, sql } from 'drizzle-orm';
import { DB, type BaseDatos } from '../database/database.provider.js';
import { sesion } from '../database/schema/index.js';
import type { SesionGuardada } from '../models/sesion.model.js';
import { normalizarIp } from '../security/ip.js';

interface NuevaSesion {
  usuarioId: string;
  refreshHash: string;
  expiraEn: Date;
  ip?: string | null;
  agente?: string | null;
}

@Injectable()
export class SesionRepository {
  constructor(@Inject(DB) private readonly db: BaseDatos) {}

  async crear(datos: NuevaSesion): Promise<void> {
    await this.db.insert(sesion).values(valoresSesion(datos));
  }

  /**
   * Revoca la sesión solo si sigue vigente y crea la siguiente en la misma
   * transacción. El UPDATE es:
   * `UPDATE sesion SET revocada_en = now() WHERE id = $1 AND revocada_en IS NULL AND expira_en > now() RETURNING id`.
   *
   * Si no devuelve fila (el token ya se usó, venció o perdió la carrera),
   * revoca todas las sesiones del usuario en esa misma transacción y
   * devuelve false. No lanza: la revocación tiene que confirmarse.
   */
  async rotar(datos: NuevaSesion & { sesionId: string }): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const revocadas = await tx
        .update(sesion)
        .set({ revocadaEn: sql`now()` })
        .where(
          and(eq(sesion.id, datos.sesionId), isNull(sesion.revocadaEn), gt(sesion.expiraEn, sql`now()`)),
        )
        .returning({ id: sesion.id });
      if (revocadas.length === 0) {
        await tx
          .update(sesion)
          .set({ revocadaEn: sql`now()` })
          .where(and(eq(sesion.usuarioId, datos.usuarioId), isNull(sesion.revocadaEn)));
        return false;
      }
      await tx.insert(sesion).values(valoresSesion(datos));
      return true;
    });
  }

  async buscarPorHash(refreshHash: string): Promise<SesionGuardada | null> {
    const [fila] = await this.db
      .select({
        id: sesion.id,
        usuarioId: sesion.usuarioId,
        expiraEn: sesion.expiraEn,
        revocadaEn: sesion.revocadaEn,
      })
      .from(sesion)
      .where(eq(sesion.refreshHash, refreshHash))
      .limit(1);
    return fila ?? null;
  }

  async revocar(id: string): Promise<void> {
    await this.db
      .update(sesion)
      .set({ revocadaEn: new Date() })
      .where(and(eq(sesion.id, id), isNull(sesion.revocadaEn)));
  }

  async revocarPorHash(refreshHash: string): Promise<void> {
    await this.db
      .update(sesion)
      .set({ revocadaEn: new Date() })
      .where(and(eq(sesion.refreshHash, refreshHash), isNull(sesion.revocadaEn)));
  }

  /**
   * Revoca todas las sesiones que aún no tienen `revocada_en`.
   * Lo usan la desactivación y el restablecimiento de contraseña.
   * `AuthService.revocarTodas` es el punto de entrada.
   */
  async revocarTodas(usuarioId: string): Promise<void> {
    await this.db
      .update(sesion)
      .set({ revocadaEn: sql`now()` })
      .where(and(eq(sesion.usuarioId, usuarioId), isNull(sesion.revocadaEn)));
  }

  /** Revoca las sesiones vigentes salvo, si se indica, la de la cookie actual. */
  async revocarOtras(usuarioId: string, exceptoHash?: string): Promise<void> {
    await this.db
      .update(sesion)
      .set({ revocadaEn: sql`now()` })
      .where(
        and(
          eq(sesion.usuarioId, usuarioId),
          isNull(sesion.revocadaEn),
          exceptoHash ? ne(sesion.refreshHash, exceptoHash) : undefined,
        ),
      );
  }
}

function valoresSesion(datos: NuevaSesion) {
  return {
    usuarioId: datos.usuarioId,
    refreshHash: datos.refreshHash,
    expiraEn: datos.expiraEn,
    ip: normalizarIp(datos.ip),
    agenteUsuario: datos.agente?.slice(0, 300) ?? null,
  };
}
