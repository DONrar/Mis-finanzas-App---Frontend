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
  fechaRegistro: string;
}

export interface PagoRequest {
  monto: number;
  fechaPago: string;
  metodoPago: MetodoPago;
  referencia?: string;
  observaciones?: string;
}
