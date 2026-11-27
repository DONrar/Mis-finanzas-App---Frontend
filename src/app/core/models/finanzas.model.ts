export type TipoCuenta = 'EFECTIVO' | 'BANCO' | 'BILLETERA' | 'TARJETA_CREDITO';

/**
 * PAGO_CUOTA (pagar una cuota de compra a cuotas desde una cuenta) y REINTEGRO (un tercero te
 * devuelve plata de una cuota) los crea la app al marcar la cuota; no son gasto ni ingreso.
 */
export type TipoMovimiento = 'INGRESO' | 'GASTO' | 'TRANSFERENCIA' | 'PAGO_TARJETA' | 'PAGO_CUOTA' | 'REINTEGRO';

export type CategoriaMovimiento =
  // Ingresos
  | 'SALARIO' | 'NEGOCIO' | 'INTERESES' | 'COBRO_PRESTAMO' | 'REGALO' | 'REEMBOLSO'
  | 'PRESTAMO_RECIBIDO' | 'VENTA_NEGOCIO' | 'OTRO_INGRESO'
  // Gastos
  | 'COMIDA' | 'TRANSPORTE' | 'SERVICIOS' | 'VIVIENDA' | 'SALUD' | 'EDUCACION'
  | 'OCIO' | 'COMPRAS' | 'SUSCRIPCIONES' | 'ABONO_DEUDA' | 'INVENTARIO_NEGOCIO'
  | 'PRESTAMO_OTORGADO' | 'OTRO_GASTO';

