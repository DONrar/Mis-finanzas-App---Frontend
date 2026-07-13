import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formatea valores en pesos colombianos: $1.234.567 (sin decimales por defecto).
 * Uso: {{ valor | cop }} o {{ valor | cop:true }} para incluir decimales.
 */
@Pipe({ name: 'cop', standalone: true })
export class CopPipe implements PipeTransform {
  private fmtSinDec = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });
  private fmtConDec = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  transform(value: number | string | null | undefined, conDecimales = false): string {
    if (value == null || value === '') return '—';
    const n = typeof value === 'string' ? Number(value) : value;
    if (!Number.isFinite(n)) return '—';
    return (conDecimales ? this.fmtConDec : this.fmtSinDec).format(n);
  }
}
