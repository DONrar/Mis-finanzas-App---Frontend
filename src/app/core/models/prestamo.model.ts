import { Cliente } from './cliente.model';
import { EstadoCuota, EstadoPrestamo, FrecuenciaPago, TipoInteres } from './enums';

export interface Cuota {
  id: number;
  prestamoId?: number;
  clienteNombre?: string;
  numeroCuota: number;
  fechaVencimiento: string;
  montoCapital: number;
  montoInteres: number;
  montoTotal: number;
  montoPagado: number;
  saldo: number;
  fechaPago?: string | null;
  estado: EstadoCuota;
}

export interface Prestamo {
  id: number;
  cliente: Cliente;
  capital: number;
  tasaInteres: number;
  numeroCuotas: number;
  frecuencia: FrecuenciaPago;
  tipoInteres: TipoInteres;
  fechaInicio: string;
  fechaPrimeraCuota: string;
  estado: EstadoPrestamo;
  totalInteres: number;
  totalAPagar: number;
  observaciones?: string;
  cuotasPagadas: number;
  cuotasPendientes: number;
  cuotasEnMora: number;
  totalPagado: number;
  capitalRecuperado: number;
  interesCobrado: number;
  saldoPendiente: number;
  proximaFechaVencimiento?: string | null;
  cuotas?: Cuota[];
}

export interface PrestamoRequest {
  clienteId: number;
  capital: number;
  tasaInteres: number;
  numeroCuotas: number;
  frecuencia: FrecuenciaPago;
  tipoInteres: TipoInteres;
  fechaInicio: string;
  fechaPrimeraCuota?: string;
  observaciones?: string;
  /** Opcional: cuenta líquida de la que sale el dinero (crea un gasto en Finanzas). */
  cuentaOrigenId?: number;
}
