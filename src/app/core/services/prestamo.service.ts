import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { Prestamo, PrestamoRequest } from '../models/prestamo.model';
import { EstadoPrestamo } from '../models/enums';

@Injectable({ providedIn: 'root' })
export class PrestamoService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/prestamos`;

  listar(filtros?: { estado?: EstadoPrestamo; clienteId?: number }): Observable<Prestamo[]> {
    let params = new HttpParams();
    if (filtros?.estado) params = params.set('estado', filtros.estado);
    if (filtros?.clienteId != null)
      params = params.set('clienteId', String(filtros.clienteId));
    return this.http.get<Prestamo[]>(this.base, { params });
  }

  obtener(id: number): Observable<Prestamo> {
    return this.http.get<Prestamo>(`${this.base}/${id}`);
  }

  crear(req: PrestamoRequest): Observable<Prestamo> {
    return this.http.post<Prestamo>(this.base, req);
  }

  simular(req: PrestamoRequest): Observable<Prestamo> {
    return this.http.post<Prestamo>(`${this.base}/simular`, req);
  }

  cancelar(id: number, motivo?: string): Observable<Prestamo> {
    return this.http.post<Prestamo>(`${this.base}/${id}/cancelar`, { motivo });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
