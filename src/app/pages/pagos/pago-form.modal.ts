import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';

import { PagoService } from 'src/app/core/services/pago.service';
import { Pago } from 'src/app/core/models/pago.model';
import { Prestamo, Cuota } from 'src/app/core/models/prestamo.model';
import { METODOS_PAGO, MetodoPago } from 'src/app/core/models/enums';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { Cuenta, emojiTipoCuenta } from 'src/app/core/models/finanzas.model';

@Component({
  selector: 'app-pago-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar,
    CopPipe,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>{{ pagoExistente ? 'Modificar pago' : 'Registrar pago' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <form [formGroup]="form" class="form stagger" *ngIf="prestamo">

        <!-- Resumen del préstamo -->
        <div class="clay-card is-tinted-violet resumen fade-in-up">
          <div class="t-muted">Saldo pendiente</div>
          <div class="money gradient-violet saldo">{{ prestamo.saldoPendiente | cop }}</div>
          <div class="t-soft">{{ prestamo.cliente.nombreCompleto }}</div>
          <div class="t-muted">
            {{ prestamo.cuotasPagadas }} de {{ prestamo.numeroCuotas }} cuotas pagadas
          </div>
        </div>

        <!-- Próxima cuota sugerida -->
        <div *ngIf="proximaCuota() as pc" class="clay-card is-soft sugerencia fade-in-up">
          <div class="row">
            <div>
              <div class="t-muted">Próxima cuota #{{ pc.numeroCuota }}</div>
              <div class="venc">vence {{ pc.fechaVencimiento }}</div>
            </div>
            <div class="right">
              <div class="money sugerido">{{ pc.saldo | cop }}</div>
              <ion-button class="clay-btn is-mint" size="small"
                          (click)="usar(pc.saldo)">
                Usar este monto
              </ion-button>
            </div>
          </div>
        </div>

        <!-- Datos del pago -->
        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Monto (COP) *</ion-label>
            <ion-input formControlName="monto" type="number" inputmode="numeric" placeholder="100.000"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Fecha del pago *</ion-label>
            <ion-input formControlName="fechaPago" type="date"></ion-input>
          </ion-item>

          <!-- Método de pago como cuadrícula visual -->
          <ion-label class="metodos-label">Método de pago *</ion-label>
          <div class="metodos">
            <button type="button"
                    class="metodo-card"
                    *ngFor="let m of metodos"
                    [class.selected]="form.value.metodoPago === m.value"
                    (click)="seleccionarMetodo(m.value)">
              <span class="emoji">{{ m.emoji }}</span>
              <span>{{ m.label }}</span>
            </button>
          </div>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Referencia</ion-label>
            <ion-input formControlName="referencia" placeholder="N° transacción, comprobante..."></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Observaciones</ion-label>
            <ion-textarea formControlName="observaciones" autoGrow="true" rows="2"></ion-textarea>
          </ion-item>
        </div>

        <!-- Vincular con Finanzas: solo al registrar, no al editar (ver PagoService.modificar) -->
        <div class="clay-card is-soft" *ngIf="!pagoExistente">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">¿A qué cuenta entró este dinero? (opcional)</ion-label>
            <ion-select formControlName="cuentaDestinoId" interface="action-sheet" placeholder="No registrar en Finanzas">
              <ion-select-option *ngFor="let c of cuentasLiquidas()" [value]="c.id">
                {{ emojiTipoCuenta(c.tipo) }} {{ c.nombre }}
              </ion-select-option>
            </ion-select>
          </ion-item>
          <p class="hint">Si eliges una cuenta, este abono también sumará a tu disponible en Finanzas.</p>
          <p class="hint" *ngIf="!cuentasLiquidas().length">Crea una cuenta en Finanzas para poder vincular tus abonos.</p>
        </div>
        <p class="hint vinculado" *ngIf="pagoExistente?.movimientoFinancieroId">
          🔗 Este pago está vinculado a un movimiento en Finanzas. Para cambiarlo, edítalo directamente ahí.
        </p>

        <p *ngIf="error()" class="error-msg">{{ error() }}</p>
      </form>
    </ion-content>
    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-mint" (click)="guardar()" [disabled]="form.invalid || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            {{ pagoExistente ? 'Guardar cambios' : 'Registrar' }}
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styleUrls: ['./pago-form.modal.scss'],
})
export class PagoFormModal implements OnInit {
  @Input({ required: true }) prestamo!: Prestamo;
  @Input() pagoExistente?: Pago;

  private fb = inject(FormBuilder);
  private modal = inject(ModalController);
  private svc = inject(PagoService);
  private finanzasSvc = inject(FinanzasService);

  readonly metodos = METODOS_PAGO;
  readonly emojiTipoCuenta = emojiTipoCuenta;
  guardando = signal(false);
  error = signal<string | null>(null);
  metodoSeleccionado = signal<MetodoPago>('EFECTIVO');
  cuentasLiquidas = signal<Cuenta[]>([]);

  form = this.fb.group({
    monto: [null as number | null, [Validators.required, Validators.min(1)]],
    fechaPago: [hoyLocal(), Validators.required],
    metodoPago: ['EFECTIVO' as MetodoPago, Validators.required],
    referencia: [''],
    observaciones: [''],
    cuentaDestinoId: [null as number | null],
  });

  proximaCuota = computed<Cuota | null>(() => {
    const cs = this.prestamo?.cuotas ?? [];
    return cs.find((c) => c.estado !== 'PAGADA') ?? null;
  });

  ngOnInit(): void {
    if (this.pagoExistente) {
      this.form.patchValue({
        monto: this.pagoExistente.monto,
        fechaPago: this.pagoExistente.fechaPago,
        metodoPago: this.pagoExistente.metodoPago as MetodoPago,
        referencia: this.pagoExistente.referencia,
        observaciones: this.pagoExistente.observaciones,
      });
      this.metodoSeleccionado.set(this.pagoExistente.metodoPago as MetodoPago);
    } else {
      // Si la cuota próxima existe, sugerir su saldo como monto inicial.
      const pc = this.proximaCuota();
      if (pc) this.form.patchValue({ monto: pc.saldo });

      this.finanzasSvc.listarCuentas().subscribe({
        next: (cuentas) => {
          const liquidas = cuentas.filter((c) => c.esLiquida);
          this.cuentasLiquidas.set(liquidas);
          if (liquidas.length === 1) this.form.patchValue({ cuentaDestinoId: liquidas[0].id });
        },
        error: () => this.cuentasLiquidas.set([]),
      });
    }
  }

  seleccionarMetodo(m: MetodoPago) {
    this.form.patchValue({ metodoPago: m });
    this.metodoSeleccionado.set(m);
  }

  usar(monto: number) {
    this.form.patchValue({ monto });
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (this.form.invalid) return;
    this.guardando.set(true);
    this.error.set(null);
    const v = this.form.value;
    const req = {
      monto: Number(v.monto),
      fechaPago: v.fechaPago!,
      metodoPago: v.metodoPago!,
      referencia: v.referencia || undefined,
      observaciones: v.observaciones || undefined,
      cuentaDestinoId: v.cuentaDestinoId || undefined,
    };

    const obs$ = this.pagoExistente
      ? this.svc.modificar(this.pagoExistente.id, req)
      : this.svc.registrar(this.prestamo.id, req);

    obs$.subscribe({
      next: (p) => {
        this.guardando.set(false);
        this.modal.dismiss(p, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo guardar el pago');
      },
    });
  }
}
