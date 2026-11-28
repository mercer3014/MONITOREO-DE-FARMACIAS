import { CODIGOS_PERMISO, type CodigoPermiso } from '@farmacia/shared';

/** Un rol de sistema tiene siempre el catálogo completo, aunque la tabla esté desactualizada. */
export function resolverPermisos(esSistema: boolean, codigos: readonly string[]): CodigoPermiso[] {
  if (esSistema) return [...CODIGOS_PERMISO];
  const presentes = new Set(codigos);
  return CODIGOS_PERMISO.filter((codigo) => presentes.has(codigo));
}
