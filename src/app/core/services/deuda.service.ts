import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { AbonoDeudaRequest, Deuda, DeudaRequest } from '../models/deuda.model';

@Injectable({ providedIn: 'root' })
export class DeudaService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/deudas`;

  registrar(req: DeudaRequest): Observable<Deuda> {
    return this.http.post<Deuda>(this.base, req);
  }

  listar(): Observable<Deuda[]> {
    return this.http.get<Deuda[]>(this.base);
  }

  obtener(id: number): Observable<Deuda> {
    return this.http.get<Deuda>(`${this.base}/${id}`);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  registrarAbono(deudaId: number, req: AbonoDeudaRequest): Observable<Deuda> {
    return this.http.post<Deuda>(`${this.base}/${deudaId}/abonos`, req);
  }

  eliminarAbono(deudaId: number, abonoId: number): Observable<Deuda> {
    return this.http.delete<Deuda>(`${this.base}/${deudaId}/abonos/${abonoId}`);
  }
}
