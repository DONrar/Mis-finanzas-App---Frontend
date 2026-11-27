import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AlertController, IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ModalController, ToastController,
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import {
  add, refresh, walletOutline, cashOutline, cardOutline, swapHorizontal,
  arrowUp, arrowDown, trashOutline, pieChartOutline, sparklesOutline,
  trendingUp, trendingUpOutline, createOutline, pricetag, calendarOutline, chevronForward,
  peopleOutline,
} from 'ionicons/icons';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { ReinicioService } from 'src/app/core/services/reinicio.service';
import { Cuenta, Movimiento, ResumenFinanciero, emojiTipoCuenta, labelCategoria, labelTipoCuenta } from 'src/app/core/models/finanzas.model';
import { mesActual } from 'src/app/core/utils/finanzas-mes.util';
import { MovimientosVistaComponent } from './movimientos-vista.component';
import { GraficosVistaComponent } from './graficos-vista.component';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { TipoMovimiento } from 'src/app/core/models/finanzas.model';
import { CuentaFormModal } from './cuenta-form.modal';
import { MovimientoFormModal } from './movimiento-form.modal';

@Component({
  selector: 'app-finanzas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe, FechaRelativaPipe, AnimatedCounterComponent,
    MovimientosVistaComponent, GraficosVistaComponent,
  ],
  templateUrl: './finanzas.page.html',
  styleUrl: './finanzas.page.scss',
})
export class FinanzasPage {
  private svc = inject(FinanzasService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);
  private router = inject(Router);
  private reinicio = inject(ReinicioService);

  readonly iconos = {
    add, refresh, walletOutline, cashOutline, cardOutline, swapHorizontal,
    arrowUp, arrowDown, trashOutline, pieChartOutline, sparklesOutline,
    trendingUp, trendingUpOutline, createOutline, pricetag, calendarOutline, chevronForward,
    peopleOutline,
  };

  resumen = signal<ResumenFinanciero | null>(null);
  movimientos = signal<Movimiento[]>([]);
  vista = signal<'movimientos' | 'graficos' | 'cuentas'>('movimientos');
  /** Mes que se está viendo ("YYYY-MM"); lo comparten Movimientos y Gráficos. */
  mes = signal(mesActual());
  cargando = signal(false);
  error = signal<string | null>(null);

  emojiTipoCuenta = emojiTipoCuenta;
  labelTipoCuenta = labelTipoCuenta;
  labelCategoria = labelCategoria;

