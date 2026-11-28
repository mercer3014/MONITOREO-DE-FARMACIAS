/** Recorre la causa: Drizzle envuelve el error 23505 de PostgreSQL. */
export function esViolacionUnica(error: unknown): boolean {
  let actual: unknown = error;
  for (let nivel = 0; nivel < 5 && actual && typeof actual === 'object'; nivel += 1) {
    if ('code' in actual && (actual as { code?: unknown }).code === '23505') return true;
    actual = 'cause' in actual ? (actual as { cause?: unknown }).cause : undefined;
  }
  return false;
}
