import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ModalController, ToastController,
} from '@ionic/angular/standalone';
import {
  createOutline, cashOutline, addCircleOutline, trashOutline, calendarOutline,
  arrowUp, cardOutline, sparklesOutline, chevronForward, receiptOutline,
} from 'ionicons/icons';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import {
  Cuenta, Movimiento, emojiTipoCuenta, labelTipoCuenta, labelCategoria,
} from 'src/app/core/models/finanzas.model';
import { CompraTarjeta } from 'src/app/core/models/compra.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { GrupoFecha, agruparPorFecha } from 'src/app/shared/utils/agrupar-por-fecha.util';
import { CuentaFormModal } from '../finanzas/cuenta-form.modal';
import { MovimientoFormModal } from '../finanzas/movimiento-form.modal';
import { CompraFormModal } from '../compras/compra-form.modal';

/**
 * Ficha de una tarjeta puntual (patrón "toca la tarjeta y ves todo de ella", como Nu):
 * deuda propia vs. de terceros, próximo corte/pago, sus compras a cuotas y sus movimientos.
 */
@Component({
  selector: 'app-tarjeta-detalle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe, FechaRelativaPipe, AnimatedCounterComponent,
  ],
  templateUrl: './tarjeta-detalle.page.html',
  styleUrl: './tarjeta-detalle.page.scss',
})
export class TarjetaDetallePage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(FinanzasService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);

  readonly iconos = {
    createOutline, cashOutline, addCircleOutline, trashOutline, calendarOutline,
    arrowUp, cardOutline, sparklesOutline, chevronForward, receiptOutline,
  };

  cuenta = signal<Cuenta | null>(null);
  private todasLasCuentas = signal<Cuenta[]>([]);
  movimientos = signal<Movimiento[]>([]);
  compras = signal<CompraTarjeta[]>([]);
  cargando = signal(false);
  error = signal<string | null>(null);
  /** Oculta las compras de terceros para ver solo lo que es deuda propia. */
  soloMias = signal(false);

  emojiTipoCuenta = emojiTipoCuenta;
  labelTipoCuenta = labelTipoCuenta;
  labelCategoria = labelCategoria;

  private idActual(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    const id = this.idActual();
    if (!id) return;
    this.cargando.set(true);
    this.error.set(null);

    this.svc.obtenerCuenta(id).subscribe({
      next: (c) => {
        this.cuenta.set(c);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo cargar la tarjeta');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
    this.svc.listarCuentas().subscribe({
      next: (lista) => this.todasLasCuentas.set(lista),
      error: () => this.todasLasCuentas.set([]),
    });
    this.svc.listarMovimientos(id).subscribe({
      next: (lista) => this.movimientos.set(lista.slice(0, 20)),
      error: () => this.movimientos.set([]),
    });
    this.svc.listarCompras().subscribe({
      next: (lista) => this.compras.set(lista.filter((c) => c.tarjetaId === id)),
      error: () => this.compras.set([]),
    });
  }

  // ===== Deuda: tuya vs. de terceros, y proporción del cupo =====
  totalAlBanco(): number {
    const c = this.cuenta();
    if (!c) return 0;
    return c.saldo + (c.cuotasPropiasPendientes || 0) + (c.cuotasTercerosPendientes || 0);
  }

  tuDeuda(): number {
    const c = this.cuenta();
    if (!c) return 0;
    return c.saldo + (c.cuotasPropiasPendientes || 0);
  }

  deTerceros(): number {
    return this.cuenta()?.cuotasTercerosPendientes || 0;
  }

  pctTuya(): number {
    const c = this.cuenta();
    if (!c?.cupo) return 0;
    return Math.min(100, (this.tuDeuda() / c.cupo) * 100);
  }

  pctTerceros(): number {
    const c = this.cuenta();
    if (!c?.cupo) return 0;
    const espacioRestante = 100 - this.pctTuya();
    return Math.max(0, Math.min(espacioRestante, (this.deTerceros() / c.cupo) * 100));
  }

  // ===== Movimientos de esta tarjeta =====
  esSalida(m: Movimiento): boolean { return m.tipo === 'GASTO'; }

  signo(m: Movimiento): string { return m.tipo === 'PAGO_TARJETA' ? '−' : '+'; }

  tituloMov(m: Movimiento): string {
    if (m.tipo === 'GASTO') return m.categoria ? labelCategoria(m.categoria) : 'Gasto';
    if (m.tipo === 'PAGO_TARJETA') return 'Pago a la tarjeta';
    return m.tipo;
  }

  iconoMov(m: Movimiento) {
    return m.tipo === 'PAGO_TARJETA' ? this.iconos.cashOutline : this.iconos.arrowUp;
  }

  // ===== Compras a cuotas de esta tarjeta =====
  tituloCompra(c: CompraTarjeta): string {
    return c.descripcion || (c.propia ? 'Compra' : `Compra de ${c.persona}`);
  }

  progreso(c: CompraTarjeta): number {
    if (!c.numeroCuotas) return 0;
    return Math.round((c.cuotasPagadas / c.numeroCuotas) * 100);
  }

  toggleSoloMias() {
    this.soloMias.update((v) => !v);
  }

  private comprasFiltradas(): CompraTarjeta[] {
    return this.soloMias() ? this.compras().filter((c) => c.propia) : this.compras();
  }

  /** Más reciente primero, y dentro de un mismo día por hora (si se registró). */
  private comprasOrdenadas(): CompraTarjeta[] {
    return [...this.comprasFiltradas()].sort((a, b) => {
      if (a.fechaCompra !== b.fechaCompra) return b.fechaCompra.localeCompare(a.fechaCompra);
      return (b.horaCompra ?? '').localeCompare(a.horaCompra ?? '');
    });
  }

  /**
   * Compras de esta tarjeta agrupadas por la fecha en que se hicieron (como un extracto:
   * "Hoy", "Ayer", "Lunes"...), no por cuándo vencen.
   */
  gruposCompras(): GrupoFecha<CompraTarjeta>[] {
    return agruparPorFecha(this.comprasOrdenadas(), (c) => c.fechaCompra);
  }

  horaCorta(hora?: string | null): string | null {
    return hora ? hora.slice(0, 5) : null;
  }

  irACompras() {
    this.router.navigate(['/compras'], { queryParams: { tarjetaId: this.idActual() } });
  }

  // ===== Acciones =====
  async editar() {
    const c = this.cuenta();
    if (!c) return;
    const modal = await this.modal.create({
      component: CuentaFormModal,
      componentProps: { cuenta: c },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') this.cargar();
  }

  async pagar() {
    const c = this.cuenta();
    if (!c) return;
    const cuentasParaPago = this.todasLasCuentas().filter((x) => x.esLiquida || x.id === c.id);
    if (!cuentasParaPago.some((x) => x.esLiquida)) {
      (await this.toast.create({
        message: 'Primero crea una cuenta líquida desde donde pagar',
        duration: 2200, position: 'top', color: 'warning',
      })).present();
      return;
    }
    const modal = await this.modal.create({
      component: MovimientoFormModal,
      componentProps: { cuentas: cuentasParaPago, tipoInicial: 'PAGO_TARJETA' },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Pago registrado', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async nuevaCompra() {
    const c = this.cuenta();
    if (!c) return;
    const modal = await this.modal.create({
      component: CompraFormModal,
      componentProps: { tarjetas: [c] },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Compra a cuotas creada', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async eliminar() {
    const c = this.cuenta();
    if (!c) return;
    const a = await this.alert.create({
      header: '¿Eliminar esta tarjeta?',
      message: `Se eliminará "${c.nombre}". Esta acción no se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarCuenta(c.id).subscribe({
              next: () => this.router.navigateByUrl('/finanzas'),
              error: async (err) => {
                (await this.toast.create({
                  message: err?.error?.mensaje ?? 'No se pudo eliminar',
                  duration: 2600, position: 'top', color: 'danger',
                })).present();
              },
            });
          },
        },
      ],
    });
    a.present();
  }

  trackMov = (_: number, m: Movimiento) => m.id;
  trackCompra = (_: number, c: CompraTarjeta) => c.id;
}
