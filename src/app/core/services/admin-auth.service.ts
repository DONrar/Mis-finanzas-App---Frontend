import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface AdminLoginRequest {
  username: string;
  password?: string;
}

export interface AdminLoginResponse {
  id: number;
  username: string;
  rol: string;
}

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/admin/auth`;

  login(req: AdminLoginRequest): Observable<AdminLoginResponse> {
    return this.http.post<AdminLoginResponse>(`${this.base}/login`, req);
  }
}
