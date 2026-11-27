import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSelect, IonSelectOption, IonTitle, IonToolbar, ModalController,
} from '@ionic/angular/standalone';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { Cuenta, CuentaRequest, TIPOS_CUENTA, TipoCuenta } from 'src/app/core/models/finanzas.model';

/**
 * Crea o edita una cuenta. Al crear una tarjeta de crédito se pide el cupo y la
 * "deuda inicial"; en cuentas líquidas se pide el "saldo inicial". El saldo luego
 * solo cambia con movimientos, por eso al editar no se muestra.
 */
@Component({
  selector: 'app-cuenta-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonSelect, IonSelectOption, IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>{{ cuenta ? 'Editar cuenta' : 'Nueva cuenta' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Nombre *</ion-label>
            <ion-input [(ngModel)]="nombre" placeholder="Bancolombia, Efectivo, Visa..."></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Tipo *</ion-label>
            <ion-select [(ngModel)]="tipo" [disabled]="!!cuenta" interface="action-sheet" placeholder="Elige un tipo">
              <ion-select-option *ngFor="let t of tipos" [value]="t.value">
                {{ t.emoji }} {{ t.label }}
              </ion-select-option>
            </ion-select>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">
              {{ esTarjeta() ? 'Deuda actual' : 'Saldo actual' }}
              {{ cuenta ? '(corregir)' : '' }}
            </ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="saldoInicial" placeholder="0"></ion-input>
          </ion-item>
          <p *ngIf="cuenta" class="ayuda">Ajusta este valor solo para corregir un error. Normalmente el saldo cambia con los movimientos.</p>

          <ion-item *ngIf="esTarjeta()" lines="none" class="clay-field">
            <ion-label position="stacked">Cupo (límite de crédito) *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="cupo" placeholder="0"></ion-input>
          </ion-item>

          <ion-item *ngIf="esTarjeta()" lines="none" class="clay-field">
            <ion-label position="stacked">Día de corte (opcional)</ion-label>
            <ion-input type="number" inputmode="numeric" [(ngModel)]="diaCorte" placeholder="Día del mes (1-31)"></ion-input>
          </ion-item>

          <ion-item *ngIf="esTarjeta()" lines="none" class="clay-field">
            <ion-label position="stacked">Día de pago (opcional)</ion-label>
            <ion-input type="number" inputmode="numeric" [(ngModel)]="diaPago" placeholder="Día del mes (1-31)"></ion-input>
          </ion-item>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
      </div>
    </ion-content>

    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-primary" (click)="guardar()" [disabled]="!puedeGuardar() || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            {{ cuenta ? 'Guardar' : 'Crear' }}
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); }
    .ayuda { color: var(--ion-color-medium); font-size: 0.8rem; padding: 4px 6px 0; font-style: italic; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
  `],
})
export class CuentaFormModal implements OnInit {
  @Input() cuenta?: Cuenta;

  private modal = inject(ModalController);
  private svc = inject(FinanzasService);

  readonly tipos = TIPOS_CUENTA;

  nombre = '';
  tipo: TipoCuenta = 'EFECTIVO';
  saldoInicial: number | null = null;
  cupo: number | null = null;
  diaCorte: number | null = null;
  diaPago: number | null = null;

  guardando = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    if (this.cuenta) {
      this.nombre = this.cuenta.nombre;
      this.tipo = this.cuenta.tipo;
      this.cupo = this.cuenta.cupo ?? null;
      this.saldoInicial = this.cuenta.saldo;
      this.diaCorte = this.cuenta.diaCorte ?? null;
      this.diaPago = this.cuenta.diaPago ?? null;
    }
  }

  esTarjeta(): boolean { return this.tipo === 'TARJETA_CREDITO'; }

  puedeGuardar(): boolean {
    if (!this.nombre?.trim()) return false;
    if (this.esTarjeta() && (!this.cupo || this.cupo <= 0)) return false;
    return true;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const payload: CuentaRequest = {
      nombre: this.nombre.trim(),
      tipo: this.tipo,
      saldoInicial: this.saldoInicial != null ? Number(this.saldoInicial) : 0,
      cupo: this.esTarjeta() && this.cupo != null ? Number(this.cupo) : null,
      diaCorte: this.esTarjeta() && this.diaCorte != null ? Number(this.diaCorte) : null,
      diaPago: this.esTarjeta() && this.diaPago != null ? Number(this.diaPago) : null,
    };

    const obs$ = this.cuenta
      ? this.svc.actualizarCuenta(this.cuenta.id, payload)
      : this.svc.crearCuenta(payload);

    obs$.subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.modal.dismiss(c, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo guardar la cuenta');
      },
    });
  }
}
