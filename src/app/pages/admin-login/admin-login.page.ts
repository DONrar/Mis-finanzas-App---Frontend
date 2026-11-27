import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton, IonContent, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonTitle, IonToolbar, IonSpinner
} from '@ionic/angular/standalone';

import { AdminAuthService } from 'src/app/core/services/admin-auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonButton, IonContent, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonTitle, IonToolbar, IonSpinner
  ],
  template: `
    <ion-content class="login-bg">
      <div class="login-container fade-in-up">
        
        <div class="brand">
          <div class="brand-orb admin-orb">
            <ion-icon name="shield-checkmark"></ion-icon>
          </div>
          <h1>Acceso Administrador</h1>
          <p class="t-soft">Ingresa tus credenciales maestras</p>
        </div>

        <form [formGroup]="form" class="form clay-card is-soft" (ngSubmit)="ingresar()">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Usuario Admin</ion-label>
            <ion-input formControlName="username" placeholder="admin"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Contraseña</ion-label>
            <ion-input formControlName="password" type="password" placeholder="***"></ion-input>
          </ion-item>

          <p *ngIf="error()" class="error">{{ error() }}</p>

          <ion-button type="submit" class="clay-btn is-primary login-btn" [disabled]="form.invalid || cargando()">
            <ion-spinner *ngIf="cargando()" name="crescent" slot="start"></ion-spinner>
            <span *ngIf="!cargando()">Iniciar Sesión</span>
          </ion-button>
        </form>

        <div class="admin-link">
          <ion-button fill="clear" color="medium" (click)="irPortal()">Portal de Clientes</ion-button>
        </div>

      </div>
    </ion-content>
  `,
  styles: [`
    .login-bg {
      --background: var(--bg-body);
    }
    .login-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100%;
      padding: 20px;
    }
    .brand {
      text-align: center;
      margin-bottom: 40px;
    }
    .admin-orb {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--ion-color-secondary), var(--ion-color-dark));
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      box-shadow: 0 8px 32px rgba(var(--ion-color-secondary-rgb), 0.3);
    }
    .admin-orb ion-icon {
      font-size: 28px;
      color: white;
    }
    .brand h1 {
      font-size: 24px;
      font-weight: 700;
      margin: 0 0 8px;
      color: var(--ion-color-light);
    }
    .form {
      width: 100%;
      max-width: 400px;
      padding: 24px;
    }
    .login-btn {
      width: 100%;
      margin-top: 24px;
      height: 48px;
    }
    .error {
      color: #ec7063;
      background: rgba(231, 76, 60, 0.1);
      padding: 10px 14px; border-radius: 12px; margin-top: 12px;
      border: 1px solid rgba(231, 76, 60, 0.15);
      font-size: 14px;
    }
    .admin-link {
      margin-top: 30px;
    }
  `],
})
export class AdminLoginPage {
  private fb = inject(FormBuilder);
  private svc = inject(AdminAuthService);
  private router = inject(Router);

  cargando = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  ingresar() {
    if (this.form.invalid) return;
    this.cargando.set(true);
    this.error.set(null);

    const credenciales = this.form.value as any;

    this.svc.login(credenciales).subscribe({
      next: (res) => {
        this.cargando.set(false);
        sessionStorage.setItem('admin_id', res.id.toString());
        sessionStorage.setItem('admin_username', res.username);
        this.router.navigateByUrl('/dashboard');
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.status === 0
          ? 'No se pudo conectar con el servidor. Revisa tu internet e inténtalo de nuevo.'
          : err?.error?.mensaje ?? 'Usuario o contraseña incorrectos');
      },
    });
  }

  irPortal() {
    this.router.navigateByUrl('/login');
  }
}
