import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import {
  AbonoVentaRequest, CompraInventario, CompraInventarioRequest, Producto, ProductoRequest,
  ResumenNegocio, Venta, VentaRequest,
} from '../models/negocio.model';

@Injectable({ providedIn: 'root' })
export class NegocioService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/negocio`;

  resumen(): Observable<ResumenNegocio> {
    return this.http.get<ResumenNegocio>(`${this.base}/resumen`);
  }

  // ===== Productos =====
  listarProductos(soloActivos = false): Observable<Producto[]> {
    let params = new HttpParams();
    if (soloActivos) params = params.set('activos', 'true');
    return this.http.get<Producto[]>(`${this.base}/productos`, { params });
  }

  obtenerProducto(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.base}/productos/${id}`);
  }

  crearProducto(req: ProductoRequest): Observable<Producto> {
    return this.http.post<Producto>(`${this.base}/productos`, req);
  }

  actualizarProducto(id: number, req: ProductoRequest): Observable<Producto> {
    return this.http.put<Producto>(`${this.base}/productos/${id}`, req);
  }

  eliminarProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/productos/${id}`);
  }

  // ===== Compras de inventario =====
  listarComprasInventario(productoId?: number): Observable<CompraInventario[]> {
    let params = new HttpParams();
    if (productoId != null) params = params.set('productoId', String(productoId));
    return this.http.get<CompraInventario[]>(`${this.base}/compras-inventario`, { params });
  }

  registrarCompraInventario(req: CompraInventarioRequest): Observable<CompraInventario> {
    return this.http.post<CompraInventario>(`${this.base}/compras-inventario`, req);
  }

  eliminarCompraInventario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/compras-inventario/${id}`);
  }

  // ===== Ventas =====
  listarVentas(productoId?: number): Observable<Venta[]> {
    let params = new HttpParams();
    if (productoId != null) params = params.set('productoId', String(productoId));
    return this.http.get<Venta[]>(`${this.base}/ventas`, { params });
  }

  obtenerVenta(id: number): Observable<Venta> {
    return this.http.get<Venta>(`${this.base}/ventas/${id}`);
  }

  registrarVenta(req: VentaRequest): Observable<Venta> {
    return this.http.post<Venta>(`${this.base}/ventas`, req);
  }

  eliminarVenta(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/ventas/${id}`);
  }

  registrarAbonoVenta(ventaId: number, req: AbonoVentaRequest): Observable<Venta> {
    return this.http.post<Venta>(`${this.base}/ventas/${ventaId}/abonos`, req);
  }

  eliminarAbonoVenta(ventaId: number, abonoId: number): Observable<Venta> {
    return this.http.delete<Venta>(`${this.base}/ventas/${ventaId}/abonos/${abonoId}`);
  }
}
