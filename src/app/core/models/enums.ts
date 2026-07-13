export type FrecuenciaPago = 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';

export type TipoInteres = 'FIJO_SOBRE_CAPITAL' | 'SOBRE_SALDO';

export type EstadoPrestamo = 'ACTIVO' | 'PAGADO' | 'EN_MORA' | 'CANCELADO';

export type EstadoCuota = 'PENDIENTE' | 'PARCIAL' | 'PAGADA' | 'EN_MORA';

export type MetodoPago =
  | 'EFECTIVO'
  | 'TRANSFERENCIA'
  | 'NEQUI'
  | 'DAVIPLATA'
  | 'BANCOLOMBIA'
  | 'OTRO';

export const FRECUENCIAS: { value: FrecuenciaPago; label: string; periodo: string }[] = [
  { value: 'SEMANAL', label: 'Semanal', periodo: 'semana' },
  { value: 'QUINCENAL', label: 'Quincenal', periodo: 'quincena' },
  { value: 'MENSUAL', label: 'Mensual', periodo: 'mes' },
];

export const TIPOS_INTERES: { value: TipoInteres; label: string; descripcion: string }[] = [
  {
    value: 'FIJO_SOBRE_CAPITAL',
    label: 'Fijo sobre capital',
    descripcion:
      'Cada cuota = capital/N + capital × tasa. Cuotas iguales y fáciles de calcular.',
  },
  {
    value: 'SOBRE_SALDO',
    label: 'Sobre saldo (francesa)',
    descripcion:
      'Interés sobre saldo restante. El interés baja cuota a cuota y el deudor paga menos al final.',
  },
];

export const METODOS_PAGO: { value: MetodoPago; label: string; emoji: string }[] = [
  { value: 'EFECTIVO', label: 'Efectivo', emoji: '💵' },
  { value: 'TRANSFERENCIA', label: 'Transferencia', emoji: '🏦' },
  { value: 'NEQUI', label: 'Nequi', emoji: '📱' },
  { value: 'DAVIPLATA', label: 'Daviplata', emoji: '📲' },
  { value: 'BANCOLOMBIA', label: 'Bancolombia', emoji: '🟡' },
  { value: 'OTRO', label: 'Otro', emoji: '🔁' },
];
