import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ErrorAplicacion } from '../error-aplicacion.js';

function camino(path: ReadonlyArray<PropertyKey | { key: PropertyKey }> | undefined): string {
  return (path ?? [])
    .map((segmento) => {
      if (typeof segmento === 'object' && segmento && 'key' in segmento) return String(segmento.key);
      return String(segmento);
    })
    .join('.');
}

/** Valida con los esquemas Zod (Standard Schema) y responde en español. */
export const tuberiaValidacion = new StandardSchemaValidationPipe({
  exceptionFactory: (issues) =>
    new ErrorAplicacion(
      400,
      'solicitud_invalida',
      'La solicitud no es válida.',
      issues.map((issue) => ({
        camino: camino(issue.path),
        mensaje: issue.message,
      })),
      true,
    ),
});
