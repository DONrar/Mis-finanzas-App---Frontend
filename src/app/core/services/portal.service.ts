import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface PortalLoginRequest {
  usuario: string;
  password?: string;
}

export interface PortalClienteResponse {
  id: number;
  nombreCompleto: string;
  documento?: string;
  saldoTotalPendiente: number;
  totalAbonado: number;
  prestamos: any[];
}

@Injectable({ providedIn: 'root' })
export class PortalService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/portal`;

  login(req: PortalLoginRequest): Observable<PortalClienteResponse> {
    return this.http.post<PortalClienteResponse>(`${this.base}/login`, req);
  }

  dashboard(clienteId: number): Observable<PortalClienteResponse> {
    return this.http.get<PortalClienteResponse>(`${this.base}/cliente/${clienteId}`);
  }
}
