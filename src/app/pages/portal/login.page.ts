import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton, IonContent, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonTitle, IonToolbar, IonSpinner
} from '@ionic/angular/standalone';

import { PortalService } from 'src/app/core/services/portal.service';

@Component({
  selector: 'app-portal-login',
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
          <div class="brand-orb">
            <ion-icon name="sparkles"></ion-icon>
          </div>
          <h1>Portal de Clientes</h1>
          <p class="t-soft">Ingresa tus credenciales para ver tus préstamos</p>
        </div>

        <form [formGroup]="form" class="form clay-card is-soft" (ngSubmit)="ingresar()">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Usuario</ion-label>
            <ion-input formControlName="usuario" placeholder="ej: juanperez"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Contraseña o PIN</ion-label>
            <ion-input formControlName="password" type="password" placeholder="***"></ion-input>
          </ion-item>

          <p *ngIf="error()" class="error">{{ error() }}</p>

          <ion-button type="submit" class="clay-btn is-primary login-btn" [disabled]="form.invalid || cargando()">
            <ion-spinner *ngIf="cargando()" name="crescent" slot="start"></ion-spinner>
            <span *ngIf="!cargando()">Ingresar al Portal</span>
          </ion-button>
        </form>

        <div class="admin-link">
          <ion-button fill="clear" color="medium" (click)="irAdmin()">Acceso Administrador</ion-button>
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
    .brand-orb {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--ion-color-primary), var(--ion-color-tertiary));
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      box-shadow: 0 8px 32px rgba(var(--ion-color-primary-rgb), 0.3);
    }
    .brand-orb ion-icon {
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
export class PortalLoginPage {
  private fb = inject(FormBuilder);
  private svc = inject(PortalService);
  private router = inject(Router);

  cargando = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    usuario: ['', [Validators.required]],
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
        // Guardamos el id del cliente en sessionStorage para este ejemplo
        sessionStorage.setItem('portal_cliente_id', res.id.toString());
        this.router.navigateByUrl('/portal/dashboard');
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'Usuario o contraseña incorrectos');
      },
    });
  }

  irAdmin() {
    this.router.navigateByUrl('/dashboard');
  }
}
