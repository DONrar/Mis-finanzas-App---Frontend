import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
  IonTitle, IonToolbar, ModalController,
} from '@ionic/angular/standalone';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import {
  CATEGORIAS_GASTO, CATEGORIAS_INGRESO, Cuenta, Movimiento, MovimientoRequest,
  TipoMovimiento, emojiTipoCuenta,
} from 'src/app/core/models/finanzas.model';
import { metaCategoria } from 'src/app/core/utils/categoria-meta';

/** Categorías que asignan solos los módulos de préstamos, deudas y negocio. */
const CATEGORIAS_AUTOMATICAS: string[] = [
  'COBRO_PRESTAMO', 'PRESTAMO_RECIBIDO', 'VENTA_NEGOCIO',
  'ABONO_DEUDA', 'INVENTARIO_NEGOCIO', 'PRESTAMO_OTORGADO',
];

/**
 * Registra un movimiento. Los campos visibles dependen del tipo:
 * - INGRESO: cuenta destino (líquida) + categoría
 * - GASTO: cuenta origen (líquida o tarjeta) + categoría
 * - TRANSFERENCIA: origen y destino (líquidas)
 * - PAGO_TARJETA: origen (líquida) → tarjeta destino
 */
@Component({
  selector: 'app-movimiento-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonSegment, IonSegmentButton, IonSelect, IonSelectOption,
    IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>{{ movimiento ? 'Editar movimiento' : 'Nuevo movimiento' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <ion-segment [value]="tipo()" (ionChange)="cambiarTipo($any($event.detail.value))" class="tipo-seg">
          <ion-segment-button value="INGRESO"><ion-label>⬇️ Ingreso</ion-label></ion-segment-button>
          <ion-segment-button value="GASTO"><ion-label>⬆️ Gasto</ion-label></ion-segment-button>
        </ion-segment>
        <ion-segment [value]="tipo()" (ionChange)="cambiarTipo($any($event.detail.value))" class="tipo-seg">
          <ion-segment-button value="TRANSFERENCIA"><ion-label>🔁 Transferir</ion-label></ion-segment-button>
          <ion-segment-button value="PAGO_TARJETA"><ion-label>💳 Pagar tarjeta</ion-label></ion-segment-button>
        </ion-segment>

        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Monto *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="monto" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Fecha *</ion-label>
            <ion-input type="date" [(ngModel)]="fecha"></ion-input>
          </ion-item>

          <!-- Cuenta origen (GASTO / TRANSFERENCIA / PAGO_TARJETA) -->
          <ion-item *ngIf="usaOrigen()" lines="none" class="clay-field">
            <ion-label position="stacked">{{ tipo() === 'GASTO' ? 'Pagué con' : 'Sale de' }} *</ion-label>
            <ion-select [(ngModel)]="cuentaOrigenId" interface="action-sheet" placeholder="Elige una cuenta">
              <ion-select-option *ngFor="let c of cuentasOrigen()" [value]="c.id">
                {{ emoji(c) }} {{ c.nombre }} · {{ c.esLiquida ? (c.saldo | number:'1.0-0':'es-CO') : 'deuda ' + (c.saldo | number:'1.0-0':'es-CO') }}
              </ion-select-option>
            </ion-select>
          </ion-item>

          <!-- Cuenta destino (INGRESO / TRANSFERENCIA / PAGO_TARJETA) -->
          <ion-item *ngIf="usaDestino()" lines="none" class="clay-field">
            <ion-label position="stacked">{{ tipo() === 'INGRESO' ? 'Entra a' : 'Va a' }} *</ion-label>
            <ion-select [(ngModel)]="cuentaDestinoId" interface="action-sheet" placeholder="Elige una cuenta">
              <ion-select-option *ngFor="let c of cuentasDestino()" [value]="c.id">
                {{ emoji(c) }} {{ c.nombre }}
              </ion-select-option>
            </ion-select>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Descripción</ion-label>
            <ion-input [(ngModel)]="descripcion" placeholder="¿En qué fue?"></ion-input>
          </ion-item>
        </div>

        <!-- Categoría (INGRESO / GASTO): toca una para elegirla, vuelve a tocarla para quitarla -->
        <div *ngIf="usaCategoria()" class="clay-card is-soft cat-bloque">
          <div class="cat-titulo">Categoría</div>
          <div class="cat-grid">
            <button type="button" *ngFor="let cat of categorias()" class="cat" [class.sel]="categoria === cat.value"
                    (click)="categoria = categoria === cat.value ? null : cat.value">
              <span class="cat-ico" [style.background]="metaDe(cat.value).color"><ion-icon [icon]="metaDe(cat.value).icon"></ion-icon></span>
              <span class="cat-nom">{{ cat.label }}</span>
            </button>
          </div>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
        <p *ngIf="sinCuentas()" class="hint">Primero crea al menos una cuenta para registrar movimientos.</p>
      </div>
    </ion-content>

    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-primary" (click)="guardar()" [disabled]="!puedeGuardar() || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            {{ movimiento ? 'Guardar' : 'Registrar' }}
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .tipo-seg { --background: rgba(120,120,140,0.08); border-radius: 14px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); }
    .hint { color: var(--ion-color-medium); font-size: 0.85rem; padding: 0 6px; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
    .cat-bloque { padding: 14px 12px; }
    .cat-titulo { font-weight: 700; font-size: 13px; color: var(--plata-text-soft); margin: 0 4px 10px; }
    .cat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .cat { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 2px; border: 2px solid transparent;
      border-radius: 14px; background: transparent; font: inherit; color: var(--plata-text-strong); cursor: pointer; }
    .cat.sel { border-color: var(--plata-teal); background: rgba(0, 173, 181, 0.1); }
    .cat-ico { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; }
    .cat-ico ion-icon { color: #fff; font-size: 22px; }
    .cat-nom { font-size: 11.5px; line-height: 1.15; text-align: center; overflow-wrap: anywhere; }
  `],
})
export class MovimientoFormModal implements OnInit {
  @Input() cuentas: Cuenta[] = [];
  /** Tipo con el que abre el modal (desde las acciones rápidas). */
  @Input() tipoInicial: TipoMovimiento = 'GASTO';
  /** Si viene, el modal edita este movimiento en vez de crear uno nuevo. */
  @Input() movimiento?: Movimiento;

  private modal = inject(ModalController);
  private svc = inject(FinanzasService);

  tipo = signal<TipoMovimiento>('GASTO');
  monto: number | null = null;
  fecha = hoyLocal();
  cuentaOrigenId: number | null = null;
  cuentaDestinoId: number | null = null;
  categoria: string | null = null;
  descripcion = '';

  guardando = signal(false);
  error = signal<string | null>(null);

  private cuentasLiquidas = computed(() => this.cuentas.filter((c) => c.esLiquida));
  private tarjetas = computed(() => this.cuentas.filter((c) => !c.esLiquida));

  ngOnInit(): void {
    if (this.movimiento) {
      const m = this.movimiento;
      this.tipo.set(m.tipo);
      this.monto = m.monto;
      this.fecha = m.fecha;
      this.cuentaOrigenId = m.cuentaOrigenId ?? null;
      this.cuentaDestinoId = m.cuentaDestinoId ?? null;
      this.categoria = m.categoria ?? null;
      this.descripcion = m.descripcion ?? '';
    } else {
      this.tipo.set(this.tipoInicial);
      // Si solo hay una cuenta candidata (ej. viene del detalle de una tarjeta puntual), preseleccionarla.
      if (this.cuentasDestino().length === 1) this.cuentaDestinoId = this.cuentasDestino()[0].id;
      if (this.cuentasOrigen().length === 1) this.cuentaOrigenId = this.cuentasOrigen()[0].id;
    }
  }

  sinCuentas(): boolean { return this.cuentas.length === 0; }

  usaOrigen(): boolean { return this.tipo() !== 'INGRESO'; }
  usaDestino(): boolean { return this.tipo() !== 'GASTO'; }
  usaCategoria(): boolean { return this.tipo() === 'INGRESO' || this.tipo() === 'GASTO'; }

  /** Cuentas ofrecidas como origen según el tipo. */
  cuentasOrigen(): Cuenta[] {
    // GASTO puede salir de cualquier cuenta (líquida o tarjeta); el resto solo de líquidas.
    return this.tipo() === 'GASTO' ? this.cuentas : this.cuentasLiquidas();
  }

  /** Cuentas ofrecidas como destino según el tipo. */
  cuentasDestino(): Cuenta[] {
    if (this.tipo() === 'PAGO_TARJETA') return this.tarjetas();
    return this.cuentasLiquidas(); // INGRESO y TRANSFERENCIA
  }

  /** Categorías para elegir a mano; las que pone la app sola solo se muestran si el movimiento ya la trae. */
  categorias() {
    const todas = this.tipo() === 'INGRESO' ? CATEGORIAS_INGRESO : CATEGORIAS_GASTO;
    return todas.filter((c) => !CATEGORIAS_AUTOMATICAS.includes(c.value) || c.value === this.categoria);
  }

  metaDe(valor: string) {
    return metaCategoria(valor as any, this.tipo() === 'INGRESO' ? 'INGRESO' : 'GASTO');
  }

  emoji(c: Cuenta): string { return emojiTipoCuenta(c.tipo); }

  cambiarTipo(t: TipoMovimiento) {
    if (!t) return;
    this.tipo.set(t);
    // Limpiar selecciones que dejan de aplicar.
    this.cuentaOrigenId = null;
    this.cuentaDestinoId = null;
    this.categoria = null;
    this.error.set(null);
  }

  puedeGuardar(): boolean {
    if (!this.monto || this.monto <= 0 || !this.fecha) return false;
    if (this.usaOrigen() && this.cuentaOrigenId == null) return false;
    if (this.usaDestino() && this.cuentaDestinoId == null) return false;
    if (this.tipo() === 'TRANSFERENCIA' && this.cuentaOrigenId === this.cuentaDestinoId) return false;
    return true;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const payload: MovimientoRequest = {
      tipo: this.tipo(),
      monto: Number(this.monto),
      fecha: this.fecha,
      cuentaOrigenId: this.usaOrigen() ? this.cuentaOrigenId : null,
      cuentaDestinoId: this.usaDestino() ? this.cuentaDestinoId : null,
      categoria: this.usaCategoria() ? (this.categoria as any) : null,
      descripcion: this.descripcion?.trim() || null,
    };

    const obs$ = this.movimiento
      ? this.svc.actualizarMovimiento(this.movimiento.id, payload)
      : this.svc.crearMovimiento(payload);

    obs$.subscribe({
      next: (m) => {
        this.guardando.set(false);
        this.modal.dismiss(m, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo guardar el movimiento');
      },
    });
  }
}
