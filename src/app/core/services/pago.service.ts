import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { Pago, PagoRequest } from '../models/pago.model';

@Injectable({ providedIn: 'root' })
export class PagoService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  registrar(prestamoId: number, req: PagoRequest): Observable<Pago> {
    return this.http.post<Pago>(`${this.base}/prestamos/${prestamoId}/pagos`, req);
  }

  listarPorPrestamo(prestamoId: number): Observable<Pago[]> {
    return this.http.get<Pago[]>(`${this.base}/prestamos/${prestamoId}/pagos`);
  }

  obtener(id: number): Observable<Pago> {
    return this.http.get<Pago>(`${this.base}/pagos/${id}`);
  }

  anular(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/pagos/${id}`);
  }

  modificar(id: number, req: PagoRequest): Observable<Pago> {
    return this.http.put<Pago>(`${this.base}/pagos/${id}`, req);
  }
}
