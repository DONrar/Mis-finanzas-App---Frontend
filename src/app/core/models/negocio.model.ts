export type FormaPago = 'CONTADO' | 'TARJETA_CREDITO';

export interface Producto {
  id: number;
  nombre: string;
  descripcion?: string | null;
  /** Data URL base64 ("data:image/jpeg;base64,..."); null si no tiene foto. */
  foto?: string | null;
  costoUnitario: number;
  precioVenta: number;
  stock: number;
  activo: boolean;
  margenUnitario: number;
  /** null si costoUnitario es 0 (no se puede calcular %). */
  margenPorcentaje?: number | null;
  valorInventario: number;
  valorVentaInventario: number;
  fechaRegistro: string;
}

export interface ProductoRequest {
  nombre: string;
  descripcion?: string | null;
  foto?: string | null;
  costoUnitario: number;
  precioVenta: number;
  activo: boolean;
}

export interface CompraInventario {
  id: number;
  productoId: number;
  productoNombre: string;
  cantidad: number;
  costoUnitario: number;
  costoTotal: number;
  formaPago: FormaPago;
  fecha: string;
  movimientoFinancieroId?: number | null;
  compraTarjetaId?: number | null;
  fechaRegistro: string;
}

export interface CompraInventarioRequest {
  productoId: number;
  cantidad: number;
  costoUnitario: number;
  formaPago: FormaPago;
  fecha: string;
  /** Requerido si formaPago = CONTADO. */
  cuentaOrigenId?: number | null;
  /** Requeridos si formaPago = TARJETA_CREDITO. */
  tarjetaId?: number | null;
  numeroCuotas?: number | null;
  tasaInteresMensual?: number | null;
}

export interface AbonoVenta {
  id: number;
  ventaId: number;
  monto: number;
  costoAplicado: number;
  gananciaAplicada: number;
  fecha: string;
  movimientoFinancieroId?: number | null;
  fechaRegistro: string;
}

export interface AbonoVentaRequest {
  monto: number;
  fecha: string;
  /** Opcional: cuenta líquida a la que entró este abono (crea un ingreso en Finanzas). */
  cuentaDestinoId?: number | null;
}

export interface Venta {
  id: number;
  productoId: number;
  productoNombre: string;
  clienteNombre?: string | null;
  cantidad: number;
  precioUnitario: number;
  costoUnitario: number;
  montoTotal: number;
  costoTotal: number;
  gananciaTotal: number;
  montoPagado: number;
  saldoPendiente: number;
  pagada: boolean;
  gananciaRealizada: number;
  gananciaPronosticada: number;
  fecha: string;
  fechaRegistro: string;
  abonos: AbonoVenta[];
}

export interface VentaRequest {
  productoId: number;
  clienteNombre?: string | null;
  cantidad: number;
  /** Opcional: si no se indica, usa el precio de venta actual del producto. */
  precioUnitario?: number | null;
  /** Opcional: si no se indica, usa el costo actual del producto. */
  costoUnitario?: number | null;
  fecha: string;
}

export interface ResumenNegocio {
  totalProductos: number;
  productosActivos: number;
  valorInventario: number;
  valorVentaInventario: number;
  gananciaPotencialInventario: number;
  cuentasPorCobrar: number;
  ventasPendientesMonto: number;
  gananciaRealizada: number;
  gananciaPronosticada: number;
  ventasActivas: number;
  ventasPagadas: number;
}

export const FORMAS_PAGO: { value: FormaPago; label: string; emoji: string }[] = [
  { value: 'CONTADO', label: 'De contado', emoji: '💵' },
  { value: 'TARJETA_CREDITO', label: 'Con tarjeta a cuotas', emoji: '💳' },
];
