export interface CuotaTarjeta {
  id: number;
  numero: number;
  fechaVencimiento: string;
  montoCapital: number;
  montoInteres: number;
  montoTotal: number;
  pagadaAlBanco: boolean;
  fechaPago?: string | null;
  devuelta: boolean;
  fechaDevolucion?: string | null;
  /** Movimiento en Finanzas creado al pagarla desde una cuenta; null si solo se marcó. */
  movimientoPagoId?: number | null;
  /** Movimiento en Finanzas creado al registrar la devolución en una cuenta; null si solo se marcó. */
  movimientoDevolucionId?: number | null;
}

export interface CompraTarjeta {
  id: number;
  tarjetaId: number;
  tarjetaNombre: string;
  propia: boolean;
  persona?: string | null;
  descripcion?: string | null;
  montoTotal: number;
  numeroCuotas: number;
  tasaInteresMensual: number;
  totalInteres: number;
  totalAPagar: number;
  fechaCompra: string;
  /** "HH:mm:ss" opcional — solo para mostrar y ordenar dentro de un mismo día. */
  horaCompra?: string | null;
  fechaPrimeraCuota: string;
  cuotasPagadas: number;
  cuotasPendientes: number;
  saldoPendiente: number;
  capitalPendiente: number;
  proximaFechaVencimiento?: string | null;
  cerrada: boolean;
  cuotas?: CuotaTarjeta[] | null;
  fechaRegistro: string;
}

export interface CompraTarjetaRequest {
  tarjetaId: number;
  propia: boolean;
  persona?: string | null;
  descripcion?: string | null;
  montoTotal: number;
  numeroCuotas: number;
  tasaInteresMensual?: number | null;
  fechaCompra: string;
  /** "HH:mm" opcional. */
  horaCompra?: string | null;
  fechaPrimeraCuota?: string | null;
}

export interface CuotaEstadoRequest {
  pagadaAlBanco?: boolean;
  devuelta?: boolean;
  /** Solo al marcar: cuenta de la que salió el pago o a la que llegó la devolución. */
  cuentaId?: number | null;
}

export interface RecalculoFechasResponse {
  comprasActualizadas: number;
}

/** Cuota con el contexto de su compra, para vistas que cruzan varias compras (ej. cuotas del mes). */
export interface CuotaTarjetaDetallada {
  id: number;
  compraId: number;
  tituloCompra: string;
  propia: boolean;
  persona?: string | null;
  tarjetaId: number;
  tarjetaNombre: string;
  numero: number;
  totalCuotas: number;
  fechaVencimiento: string;
  montoCapital: number;
  montoInteres: number;
  montoTotal: number;
  pagadaAlBanco: boolean;
  devuelta: boolean;
}
