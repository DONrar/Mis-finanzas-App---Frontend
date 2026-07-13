import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonTextarea, IonTitle, IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';

import { ClienteService } from 'src/app/core/services/cliente.service';
import { Cliente } from 'src/app/core/models/cliente.model';

@Component({
  selector: 'app-cliente-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonTextarea, IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>{{ cliente ? 'Editar cliente' : 'Nuevo cliente' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <form [formGroup]="form" class="form stagger">
        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Nombre completo *</ion-label>
            <ion-input formControlName="nombreCompleto" placeholder="Juan Pérez" autocapitalize="words"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Documento (cédula)</ion-label>
            <ion-input formControlName="documento" placeholder="1.234.567.890"></ion-input>
          </ion-item>
          
          <h4 style="margin: 20px 0 10px 16px; color: var(--ion-color-medium);">Acceso al Portal</h4>
          
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Usuario (para login)</ion-label>
            <ion-input formControlName="usuario" placeholder="juanperez123"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Contraseña / PIN {{ cliente ? '(Dejar en blanco para no cambiar)' : '' }}</ion-label>
            <ion-input formControlName="password" type="password" placeholder="***"></ion-input>
          </ion-item>
          
          <h4 style="margin: 20px 0 10px 16px; color: var(--ion-color-medium);">Contacto</h4>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Teléfono</ion-label>
            <ion-input formControlName="telefono" type="tel" placeholder="+57 300 123 4567"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Email</ion-label>
            <ion-input formControlName="email" type="email" placeholder="ejemplo@correo.com"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Dirección</ion-label>
            <ion-input formControlName="direccion" placeholder="Calle 123 # 45 - 67"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Observaciones</ion-label>
            <ion-textarea formControlName="observaciones" autoGrow="true" rows="3" placeholder="Notas, contexto..."></ion-textarea>
          </ion-item>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
      </form>
    </ion-content>
    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-primary" (click)="guardar()" [disabled]="form.invalid || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            {{ cliente ? 'Guardar' : 'Crear' }}
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
    .error {
      color: #ec7063;
      background: rgba(231, 76, 60, 0.1);
      padding: 10px 14px; border-radius: 12px; margin-top: 12px;
      border: 1px solid rgba(231, 76, 60, 0.15);
    }
    ion-item { --background: transparent; --inner-padding-end: 0; }
  `],
})
export class ClienteFormModal implements OnInit {
  @Input() cliente?: Cliente;

  private fb = inject(FormBuilder);
  private modal = inject(ModalController);
  private svc = inject(ClienteService);

  guardando = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    nombreCompleto: ['', [Validators.required, Validators.maxLength(120)]],
    documento: [''],
    usuario: [''],
    password: [''],
    telefono: [''],
    email: ['', [Validators.email]],
    direccion: [''],
    observaciones: [''],
  });

  ngOnInit(): void {
    if (this.cliente) {
      this.form.patchValue({
        nombreCompleto: this.cliente.nombreCompleto,
        documento: this.cliente.documento ?? '',
        usuario: this.cliente.usuario ?? '',
        password: '',
        telefono: this.cliente.telefono ?? '',
        email: this.cliente.email ?? '',
        direccion: this.cliente.direccion ?? '',
        observaciones: this.cliente.observaciones ?? '',
      });
    }
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (this.form.invalid) return;
    this.guardando.set(true);
    this.error.set(null);
    const payload = this.form.value as any;
    const obs$ = this.cliente
      ? this.svc.actualizar(this.cliente.id, payload)
      : this.svc.crear(payload);

    obs$.subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.modal.dismiss(c, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo guardar el cliente');
      },
    });
  }
}
