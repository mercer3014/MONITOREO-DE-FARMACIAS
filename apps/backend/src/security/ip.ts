/** Deja solo direcciones que PostgreSQL acepta en una columna inet. */
export function normalizarIp(ip?: string | null): string | null {
  if (!ip) return null;
  const valor = ip.trim().replace(/^::ffff:/i, '');
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(valor) && valor.split('.').every((octeto) => Number(octeto) <= 255)) {
    return valor;
  }
  if (/^[0-9a-f:]+$/i.test(valor) && valor.includes(':')) return valor;
  return null;
}
