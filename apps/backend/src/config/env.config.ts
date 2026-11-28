import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Global, Module } from '@nestjs/common';
import { z } from 'zod';

/** Carga `.env` sin pisar variables que ya vengan del entorno. */
export function cargarArchivoEnv(ruta = resolve(process.cwd(), '.env')): void {
  if (!existsSync(ruta)) return;
  const texto = readFileSync(ruta, 'utf8');
  for (const linea of texto.split(/\r?\n/)) {
    const limpia = linea.trim();
    if (!limpia || limpia.startsWith('#')) continue;
    const separador = limpia.indexOf('=');
    if (separador <= 0) continue;
    const clave = limpia.slice(0, separador).trim();
    let valor = limpia.slice(separador + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    if (process.env[clave] === undefined) process.env[clave] = valor;
  }
}

cargarArchivoEnv();

const esquemaEntorno = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3010),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGINS: z.string().min(1),
  JWT_SECRET: z.string().min(32),
});

export interface Entorno {
  nodo: 'development' | 'test' | 'production';
  puerto: number;
  databaseUrl: string;
  corsOrigins: string[];
  jwtSecret: string;
  produccion: boolean;
}

export const ENTORNO = Symbol('ENTORNO');

/** Valida el entorno al arrancar. El mensaje no incluye valores (pueden ser secretos). */
export function cargarEntorno(origen: NodeJS.ProcessEnv = process.env): Entorno {
  const resultado = esquemaEntorno.safeParse(origen);
  if (!resultado.success) {
    const campos = resultado.error.issues
      .map((issue) => issue.path.join('.') || 'entorno')
      .join(', ');
    throw new Error(`Variables de entorno inválidas: ${campos}`);
  }
  const corsOrigins = resultado.data.CORS_ORIGINS.split(',')
    .map((origenCors) => origenCors.trim())
    .filter(Boolean);
  if (corsOrigins.length === 0) {
    throw new Error('Variables de entorno inválidas: CORS_ORIGINS');
  }
  return {
    nodo: resultado.data.NODE_ENV,
    puerto: resultado.data.PORT,
    databaseUrl: resultado.data.DATABASE_URL,
    corsOrigins,
    jwtSecret: resultado.data.JWT_SECRET,
    produccion: resultado.data.NODE_ENV === 'production',
  };
}

@Global()
@Module({
  providers: [{ provide: ENTORNO, useFactory: () => cargarEntorno() }],
  exports: [ENTORNO],
})
export class EntornoModule {}
