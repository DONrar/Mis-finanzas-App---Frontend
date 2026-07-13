import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from 'src/environments/environment';
import { ReporteGeneral } from '../models/reporte.model';

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/reportes`;

  general(dias = 7): Observable<ReporteGeneral> {
    const params = new HttpParams().set('dias', String(dias));
    return this.http.get<ReporteGeneral>(this.base, { params });
  }
}
