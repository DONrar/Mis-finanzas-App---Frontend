export interface GrupoFecha<T> {
  etiqueta: string;
  items: T[];
}

/**
 * Agrupa una lista ya ordenada por fecha en secciones con etiqueta relativa (Hoy, Mañana,
 * Ayer, día de la semana si está cerca, o "10 de agosto" si está más lejos). Útil para
 * listas tipo extracto bancario donde varias filas comparten la misma fecha.
 */
export function agruparPorFecha<T>(items: T[], obtenerFecha: (item: T) => string): GrupoFecha<T>[] {
  const grupos: GrupoFecha<T>[] = [];
  for (const item of items) {
    const fecha = obtenerFecha(item);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && obtenerFecha(ultimo.items[0]) === fecha) {
      ultimo.items.push(item);
    } else {
      grupos.push({ etiqueta: etiquetaFecha(fecha), items: [item] });
    }
  }
  return grupos;
}

/** true si la fecha (YYYY-MM-DD) ya pasó respecto a hoy. Útil para resaltar vencidas. */
export function esFechaVencida(fechaStr: string): boolean {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return new Date(fechaStr + 'T00:00:00') < hoy;
}

/** "Hoy" / "Mañana" / "Ayer" / día de la semana (±7 días) / "10 de agosto" más lejos. */
function etiquetaFecha(fechaStr: string): string {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fecha = new Date(fechaStr + 'T00:00:00');
  const dias = Math.round((fecha.getTime() - hoy.getTime()) / 86_400_000);

  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  if (dias >= -7 && dias <= 7) {
    const diaSemana = fecha.toLocaleDateString('es-CO', { weekday: 'long' });
    return diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1);
  }
  return fecha.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
}
