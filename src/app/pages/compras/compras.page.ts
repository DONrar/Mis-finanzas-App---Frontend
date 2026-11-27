import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController, IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ModalController, ToastController,
} from '@ionic/angular/standalone';
import {
  add, refresh, cardOutline, trashOutline, chevronDown, chevronUp,
  checkmarkCircle, timeOutline, calendarOutline, sparklesOutline, walletOutline,
} from 'ionicons/icons';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { CuotaEstadoService } from 'src/app/core/services/cuota-estado.service';
import { Cuenta } from 'src/app/core/models/finanzas.model';
import { CompraTarjeta, CuotaTarjeta } from 'src/app/core/models/compra.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { GrupoFecha, agruparPorFecha, esFechaVencida } from 'src/app/shared/utils/agrupar-por-fecha.util';
import { CompraFormModal } from './compra-form.modal';

@Component({
  selector: 'app-compras',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe, FechaRelativaPipe, AnimatedCounterComponent,
  ],
  templateUrl: './compras.page.html',
  styleUrl: './compras.page.scss',
})
export class ComprasPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(FinanzasService);
  private cuotaEstado = inject(CuotaEstadoService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);

  readonly iconos = {
    add, refresh, cardOutline, trashOutline, chevronDown, chevronUp,
    checkmarkCircle, timeOutline, calendarOutline, sparklesOutline, walletOutline,
  };

  compras = signal<CompraTarjeta[]>([]);
  tarjetas = signal<Cuenta[]>([]);
  cuotaDelMes = signal(0);
  cuotaDelMesPropia = signal(0);
  cuotaDelMesTerceros = signal(0);
  totalPendiente = signal(0);
  cargando = signal(false);
  error = signal<string | null>(null);
  recalculando = signal(false);

  /** Si se llega desde el detalle de una tarjeta puntual, filtra la lista a esa tarjeta. */
  filtroTarjetaId = signal<number | null>(null);
  /** Oculta las compras de terceros para ver solo lo que es deuda propia. */
  soloMias = signal(false);

  // Detalle expandido (compra con sus cuotas)
  expandidoId = signal<number | null>(null);
  detalle = signal<CompraTarjeta | null>(null);

  ionViewWillEnter() {
    const q = this.route.snapshot.queryParamMap.get('tarjetaId');
    this.filtroTarjetaId.set(q ? Number(q) : null);
    this.cargar();
  }

  comprasFiltradas(): CompraTarjeta[] {
    const id = this.filtroTarjetaId();
    let lista = id ? this.compras().filter((c) => c.tarjetaId === id) : this.compras();
    if (this.soloMias()) lista = lista.filter((c) => c.propia);
    return lista;
  }

  toggleSoloMias() {
    this.soloMias.update((v) => !v);
  }

  /** Más reciente primero, y dentro de un mismo día por hora (si se registró). */
  private comprasOrdenadas(): CompraTarjeta[] {
    return [...this.comprasFiltradas()].sort((a, b) => {
      if (a.fechaCompra !== b.fechaCompra) return b.fechaCompra.localeCompare(a.fechaCompra);
      return (b.horaCompra ?? '').localeCompare(a.horaCompra ?? '');
    });
  }

  /**
   * Compras agrupadas por la fecha en que se hicieron (como un extracto: "Hoy", "Ayer",
   * "Lunes"...), no por cuándo vencen — eso es lo que responde "¿cuándo compré esto?".
   */
  gruposCompras(): GrupoFecha<CompraTarjeta>[] {
    return agruparPorFecha(this.comprasOrdenadas(), (c) => c.fechaCompra);
  }

  horaCorta(hora?: string | null): string | null {
    return hora ? hora.slice(0, 5) : null;
  }

  esVencida(fechaVencimiento: string): boolean {
    return esFechaVencida(fechaVencimiento);
  }

  nombreFiltro(): string | null {
    const id = this.filtroTarjetaId();
    return id ? this.tarjetas().find((t) => t.id === id)?.nombre ?? null : null;
  }

  quitarFiltro() {
    this.filtroTarjetaId.set(null);
    this.router.navigate(['/compras']);
  }

  verProximas() {
    this.router.navigateByUrl('/compras/proximas');
  }

  cargar(refresher?: CustomEvent) {
    this.cargando.set(true);
    this.error.set(null);
    this.svc.listarCompras().subscribe({
      next: (lista) => {
        this.compras.set(lista);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudieron cargar las compras');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
    this.svc.resumen().subscribe({
      next: (r) => {
        this.cuotaDelMes.set(r.cuotasDelMes ?? 0);
        this.cuotaDelMesPropia.set(r.cuotasDelMesPropias ?? 0);
        this.cuotaDelMesTerceros.set(r.cuotasDelMesTerceros ?? 0);
        this.totalPendiente.set((r.cuotasPropiasPendientes ?? 0) + (r.cuotasTercerosPendientes ?? 0));
      },
      error: () => {},
    });
    this.svc.listarCuentas().subscribe({
      next: (cuentas) => this.tarjetas.set(cuentas.filter((c) => !c.esLiquida)),
      error: () => this.tarjetas.set([]),
    });
  }

  expandir(c: CompraTarjeta) {
    if (this.expandidoId() === c.id) {
      this.expandidoId.set(null);
      this.detalle.set(null);
      return;
    }
    this.expandidoId.set(c.id);
    this.detalle.set(null);
    this.svc.obtenerCompra(c.id).subscribe({
      next: (full) => this.detalle.set(full),
      error: () => this.detalle.set(null),
    });
  }

  // ===== Estado de cuotas =====
  async toggleBanco(cuota: CuotaTarjeta) {
    const compra = await this.cuotaEstado.cambiarPagada(cuota);
    if (compra) this.aplicarActualizacion(compra);
  }

  async toggleDevuelta(cuota: CuotaTarjeta) {
    const compra = await this.cuotaEstado.cambiarDevuelta(cuota, this.detalle()?.persona);
    if (compra) this.aplicarActualizacion(compra);
  }

  private aplicarActualizacion(compra: CompraTarjeta) {
    this.detalle.set(compra);
    // Refresca los agregados de la lista y las cifras de cabecera.
    this.cargar();
  }

  // ===== Acciones =====
  async nueva() {
    if (this.tarjetas().length === 0) {
      (await this.toast.create({
        message: 'Primero crea una tarjeta de crédito en Finanzas',
        duration: 2200, position: 'top', color: 'warning',
      })).present();
      return;
    }
    const idFiltro = this.filtroTarjetaId();
    const tarjetasParaModal = idFiltro
      ? this.tarjetas().filter((t) => t.id === idFiltro)
      : this.tarjetas();
    const modal = await this.modal.create({
      component: CompraFormModal,
      componentProps: { tarjetas: tarjetasParaModal },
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

  async eliminar(c: CompraTarjeta, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar compra?',
      message: 'Se borrará la compra y todas sus cuotas.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarCompra(c.id).subscribe({
              next: () => { if (this.expandidoId() === c.id) this.expandidoId.set(null); this.cargar(); },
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

  titulo(c: CompraTarjeta): string {
    return c.descripcion || (c.propia ? 'Compra' : `Compra de ${c.persona}`);
  }

  progreso(c: CompraTarjeta): number {
    if (!c.numeroCuotas) return 0;
    return Math.round((c.cuotasPagadas / c.numeroCuotas) * 100);
  }

  async recalcularFechas() {
    this.recalculando.set(true);
    this.svc.recalcularFechas().subscribe({
      next: async (r) => {
        this.recalculando.set(false);
        this.cargar();
        const msg = r.comprasActualizadas > 0
          ? `Se corrigieron ${r.comprasActualizadas} compra${r.comprasActualizadas === 1 ? '' : 's'}`
          : 'Todas las fechas ya estaban al día';
        (await this.toast.create({
          message: msg, duration: 2200, position: 'top', color: 'success',
        })).present();
      },
      error: async (err) => {
        this.recalculando.set(false);
        (await this.toast.create({
          message: err?.error?.mensaje ?? 'No se pudo recalcular',
          duration: 2400, position: 'top', color: 'danger',
        })).present();
      },
    });
  }

  trackCompra = (_: number, c: CompraTarjeta) => c.id;
  trackCuota = (_: number, q: CuotaTarjeta) => q.id;
}
