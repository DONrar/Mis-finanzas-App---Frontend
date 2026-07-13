import { Pipe, PipeTransform } from '@angular/core';

/**
 * Devuelve "hoy", "mañana", "en 3 días", "hace 2 días" etc.
 */
@Pipe({ name: 'fechaRelativa', standalone: true })
export class FechaRelativaPipe implements PipeTransform {
  private rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

  transform(fecha: string | Date | null | undefined): string {
    if (!fecha) return '—';
    const target = new Date(fecha);
    if (Number.isNaN(target.getTime())) return '—';
    const today = new Date();
    target.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const dias = Math.round((target.getTime() - today.getTime()) / 86_400_000);
    if (dias === 0) return 'hoy';
    if (Math.abs(dias) < 30) return this.rtf.format(dias, 'day');
    const meses = Math.round(dias / 30);
    if (Math.abs(meses) < 12) return this.rtf.format(meses, 'month');
    return this.rtf.format(Math.round(dias / 365), 'year');
  }
}
