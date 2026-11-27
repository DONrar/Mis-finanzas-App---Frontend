import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
  IonToggle, IonTitle, IonToolbar, ModalController,
} from '@ionic/angular/standalone';

import { NegocioService } from 'src/app/core/services/negocio.service';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { CompraInventarioRequest, FormaPago, Producto } from 'src/app/core/models/negocio.model';
import { Cuenta, emojiTipoCuenta } from 'src/app/core/models/finanzas.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

/**
 * Compra inventario para reponer stock. El dinero sale de ti: de contado (gasto en una
 * cuenta líquida) o con tarjeta a cuotas (reusa el motor de Compras a cuotas).
 */
@Component({
  selector: 'app-compra-inventario-modal',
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
        <ion-title>Comprar inventario</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <div class="clay-card is-tinted-violet resumen">
          <div class="t-muted">Producto</div>
          <div class="prod-nombre">{{ producto.nombre }}</div>
        </div>

        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Cantidad *</ion-label>
            <ion-input type="number" inputmode="numeric" [(ngModel)]="cantidad" placeholder="1"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Costo por unidad *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="costoUnitario" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Fecha *</ion-label>
            <ion-input type="date" [(ngModel)]="fecha"></ion-input>
          </ion-item>
        </div>

        <div *ngIf="costoTotal() > 0" class="clay-card is-tinted-coral preview">
          <div class="preview-row">
            <span>Costo total</span>
            <strong class="money gradient-coral">{{ costoTotal() | cop }}</strong>
          </div>
        </div>

        <ion-segment [value]="formaPago" (ionChange)="setFormaPago($any($event.detail.value))">
          <ion-segment-button value="CONTADO"><ion-label>💵 Contado</ion-label></ion-segment-button>
          <ion-segment-button value="TARJETA_CREDITO"><ion-label>💳 A cuotas</ion-label></ion-segment-button>
        </ion-segment>

        <div class="clay-card is-soft" *ngIf="formaPago === 'CONTADO'">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿De qué cuenta sale? *</ion-label>
            <ion-select [(ngModel)]="cuentaOrigenId" interface="action-sheet" placeholder="Elige una cuenta">
              <ion-select-option *ngFor="let c of cuentasLiquidas()" [value]="c.id">
                {{ emojiTipoCuenta(c.tipo) }} {{ c.nombre }}
              </ion-select-option>
            </ion-select>
          </ion-item>
          <p class="hint" *ngIf="!cuentasLiquidas().length">Crea una cuenta en Finanzas primero.</p>
        </div>

        <div class="clay-card is-soft" *ngIf="formaPago === 'TARJETA_CREDITO'">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Tarjeta *</ion-label>
            <ion-select [(ngModel)]="tarjetaId" interface="action-sheet" placeholder="Elige la tarjeta">
              <ion-select-option *ngFor="let t of tarjetas()" [value]="t.id">💳 {{ t.nombre }}</ion-select-option>
            </ion-select>
          </ion-item>
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Número de cuotas *</ion-label>
            <ion-input type="number" inputmode="numeric" [(ngModel)]="numeroCuotas" placeholder="1"></ion-input>
          </ion-item>
          <ion-item lines="none" class="clay-field">
            <ion-label>¿Con interés?</ion-label>
            <ion-toggle slot="end" [(ngModel)]="conInteres"></ion-toggle>
          </ion-item>
          <ion-item *ngIf="conInteres" lines="none" class="clay-field">
            <ion-label position="stacked">Tasa mensual (%) *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="tasaInteresMensual" placeholder="2.0"></ion-input>
          </ion-item>
          <p class="hint" *ngIf="!tarjetas().length">Crea una tarjeta de crédito en Finanzas primero.</p>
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
            Registrar compra
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
    .resumen { text-align: center; padding: 16px; }
    .prod-nombre { font-weight: 800; font-size: 18px; margin-top: 2px; }
    .preview { padding: 14px 16px; }
    .preview-row { display: flex; justify-content: space-between; align-items: center; }
    .preview-row strong { font-size: 18px; }
    .hint { color: var(--ion-color-medium); font-size: 0.8rem; padding: 0 6px; margin: 6px 0 0; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); font-weight: 600; font-size: 14px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
  `],
})
export class CompraInventarioModal implements OnInit {
  @Input({ required: true }) producto!: Producto;

  private modal = inject(ModalController);
  private svc = inject(NegocioService);
  private finanzasSvc = inject(FinanzasService);

  readonly emojiTipoCuenta = emojiTipoCuenta;

  cantidad: number | null = 1;
  costoUnitario: number | null = null;
  fecha = hoyLocal();
  formaPago: FormaPago = 'CONTADO';
  cuentaOrigenId: number | null = null;
  tarjetaId: number | null = null;
  numeroCuotas: number | null = 1;
  conInteres = false;
  tasaInteresMensual: number | null = null;

  cuentasLiquidas = signal<Cuenta[]>([]);
  tarjetas = signal<Cuenta[]>([]);
  guardando = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.costoUnitario = this.producto.costoUnitario;
    this.finanzasSvc.listarCuentas().subscribe({
      next: (cuentas) => {
        const liquidas = cuentas.filter((c) => c.esLiquida);
        this.cuentasLiquidas.set(liquidas);
        if (liquidas.length === 1) this.cuentaOrigenId = liquidas[0].id;
        const tarjetas = cuentas.filter((c) => !c.esLiquida);
        this.tarjetas.set(tarjetas);
        if (tarjetas.length === 1) this.tarjetaId = tarjetas[0].id;
      },
      error: () => {},
    });
  }

  setFormaPago(v: FormaPago) { this.formaPago = v; }

  costoTotal(): number {
    return Math.round((Number(this.cantidad) || 0) * (Number(this.costoUnitario) || 0) * 100) / 100;
  }

  puedeGuardar(): boolean {
    if (!this.cantidad || this.cantidad < 1) return false;
    if (this.costoUnitario == null || this.costoUnitario <= 0) return false;
    if (!this.fecha) return false;
    if (this.formaPago === 'CONTADO') return this.cuentaOrigenId != null;
    if (!this.tarjetaId || !this.numeroCuotas || this.numeroCuotas < 1) return false;
    if (this.conInteres && (!this.tasaInteresMensual || this.tasaInteresMensual <= 0)) return false;
    return true;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const req: CompraInventarioRequest = {
      productoId: this.producto.id,
      cantidad: Math.floor(Number(this.cantidad)),
      costoUnitario: Number(this.costoUnitario),
      formaPago: this.formaPago,
      fecha: this.fecha,
      cuentaOrigenId: this.formaPago === 'CONTADO' ? this.cuentaOrigenId : undefined,
      tarjetaId: this.formaPago === 'TARJETA_CREDITO' ? this.tarjetaId : undefined,
      numeroCuotas: this.formaPago === 'TARJETA_CREDITO' ? Math.floor(Number(this.numeroCuotas)) : undefined,
      tasaInteresMensual: this.formaPago === 'TARJETA_CREDITO' && this.conInteres
        ? Number(this.tasaInteresMensual) : 0,
    };

    this.svc.registrarCompraInventario(req).subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.modal.dismiss(c, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo registrar la compra');
      },
    });
  }
}
