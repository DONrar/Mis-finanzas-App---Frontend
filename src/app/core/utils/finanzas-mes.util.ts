import { Movimiento } from '../models/finanzas.model';
import { metaCategoria } from './categoria-meta';

/** Los meses se manejan como texto "YYYY-MM", igual que el inicio de `Movimiento.fecha`. */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

function formato(y: number, m: number): string {
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function mesDe(fecha: string): string {
  return fecha.slice(0, 7);
}

export function mesActual(): string {
  const d = new Date();
  return formato(d.getFullYear(), d.getMonth() + 1);
}

export function desplazarMes(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return formato(d.getFullYear(), d.getMonth() + 1);
}

/** "octubre 2026", o "oct" con `corto`. */
export function etiquetaMes(mes: string, corto = false): string {
  const [y, m] = mes.split('-').map(Number);
  const nombre = MESES[m - 1];
  return corto ? nombre.slice(0, 3) : `${nombre} ${y}`;
}

export interface DiaMovimientos {
  fecha: string;
  dia: number;
  mes: string;
  semana: string;
  gastos: number;
  ingresos: number;
  items: Movimiento[];
}

/** Agrupa por día (más reciente primero) con el total de gastos e ingresos de cada día. */
export function agruparPorDia(movs: Movimiento[]): DiaMovimientos[] {
  const grupos = new Map<string, DiaMovimientos>();
  const ordenados = [...movs].sort((a, b) =>
    a.fecha === b.fecha ? b.id - a.id : b.fecha.localeCompare(a.fecha));
  for (const m of ordenados) {
    let g = grupos.get(m.fecha);
    if (!g) {
      const [y, mm, dd] = m.fecha.split('-').map(Number);
      const semana = new Date(y, mm - 1, dd).toLocaleDateString('es-CO', { weekday: 'long' });
      g = {
        fecha: m.fecha, dia: dd, mes: MESES[mm - 1].slice(0, 3),
        semana: semana.charAt(0).toUpperCase() + semana.slice(1),
        gastos: 0, ingresos: 0, items: [],
      };
      grupos.set(m.fecha, g);
    }
    if (m.tipo === 'GASTO') g.gastos += m.monto;
    if (m.tipo === 'INGRESO') g.ingresos += m.monto;
    g.items.push(m);
  }
  return [...grupos.values()];
}

export interface TotalesMes {
  gastos: number;
  ingresos: number;
  balance: number;
}

/** Transferencias y pagos de tarjeta no cuentan: solo mueven dinero entre tus cuentas. */
export function totalesDelMes(movs: Movimiento[], mes: string): TotalesMes {
  let gastos = 0;
  let ingresos = 0;
  for (const m of movs) {
    if (mesDe(m.fecha) !== mes) continue;
    if (m.tipo === 'GASTO') gastos += m.monto;
    else if (m.tipo === 'INGRESO') ingresos += m.monto;
  }
  return { gastos, ingresos, balance: ingresos - gastos };
}

/** Cuánto cambia un movimiento el dinero de tus cuentas líquidas (las tarjetas no cuentan). */
export function efectoEnDisponible(m: Movimiento, liquidas: Set<number>): number {
  switch (m.tipo) {
    case 'INGRESO':
    case 'REINTEGRO':
      return m.monto;
    case 'GASTO':
      return m.cuentaOrigenId != null && liquidas.has(m.cuentaOrigenId) ? -m.monto : 0;
    case 'PAGO_TARJETA':
    case 'PAGO_CUOTA':
      return -m.monto;
    default:
      return 0;
  }
}

/**
 * El dinero que había en tus cuentas al cierre del mes (o hoy, si es el mes actual): el
 * disponible de hoy menos lo que se movió después de ese mes. Así el saldo se arrastra de
 * un mes a otro. Los ajustes manuales del saldo de una cuenta no son movimientos, así que en
 * meses anteriores a un ajuste el valor es aproximado.
 */
export function saldoAlCierre(movs: Movimiento[], mes: string, disponibleHoy: number, liquidas: Set<number>): number {
  let posterior = 0;
  for (const m of movs) {
    if (mesDe(m.fecha) > mes) posterior += efectoEnDisponible(m, liquidas);
  }
  return disponibleHoy - posterior;
}

export interface FilaCategoria {
  clave: string;
  label: string;
  icon: string;
  color: string;
  total: number;
  pct: number;
}

/** Total por categoría de un mes, de mayor a menor, con su porcentaje. */
export function porCategoria(movs: Movimiento[], mes: string, tipo: 'GASTO' | 'INGRESO'): FilaCategoria[] {
  const sumas = new Map<string, number>();
  let total = 0;
  for (const m of movs) {
    if (m.tipo !== tipo || mesDe(m.fecha) !== mes) continue;
    const clave = m.categoria ?? (tipo === 'INGRESO' ? 'OTRO_INGRESO' : 'OTRO_GASTO');
    sumas.set(clave, (sumas.get(clave) ?? 0) + m.monto);
    total += m.monto;
  }
  return [...sumas.entries()]
    .map(([clave, suma]) => {
      const meta = metaCategoria(clave as any, tipo);
      return { clave, label: meta.label, icon: meta.icon, color: meta.color, total: suma, pct: total ? (suma / total) * 100 : 0 };
    })
    .sort((a, b) => b.total - a.total);
}

/** Meses a mostrar como pestañas: desde el primer movimiento (máx. 12 atrás, mín. 4) hasta hoy. */
export function mesesParaTabs(movs: Movimiento[]): string[] {
  const hoy = mesActual();
  let primero = movs.reduce((min, m) => (mesDe(m.fecha) < min ? mesDe(m.fecha) : min), hoy);
  const limite = desplazarMes(hoy, -11);
  if (primero < limite) primero = limite;
  const minimo = desplazarMes(hoy, -3);
  if (primero > minimo) primero = minimo;
  const meses: string[] = [];
  for (let m = primero; m <= hoy; m = desplazarMes(m, 1)) meses.push(m);
  return meses;
}
