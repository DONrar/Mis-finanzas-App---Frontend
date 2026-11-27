import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import {
  Cuenta,
  CuentaRequest,
  Movimiento,
  MovimientoRequest,
  ResumenFinanciero,
} from '../models/finanzas.model';
import {
  CompraTarjeta,
  CompraTarjetaRequest,
  CuotaEstadoRequest,
  CuotaTarjetaDetallada,
  RecalculoFechasResponse,
} from '../models/compra.model';

@Injectable({ providedIn: 'root' })
export class FinanzasService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/finanzas`;

  // ===== Resumen =====
  resumen(): Observable<ResumenFinanciero> {
    return this.http.get<ResumenFinanciero>(`${this.base}/resumen`);
  }

  // ===== Cuentas =====
  listarCuentas(): Observable<Cuenta[]> {
    return this.http.get<Cuenta[]>(`${this.base}/cuentas`);
  }

  obtenerCuenta(id: number): Observable<Cuenta> {
    return this.http.get<Cuenta>(`${this.base}/cuentas/${id}`);
  }

  crearCuenta(req: CuentaRequest): Observable<Cuenta> {
    return this.http.post<Cuenta>(`${this.base}/cuentas`, req);
  }

  actualizarCuenta(id: number, req: CuentaRequest): Observable<Cuenta> {
    return this.http.put<Cuenta>(`${this.base}/cuentas/${id}`, req);
  }

  eliminarCuenta(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/cuentas/${id}`);
  }

  // ===== Movimientos =====
  listarMovimientos(cuentaId?: number): Observable<Movimiento[]> {
    let params = new HttpParams();
    if (cuentaId != null) params = params.set('cuentaId', String(cuentaId));
    return this.http.get<Movimiento[]>(`${this.base}/movimientos`, { params });
  }

  crearMovimiento(req: MovimientoRequest): Observable<Movimiento> {
    return this.http.post<Movimiento>(`${this.base}/movimientos`, req);
  }

  actualizarMovimiento(id: number, req: MovimientoRequest): Observable<Movimiento> {
    return this.http.put<Movimiento>(`${this.base}/movimientos/${id}`, req);
  }

  eliminarMovimiento(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/movimientos/${id}`);
  }

  // ===== Compras a cuotas =====
  listarCompras(soloPendientes = false): Observable<CompraTarjeta[]> {
    let params = new HttpParams();
    if (soloPendientes) params = params.set('pendientes', 'true');
    return this.http.get<CompraTarjeta[]>(`${this.base}/compras-cuotas`, { params });
  }

  obtenerCompra(id: number): Observable<CompraTarjeta> {
    return this.http.get<CompraTarjeta>(`${this.base}/compras-cuotas/${id}`);
  }

  crearCompra(req: CompraTarjetaRequest): Observable<CompraTarjeta> {
    return this.http.post<CompraTarjeta>(`${this.base}/compras-cuotas`, req);
  }

  /** Marca/desmarca una cuota; devuelve la compra completa con sus cuotas. */
  actualizarEstadoCuota(cuotaId: number, req: CuotaEstadoRequest): Observable<CompraTarjeta> {
    return this.http.put<CompraTarjeta>(`${this.base}/compras-cuotas/cuotas/${cuotaId}/estado`, req);
  }

  /** Cuotas (de cualquier compra) que vencen este mes y aún no se han pagado al banco. */
  cuotasDelMes(): Observable<CuotaTarjetaDetallada[]> {
    return this.http.get<CuotaTarjetaDetallada[]>(`${this.base}/compras-cuotas/cuotas-del-mes`);
  }

  eliminarCompra(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/compras-cuotas/${id}`);
  }

  /** Recalcula fechaVencimiento de todas las compras con el corte/pago actual de su tarjeta. */
  recalcularFechas(): Observable<RecalculoFechasResponse> {
    return this.http.post<RecalculoFechasResponse>(`${this.base}/compras-cuotas/recalcular-fechas`, {});
  }
}
