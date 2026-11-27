export interface AbonoDeuda {
  id: number;
  deudaId: number;
  monto: number;
  fecha: string;
  observaciones?: string | null;
  movimientoFinancieroId?: number | null;
  fechaRegistro: string;
}

export interface AbonoDeudaRequest {
  monto: number;
  fecha: string;
  observaciones?: string | null;
  /** Opcional: cuenta líquida de la que salió el dinero de este abono (crea un gasto en Finanzas). */
  cuentaOrigenId?: number | null;
}

export interface Deuda {
  id: number;
  acreedor: string;
  descripcion?: string | null;
  montoTotal: number;
  saldoPendiente: number;
  pagada: boolean;
  fecha: string;
  movimientoFinancieroId?: number | null;
  fechaRegistro: string;
  abonos: AbonoDeuda[];
}

export interface DeudaRequest {
  acreedor: string;
  descripcion?: string | null;
  monto: number;
  fecha: string;
  /** Opcional: cuenta líquida a la que entró este dinero (crea un ingreso en Finanzas). */
  cuentaDestinoId?: number | null;
}
