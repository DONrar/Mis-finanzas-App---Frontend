import { Cuota } from './prestamo.model';

export interface ReporteGeneral {
  totalCapitalPrestado: number;
  capitalRecuperado: number;
  capitalEnLaCalle: number;
  interesCobrado: number;
  interesEsperado: number;
  interesPendienteCobrar: number;
  totalPagado: number;
  saldoTotalPendiente: number;
  prestamosActivos: number;
  prestamosPagados: number;
  prestamosEnMora: number;
  prestamosCancelados: number;
  cuotasPagadas: number;
  cuotasPendientes: number;
  cuotasEnMora: number;
  proximosVencimientos: Cuota[];
  cuotasMorosas: Cuota[];
}
