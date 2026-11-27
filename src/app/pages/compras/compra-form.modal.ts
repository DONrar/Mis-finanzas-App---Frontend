import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
  IonToggle, IonTitle, IonToolbar, ModalController,
} from '@ionic/angular/standalone';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { Cuenta } from 'src/app/core/models/finanzas.model';
import { CompraTarjetaRequest } from 'src/app/core/models/compra.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

/**
 * Crea una compra con tarjeta diferida a cuotas. Puede ser propia o de un tercero,
 * sin interés (divide el monto) o con interés (tasa mensual, amortización).
 */
@Component({
  selector: 'app-compra-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, CopPipe,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
    IonToggle, IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>Compra a cuotas</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <ion-segment [value]="propia() ? 'mia' : 'tercero'" (ionChange)="setPropia($any($event.detail.value) === 'mia')">
          <ion-segment-button value="mia"><ion-label>🙋 Mía</ion-label></ion-segment-button>
          <ion-segment-button value="tercero"><ion-label>👵 De un familiar</ion-label></ion-segment-button>
        </ion-segment>

        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Tarjeta *</ion-label>
            <ion-select [(ngModel)]="tarjetaId" (ngModelChange)="recalcular()" interface="action-sheet" placeholder="Elige la tarjeta">
              <ion-select-option *ngFor="let t of tarjetas" [value]="t.id">💳 {{ t.nombre }}</ion-select-option>
            </ion-select>
          </ion-item>

          <ion-item *ngIf="!propia()" lines="none" class="clay-field">
            <ion-label position="stacked">¿Quién compró? *</ion-label>
            <ion-input [(ngModel)]="persona" placeholder="Mamá, Abuela..." autocapitalize="words"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿Qué compró?</ion-label>
            <ion-input [(ngModel)]="descripcion" placeholder="Nevera, celular..."></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Monto total *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="montoTotal" (ngModelChange)="recalcular()" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Número de cuotas *</ion-label>
            <ion-input type="number" inputmode="numeric" [(ngModel)]="numeroCuotas" (ngModelChange)="recalcular()" placeholder="1"></ion-input>
          </ion-item>

          <ng-container *ngIf="!esUnaCuota()">
            <ion-item lines="none" class="clay-field">
              <ion-label>¿Con interés?</ion-label>
              <ion-toggle slot="end" [(ngModel)]="conInteres" (ngModelChange)="recalcular()"></ion-toggle>
            </ion-item>

            <ion-item *ngIf="conInteres" lines="none" class="clay-field">
              <ion-label position="stacked">Tasa mensual (%) *</ion-label>
              <ion-input type="number" inputmode="decimal" [(ngModel)]="tasaInteresMensual" (ngModelChange)="recalcular()" placeholder="2.0"></ion-input>
            </ion-item>
          </ng-container>

          <div class="fila-fecha-hora">
            <ion-item lines="none" class="clay-field">
              <ion-label position="stacked">Fecha de compra *</ion-label>
              <ion-input type="date" [(ngModel)]="fechaCompra" (ngModelChange)="recalcular()"></ion-input>
            </ion-item>
            <ion-item lines="none" class="clay-field">
              <ion-label position="stacked">Hora (opcional)</ion-label>
              <ion-input type="time" [(ngModel)]="horaCompra"></ion-input>
            </ion-item>
          </div>
        </div>

        <!-- Fecha real de pago según el corte/pago de la tarjeta (el backend la calcula igual) -->
        <div class="clay-card is-tinted-sky fecha-pago-card">
          <p *ngIf="esUnaCuota()" class="nota-cuota">🧾 A 1 cuota se paga completo en el próximo corte, sin interés.</p>
          <p *ngIf="fechaPagoTexto() as fp" class="fecha-pago-info">
            📅 {{ esUnaCuota() ? 'Se pagará el' : 'La primera cuota se paga el' }} <strong>{{ fp }}</strong>, según el corte de tu tarjeta.
          </p>
          <p *ngIf="!fechaPagoTexto()" class="t-soft">
            Agrega el día de corte y pago de esta tarjeta en Finanzas para calcular la fecha exacta
            (si no, se calcula como un mes después de la compra).
          </p>
        </div>

        <!-- Vista previa -->
        <div *ngIf="cuotaEstimada() > 0" class="preview clay-card is-tinted-violet">
          <div class="preview-row">
            <span>Cuota mensual aprox.</span>
            <strong class="money">{{ cuotaEstimada() | cop }}</strong>
          </div>
          <div class="preview-row t-soft">
            <span>Total a pagar</span>
            <span class="money">{{ totalEstimado() | cop }}</span>
          </div>
          <div class="preview-row t-soft" *ngIf="conInteres && interesEstimado() > 0">
            <span>Interés total</span>
            <span class="money">{{ interesEstimado() | cop }}</span>
          </div>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
        <p *ngIf="!tarjetas.length" class="hint">Primero crea una tarjeta de crédito en Finanzas.</p>
      </div>
    </ion-content>

    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-primary" (click)="guardar()" [disabled]="!puedeGuardar() || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            Crear
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .fila-fecha-hora { display: flex; gap: 10px; }
    .fila-fecha-hora .clay-field { flex: 1; min-width: 0; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
    .preview { padding: 14px 16px; }
    .preview-row { display: flex; justify-content: space-between; align-items: center; padding: 3px 0; }
    .preview-row strong { font-size: 18px; }
    .fecha-pago-card { padding: 12px 16px; display: flex; flex-direction: column; gap: 4px; }
    .nota-cuota { margin: 0; font-size: 0.85rem; }
    .fecha-pago-info { margin: 0; font-size: 0.9rem; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); }
    .hint { color: var(--ion-color-medium); font-size: 0.85rem; padding: 0 6px; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
  `],
})
export class CompraFormModal implements OnInit {
  @Input() tarjetas: Cuenta[] = [];

  private modal = inject(ModalController);
  private svc = inject(FinanzasService);

  propia = signal(true);
  tarjetaId: number | null = null;
  persona = '';
  descripcion = '';
  montoTotal: number | null = null;
  numeroCuotas: number | null = 1;
  conInteres = false;
  tasaInteresMensual: number | null = null;
  fechaCompra = hoyLocal();
  /** Solo para mostrar y ordenar dentro de un mismo día; no afecta el cálculo de fechas. */
  horaCompra: string | null = new Date().toTimeString().slice(0, 5);

  guardando = signal(false);
  error = signal<string | null>(null);

  private _cuota = signal(0);
  private _total = signal(0);
  private _fechaPagoCalculada = signal<Date | null>(null);

  ngOnInit(): void {
    if (this.tarjetas.length === 1) this.tarjetaId = this.tarjetas[0].id;
    this.recalcular();
  }

  setPropia(v: boolean) { this.propia.set(v); }

  cuotaEstimada(): number { return this._cuota(); }
  totalEstimado(): number { return this._total(); }
  interesEstimado(): number { return Math.max(0, this._total() - (Number(this.montoTotal) || 0)); }

  tarjetaSeleccionada(): Cuenta | undefined {
    return this.tarjetas.find((t) => t.id === this.tarjetaId);
  }

  esUnaCuota(): boolean {
    return Math.floor(Number(this.numeroCuotas) || 0) === 1;
  }

  fechaPagoTexto(): string | null {
    const f = this._fechaPagoCalculada();
    if (!f) return null;
    return f.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /** Recalcula la cuota estimada (sin interés = monto/n; con interés = amortización francesa). */
  recalcular() {
    const monto = Number(this.montoTotal) || 0;
    const n = Math.floor(Number(this.numeroCuotas) || 0);

    // A 1 cuota se paga completo en el próximo corte: no aplica interés, sin importar lo marcado antes.
    if (n === 1) {
      this.conInteres = false;
      this.tasaInteresMensual = null;
    }
    this.actualizarFechaPrimeraCuota();

    if (monto <= 0 || n <= 0) { this._cuota.set(0); this._total.set(0); return; }

    if (!this.conInteres || !this.tasaInteresMensual || Number(this.tasaInteresMensual) <= 0) {
      const cuota = Math.round((monto / n) * 100) / 100;
      this._cuota.set(cuota);
      this._total.set(monto);
      return;
    }
    const i = Number(this.tasaInteresMensual) / 100;
    const factor = Math.pow(1 + i, n);
    const cuota = (monto * (i * factor)) / (factor - 1);
    const cuotaR = Math.round(cuota * 100) / 100;
    this._cuota.set(cuotaR);
    this._total.set(Math.round(cuotaR * n * 100) / 100);
  }

  /**
   * Solo para la vista previa: calcula qué fecha de pago le tocaría a la primera cuota
   * según el corte/pago de la tarjeta. El backend hace este mismo cálculo y es quien
   * decide de verdad — este valor nunca se envía en el request.
   */
  private actualizarFechaPrimeraCuota() {
    const t = this.tarjetaSeleccionada();
    if (!t?.diaCorte || !t?.diaPago || !this.fechaCompra) {
      this._fechaPagoCalculada.set(null);
      return;
    }
    const fecha = new Date(this.fechaCompra + 'T00:00:00');
    this._fechaPagoCalculada.set(this.calcularFechaPago(fecha, t.diaCorte, t.diaPago));
  }

  /**
   * Ciclo de tarjeta: si la compra cae en el día del corte o después, pasa al ciclo
   * siguiente (el corte se procesa ese mismo día). La fecha de pago es el díaPago del mes
   * del corte si díaPago > díaCorte, o del mes siguiente si no (lo usual: corte día 20,
   * pago día 10 del mes siguiente — hasta ~40 días de plazo si la compra fue justo el día
   * del corte).
   */
  private calcularFechaPago(fechaCompra: Date, diaCorte: number, diaPago: number): Date {
    const corteYear = fechaCompra.getFullYear();
    let corteMonth = fechaCompra.getMonth();
    const diaCompra = fechaCompra.getDate();

    const diasEnMesCompra = new Date(corteYear, corteMonth + 1, 0).getDate();
    const corteEfectivo = Math.min(diaCorte, diasEnMesCompra);
    // >= a propósito: el día del corte mismo ya cae en el ciclo siguiente.
    if (diaCompra >= corteEfectivo) {
      corteMonth += 1;
    }

    let pagoMonth = corteMonth;
    if (diaPago <= diaCorte) pagoMonth += 1;

    const base = new Date(corteYear, pagoMonth, 1);
    const diasEnMesPago = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const pagoEfectivo = Math.min(diaPago, diasEnMesPago);
    return new Date(base.getFullYear(), base.getMonth(), pagoEfectivo);
  }

  puedeGuardar(): boolean {
    if (this.tarjetaId == null) return false;
    if (!this.montoTotal || this.montoTotal <= 0) return false;
    if (!this.numeroCuotas || this.numeroCuotas < 1) return false;
    if (!this.propia() && !this.persona?.trim()) return false;
    if (this.conInteres && (!this.tasaInteresMensual || this.tasaInteresMensual <= 0)) return false;
    return true;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    // fechaPrimeraCuota nunca se envía: el backend la calcula con el corte/pago real de la
    // tarjeta (la de acá arriba es solo una vista previa) — así no hay dos lógicas que puedan desincronizarse.
    const payload: CompraTarjetaRequest = {
      tarjetaId: this.tarjetaId!,
      propia: this.propia(),
      persona: this.propia() ? null : this.persona.trim(),
      descripcion: this.descripcion?.trim() || null,
      montoTotal: Number(this.montoTotal),
      numeroCuotas: Math.floor(Number(this.numeroCuotas)),
      tasaInteresMensual: this.conInteres ? Number(this.tasaInteresMensual) : 0,
      fechaCompra: this.fechaCompra,
      horaCompra: this.horaCompra || null,
      fechaPrimeraCuota: null,
    };

    this.svc.crearCompra(payload).subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.modal.dismiss(c, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo crear la compra a cuotas');
      },
    });
  }
}
