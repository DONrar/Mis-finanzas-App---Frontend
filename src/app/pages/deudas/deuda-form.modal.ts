import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSelect, IonSelectOption, IonTitle, IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';

import { DeudaService } from 'src/app/core/services/deuda.service';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { DeudaRequest } from 'src/app/core/models/deuda.model';
import { Cuenta, emojiTipoCuenta } from 'src/app/core/models/finanzas.model';

/** Registra dinero que me prestaron o me dieron a guardar: mi mamá, un amigo, etc. */
@Component({
  selector: 'app-deuda-form-modal',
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
        <ion-title>Registrar deuda</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿Quién te prestó? *</ion-label>
            <ion-input [(ngModel)]="acreedor" placeholder="Mamá, Juan..." autocapitalize="words"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿Para qué? (opcional)</ion-label>
            <ion-input [(ngModel)]="descripcion" placeholder="Mercado, para pagarle a María..."></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Monto *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="monto" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Fecha *</ion-label>
            <ion-input type="date" [(ngModel)]="fecha"></ion-input>
          </ion-item>
        </div>

        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿A qué cuenta entró? (opcional)</ion-label>
            <ion-select [(ngModel)]="cuentaDestinoId" interface="action-sheet" placeholder="No registrar en Finanzas">
              <ion-select-option *ngFor="let c of cuentasLiquidas()" [value]="c.id">
                {{ emojiTipoCuenta(c.tipo) }} {{ c.nombre }}
              </ion-select-option>
            </ion-select>
          </ion-item>
          <p class="hint">Si eliges una cuenta, sube tu disponible pero NO tu patrimonio: sigue siendo dinero prestado.</p>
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
            Registrar
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
    .hint { color: var(--ion-color-medium); font-size: 0.8rem; padding: 0 6px; margin: 6px 0 0; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); font-weight: 600; font-size: 14px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
  `],
})
export class DeudaFormModal implements OnInit {
  @Input() cuentas: Cuenta[] = [];

  private modal = inject(ModalController);
  private svc = inject(DeudaService);
  private finanzasSvc = inject(FinanzasService);

  readonly emojiTipoCuenta = emojiTipoCuenta;

  acreedor = '';
  descripcion = '';
  monto: number | null = null;
  fecha = hoyLocal();
  cuentaDestinoId: number | null = null;

  cuentasLiquidas = signal<Cuenta[]>([]);
  guardando = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    if (this.cuentas.length) {
      const liquidas = this.cuentas.filter((c) => c.esLiquida);
      this.cuentasLiquidas.set(liquidas);
    } else {
      this.finanzasSvc.listarCuentas().subscribe({
        next: (cuentas) => this.cuentasLiquidas.set(cuentas.filter((c) => c.esLiquida)),
        error: () => this.cuentasLiquidas.set([]),
      });
    }
  }

  puedeGuardar(): boolean {
    return !!this.acreedor?.trim() && !!this.monto && this.monto > 0 && !!this.fecha;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const req: DeudaRequest = {
      acreedor: this.acreedor.trim(),
      descripcion: this.descripcion?.trim() || null,
      monto: Number(this.monto),
      fecha: this.fecha,
      cuentaDestinoId: this.cuentaDestinoId || undefined,
    };

    this.svc.registrar(req).subscribe({
      next: (d) => {
        this.guardando.set(false);
        this.modal.dismiss(d, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo registrar la deuda');
      },
    });
  }
}
