import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSelect, IonSelectOption, IonTitle, IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';

import { NegocioService } from 'src/app/core/services/negocio.service';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { AbonoVentaRequest, Venta } from 'src/app/core/models/negocio.model';
import { Cuenta, emojiTipoCuenta } from 'src/app/core/models/finanzas.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

/** Registra un abono de un cliente sobre una venta. */
@Component({
  selector: 'app-abono-venta-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, CopPipe,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonSelect, IonSelectOption, IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>Registrar abono</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <div class="clay-card is-tinted-mint resumen">
          <div class="t-muted">Saldo pendiente</div>
          <div class="money gradient-mint saldo">{{ venta.saldoPendiente | cop }}</div>
          <div class="t-soft" *ngIf="venta.clienteNombre">{{ venta.clienteNombre }}</div>
        </div>

        <div class="clay-card is-soft">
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
          <p class="hint">Si eliges una cuenta, este abono también sumará a tu disponible en Finanzas.</p>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
      </div>
    </ion-content>

    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-mint" (click)="guardar()" [disabled]="!puedeGuardar() || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            Abonar
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
    .resumen { text-align: center; padding: 18px; }
    .saldo { font-size: 26px; margin: 4px 0; letter-spacing: -0.02em; }
    .hint { color: var(--ion-color-medium); font-size: 0.8rem; padding: 0 6px; margin: 6px 0 0; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); font-weight: 600; font-size: 14px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
  `],
})
export class AbonoVentaModal implements OnInit {
  @Input({ required: true }) venta!: Venta;
  @Input() cuentas: Cuenta[] = [];

  private modal = inject(ModalController);
  private svc = inject(NegocioService);
  private finanzasSvc = inject(FinanzasService);

  readonly emojiTipoCuenta = emojiTipoCuenta;

  monto: number | null = null;
  fecha = hoyLocal();
  cuentaDestinoId: number | null = null;

  cuentasLiquidas = signal<Cuenta[]>([]);
  guardando = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.monto = this.venta.saldoPendiente;
    if (this.cuentas.length) {
      const liquidas = this.cuentas.filter((c) => c.esLiquida);
      this.cuentasLiquidas.set(liquidas);
      if (liquidas.length === 1) this.cuentaDestinoId = liquidas[0].id;
    } else {
      this.finanzasSvc.listarCuentas().subscribe({
        next: (cuentas) => this.cuentasLiquidas.set(cuentas.filter((c) => c.esLiquida)),
        error: () => this.cuentasLiquidas.set([]),
      });
    }
  }

  puedeGuardar(): boolean {
    return !!this.monto && this.monto > 0 && this.monto <= this.venta.saldoPendiente && !!this.fecha;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const req: AbonoVentaRequest = {
      monto: Number(this.monto),
      fecha: this.fecha,
      cuentaDestinoId: this.cuentaDestinoId || undefined,
    };

    this.svc.registrarAbonoVenta(this.venta.id, req).subscribe({
      next: (v) => {
        this.guardando.set(false);
        this.modal.dismiss(v, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo registrar el abono');
      },
    });
  }
}