  ionViewWillEnter() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    this.cargando.set(true);
    this.error.set(null);
    this.svc.resumen().subscribe({
      next: (r) => {
        this.resumen.set(r);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo cargar el resumen');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
    this.svc.listarMovimientos().subscribe({
      next: (lista) => this.movimientos.set(lista),
      error: () => this.movimientos.set([]),
    });
  }

  cuentas(): Cuenta[] { return this.resumen()?.cuentas ?? []; }

  /** Total que hay que pagarle al banco: tu deuda + lo que deben terceros. */
  totalAlBanco(r: ResumenFinanciero): number {
    return r.deudaTarjetas + (r.cuotasPropiasPendientes || 0) + (r.cuotasTercerosPendientes || 0);
  }

  /** Lo que es realmente tuyo (afecta tu patrimonio). */
  tuDeuda(r: ResumenFinanciero): number {
    return r.deudaTarjetas + (r.cuotasPropiasPendientes || 0);
  }

  /** Lo que le prestaste a otros con tu tarjeta (no afecta tu patrimonio). */
  deTerceros(r: ResumenFinanciero): number {
    return r.cuotasTercerosPendientes || 0;
  }

  /** % del cupo total ocupado por tu deuda propia, para la barra de proporción. */
  pctTuya(r: ResumenFinanciero): number {
    if (!r.cupoTarjetas) return 0;
    return Math.min(100, (this.tuDeuda(r) / r.cupoTarjetas) * 100);
  }

  /** % del cupo total ocupado por deuda de terceros (lo que resta después de "tuya"). */
  pctTerceros(r: ResumenFinanciero): number {
    if (!r.cupoTarjetas) return 0;
    const espacioRestante = 100 - this.pctTuya(r);
    return Math.max(0, Math.min(espacioRestante, (this.deTerceros(r) / r.cupoTarjetas) * 100));
  }

  totalAlBancoCuenta(c: Cuenta): number {
    if (c.esLiquida) return c.saldo;
    return c.saldo + (c.cuotasPropiasPendientes || 0) + (c.cuotasTercerosPendientes || 0);
  }

  async vaciar() {
    if (await this.reinicio.confirmarYReiniciar('finanzas')) this.cargar();
  }

  irACuotas() { this.router.navigateByUrl('/compras'); }
  irADeudas() { this.router.navigateByUrl('/deudas'); }

  // ===== Acciones =====
  /** true si hay al menos una tarjeta de crédito registrada. */
  tieneTarjetas(): boolean { return this.cuentas().some((c) => !c.esLiquida); }

  nuevoMovimiento() { this.abrirMovimiento('GASTO'); }
  nuevoIngreso() { this.abrirMovimiento('INGRESO'); }
  nuevoGasto() { this.abrirMovimiento('GASTO'); }
  nuevaTransferencia() { this.abrirMovimiento('TRANSFERENCIA'); }
  pagarTarjeta() { this.abrirMovimiento('PAGO_TARJETA'); }

  private async abrirMovimiento(tipoInicial: TipoMovimiento) {
    if (this.cuentas().length === 0) {
      (await this.toast.create({
        message: 'Primero crea una cuenta',
        duration: 1800, position: 'top', color: 'warning',
      })).present();
      return;
    }
    const modal = await this.modal.create({
      component: MovimientoFormModal,
      componentProps: { cuentas: this.cuentas(), tipoInicial },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Movimiento registrado', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  /** Los pagos y devoluciones de cuotas se manejan desde la cuota; editarlos aquí descuadraría la cuota. */
  private async esDeCuota(m: Movimiento): Promise<boolean> {
    if (m.tipo !== 'PAGO_CUOTA' && m.tipo !== 'REINTEGRO') return false;
    (await this.toast.create({
      message: 'Este movimiento lo creó una cuota. Para cambiarlo, desmárcala en Tarjetas.',
      duration: 2600, position: 'top', color: 'medium',
    })).present();
    return true;
  }

  async editarMovimiento(m: Movimiento) {
    if (await this.esDeCuota(m)) return;
    const modal = await this.modal.create({
      component: MovimientoFormModal,
      componentProps: { cuentas: this.cuentas(), movimiento: m },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Movimiento actualizado', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async nuevaCuenta() {
    const modal = await this.modal.create({
      component: CuentaFormModal,
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') this.cargar();
  }

  /** Tarjetas de crédito abren su ficha completa; cuentas líquidas abren el modal de edición. */
  tocarCuenta(c: Cuenta) {
    if (!c.esLiquida) {
      this.router.navigate(['/tarjetas', c.id]);
    } else {
      this.editarCuenta(c);
    }
  }

  async editarCuenta(c: Cuenta) {
    const modal = await this.modal.create({
      component: CuentaFormModal,
      componentProps: { cuenta: c },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') this.cargar();
  }

  async eliminarMovimiento(m: Movimiento) {
    if (await this.esDeCuota(m)) return;
    const a = await this.alert.create({
      header: '¿Eliminar movimiento?',
      message: 'Se revertirá su efecto sobre los saldos de las cuentas.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarMovimiento(m.id).subscribe({
              next: () => this.cargar(),
              error: async (err) => {
                (await this.toast.create({
                  message: err?.error?.mensaje ?? 'No se pudo eliminar',
                  duration: 2400, position: 'top', color: 'danger',
                })).present();
              },
            });
          },
        },
      ],
    });
    a.present();
  }

  trackCuenta = (_: number, c: Cuenta) => c.id;
}
