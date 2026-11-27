import { MetodoPago } from './enums';

export interface Pago {
  id: number;
  prestamoId: number;
  monto: number;
  montoCapital: number;
  montoInteres: number;
  fechaPago: string;
  metodoPago: MetodoPago;
  referencia?: string;
  observaciones?: string;
  /** Id del movimiento en Finanzas si este pago se vinculó a una cuenta; null si no. */
  movimientoFinancieroId?: number | null;
  fechaRegistro: string;
}

export interface PagoRequest {
  monto: number;
  fechaPago: string;
  metodoPago: MetodoPago;
  referencia?: string;
  observaciones?: string;
  /** Opcional: cuenta líquida a la que entró este dinero (crea un ingreso en Finanzas). */
  cuentaDestinoId?: number | null;
}
