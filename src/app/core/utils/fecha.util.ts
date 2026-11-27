/**
 * Fecha de hoy en la zona horaria del dispositivo, como "YYYY-MM-DD".
 * `new Date().toISOString()` usa UTC: en Colombia (UTC-5), después de las 7 p.m. devolvía el día siguiente.
 */
export function hoyLocal(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}