export interface Cuenta {
  id: number;
  nombre: string;
  tipo: TipoCuenta;
  esLiquida: boolean;
  saldo: number;
  cupo?: number | null;
  creditoDisponible?: number | null;
  /** Solo tarjetas: capital de compras a cuotas PROPIAS pendiente de pago al banco. */
  cuotasPropiasPendientes?: number | null;
  /** Solo tarjetas: capital de compras a cuotas de TERCEROS pendiente de pago al banco. */
  cuotasTercerosPendientes?: number | null;
  diaCorte?: number | null;
  diaPago?: number | null;
  proximoCorte?: string | null;
  proximoPago?: string | null;
  color?: string | null;
  icono?: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface CuentaRequest {
  nombre: string;
  tipo: TipoCuenta;
  saldoInicial?: number;
  cupo?: number | null;
  diaCorte?: number | null;
  diaPago?: number | null;
  color?: string | null;
  icono?: string | null;
}

export interface Movimiento {
  id: number;
  tipo: TipoMovimiento;
  monto: number;
  fecha: string;
  cuentaOrigenId?: number | null;
  cuentaOrigenNombre?: string | null;
  cuentaDestinoId?: number | null;
  cuentaDestinoNombre?: string | null;
  categoria?: CategoriaMovimiento | null;
  descripcion?: string | null;
  fechaRegistro: string;
}

export interface MovimientoRequest {
  tipo: TipoMovimiento;
  monto: number;
  fecha: string;
  cuentaOrigenId?: number | null;
  cuentaDestinoId?: number | null;
  categoria?: CategoriaMovimiento | null;
  descripcion?: string | null;
}

export interface ResumenFinanciero {
  disponible: number;
  prestado: number;
  deudaTarjetas: number;
  cupoTarjetas: number;
  creditoDisponible: number;
  /** Capital de compras a cuotas PROPIAS pendiente de pago al banco: baja el patrimonio. */
  cuotasPropiasPendientes: number;
  /** Capital de compras a cuotas de TERCEROS pendiente de pago al banco: no baja el patrimonio. */
  cuotasTercerosPendientes: number;
  cuotasDelMes: number;
  cuotasDelMesPropias: number;
  cuotasDelMesTerceros: number;
  /** Suma de lo que me prestaron (Deudas) y aún no devuelvo: baja el patrimonio. */
  deudasPendientes: number;
  /** Activos del negocio de reventa: stock a costo + cuentas por cobrar a costo. Sube el patrimonio. */
  activosNegocio: number;
  /** Plata que terceros ya te devolvieron por cuotas que aún no pagas: está en tus cuentas pero no es tuya. */
  dineroTerceros: number;
  /** Cuotas de terceros que pagaste desde una cuenta y aún no te devuelven. */
  porCobrarTerceros: number;
  patrimonioNeto: number;
  ingresosMes: number;
  gastosMes: number;
  cuentas: Cuenta[];
}

// ====== Catalogos de UI (labels + emojis/iconos) ======

export const TIPOS_CUENTA: { value: TipoCuenta; label: string; emoji: string; liquida: boolean }[] = [
  { value: 'EFECTIVO', label: 'Efectivo', emoji: '💵', liquida: true },
  { value: 'BANCO', label: 'Cuenta bancaria', emoji: '🏦', liquida: true },
  { value: 'BILLETERA', label: 'Billetera digital', emoji: '📱', liquida: true },
  { value: 'TARJETA_CREDITO', label: 'Tarjeta de crédito', emoji: '💳', liquida: false },
];

export const TIPOS_MOVIMIENTO: { value: TipoMovimiento; label: string; emoji: string }[] = [
  { value: 'INGRESO', label: 'Ingreso', emoji: '⬇️' },
  { value: 'GASTO', label: 'Gasto', emoji: '⬆️' },
  { value: 'TRANSFERENCIA', label: 'Transferencia', emoji: '🔁' },
  { value: 'PAGO_TARJETA', label: 'Pago de tarjeta', emoji: '💳' },
];

export const CATEGORIAS_INGRESO: { value: CategoriaMovimiento; label: string; emoji: string }[] = [
  { value: 'SALARIO', label: 'Salario', emoji: '💼' },
  { value: 'NEGOCIO', label: 'Negocio', emoji: '🛒' },
  { value: 'INTERESES', label: 'Intereses', emoji: '📈' },
  { value: 'COBRO_PRESTAMO', label: 'Cobro de préstamo', emoji: '🤝' },
  { value: 'REGALO', label: 'Regalo', emoji: '🎁' },
  { value: 'REEMBOLSO', label: 'Reembolso', emoji: '↩️' },
  { value: 'PRESTAMO_RECIBIDO', label: 'Préstamo recibido', emoji: '🙏' },
  { value: 'VENTA_NEGOCIO', label: 'Venta del negocio', emoji: '🏷️' },
  { value: 'OTRO_INGRESO', label: 'Otro', emoji: '➕' },
];

export const CATEGORIAS_GASTO: { value: CategoriaMovimiento; label: string; emoji: string }[] = [
  { value: 'COMIDA', label: 'Comida', emoji: '🍔' },
  { value: 'TRANSPORTE', label: 'Transporte', emoji: '🚗' },
  { value: 'SERVICIOS', label: 'Servicios', emoji: '💡' },
  { value: 'VIVIENDA', label: 'Vivienda', emoji: '🏠' },
  { value: 'SALUD', label: 'Salud', emoji: '⚕️' },
  { value: 'EDUCACION', label: 'Educación', emoji: '📚' },
  { value: 'OCIO', label: 'Ocio', emoji: '🎮' },
  { value: 'COMPRAS', label: 'Compras', emoji: '🛍️' },
  { value: 'SUSCRIPCIONES', label: 'Suscripciones', emoji: '📺' },
  { value: 'REGALO', label: 'Regalo', emoji: '🎁' },
  { value: 'ABONO_DEUDA', label: 'Abono a deuda', emoji: '🙏' },
  { value: 'INVENTARIO_NEGOCIO', label: 'Inventario del negocio', emoji: '📦' },
  { value: 'PRESTAMO_OTORGADO', label: 'Préstamo otorgado', emoji: '🤝' },
  { value: 'OTRO_GASTO', label: 'Otro', emoji: '➖' },
];

/** Etiqueta legible de cualquier categoría (ingreso o gasto). */
export function labelCategoria(cat?: CategoriaMovimiento | null): string {
  if (!cat) return '';
  const todas = [...CATEGORIAS_INGRESO, ...CATEGORIAS_GASTO];
  return todas.find((c) => c.value === cat)?.label ?? cat;
}

export function labelTipoCuenta(tipo: TipoCuenta): string {
  return TIPOS_CUENTA.find((t) => t.value === tipo)?.label ?? tipo;
}

export function emojiTipoCuenta(tipo: TipoCuenta): string {
  return TIPOS_CUENTA.find((t) => t.value === tipo)?.emoji ?? '💰';
}
