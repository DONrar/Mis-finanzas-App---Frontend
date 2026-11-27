import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonTitle, IonToolbar, ModalController,
} from '@ionic/angular/standalone';

import { NegocioService } from 'src/app/core/services/negocio.service';
import { Producto, VentaRequest } from 'src/app/core/models/negocio.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

/** Registra la venta de un producto. Precio y costo se pueden ajustar para esta venta puntual. */
@Component({
  selector: 'app-venta-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, CopPipe,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>Registrar venta</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <div class="clay-card is-tinted-violet resumen">
          <div class="t-muted">Producto</div>
          <div class="prod-nombre">{{ producto.nombre }}</div>
          <div class="t-muted">Stock disponible: {{ producto.stock }}</div>
        </div>

        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿A quién le vendes? (opcional)</ion-label>
            <ion-input [(ngModel)]="clienteNombre" placeholder="Nombre del cliente" autocapitalize="words"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Cantidad *</ion-label>
            <ion-input type="number" inputmode="numeric" [(ngModel)]="cantidad" placeholder="1"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Precio de venta por unidad *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="precioUnitario" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Costo por unidad</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="costoUnitario" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Fecha *</ion-label>
            <ion-input type="date" [(ngModel)]="fecha"></ion-input>
          </ion-item>
        </div>

        <div *ngIf="montoTotal() > 0" class="clay-card is-tinted-mint preview">
          <div class="preview-row">
            <span>Total a cobrar</span>
            <strong class="money gradient-mint">{{ montoTotal() | cop }}</strong>
          </div>
          <div class="preview-row t-soft">
            <span>Ganancia si te pagan todo</span>
            <span class="money">{{ gananciaTotal() | cop }}</span>
          </div>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
        <p *ngIf="producto.stock === 0" class="hint">Este producto no tiene stock disponible.</p>
      </div>
    </ion-content>

    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-mint" (click)="guardar()" [disabled]="!puedeGuardar() || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            Vender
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
    .preview-row { display: flex; justify-content: space-between; align-items: center; padding: 3px 0; }
    .preview-row strong { font-size: 18px; }
    .hint { color: var(--ion-color-medium); font-size: 0.8rem; padding: 0 6px; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); font-weight: 600; font-size: 14px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
  `],
})
export class VentaModal implements OnInit {
  @Input({ required: true }) producto!: Producto;

  private modal = inject(ModalController);
  private svc = inject(NegocioService);

  clienteNombre = '';
  cantidad: number | null = 1;
  precioUnitario: number | null = null;
  costoUnitario: number | null = null;
  fecha = hoyLocal();

  guardando = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.precioUnitario = this.producto.precioVenta;
    this.costoUnitario = this.producto.costoUnitario;
  }

  montoTotal(): number {
    return Math.round((Number(this.cantidad) || 0) * (Number(this.precioUnitario) || 0) * 100) / 100;
  }

  costoTotal(): number {
    return Math.round((Number(this.cantidad) || 0) * (Number(this.costoUnitario) || 0) * 100) / 100;
  }

  gananciaTotal(): number {
    return Math.round((this.montoTotal() - this.costoTotal()) * 100) / 100;
  }

  puedeGuardar(): boolean {
    if (!this.cantidad || this.cantidad < 1) return false;
    if (this.cantidad > this.producto.stock) return false;
    if (this.precioUnitario == null || this.precioUnitario <= 0) return false;
    if (this.costoUnitario == null || this.costoUnitario < 0) return false;
    if (!this.fecha) return false;
    return true;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const req: VentaRequest = {
      productoId: this.producto.id,
      clienteNombre: this.clienteNombre?.trim() || null,
      cantidad: Math.floor(Number(this.cantidad)),
      precioUnitario: Number(this.precioUnitario),
      costoUnitario: Number(this.costoUnitario),
      fecha: this.fecha,
    };

    this.svc.registrarVenta(req).subscribe({
      next: (v) => {
        this.guardando.set(false);
        this.modal.dismiss(v, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo registrar la venta');
      },
    });
  }
}
