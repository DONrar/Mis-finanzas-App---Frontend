import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ToastController,
} from '@ionic/angular/standalone';
import { calendarOutline, timeOutline, sparklesOutline } from 'ionicons/icons';

import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { CuotaEstadoService } from 'src/app/core/services/cuota-estado.service';
import { CuotaTarjetaDetallada } from 'src/app/core/models/compra.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { GrupoFecha, agruparPorFecha, esFechaVencida } from 'src/app/shared/utils/agrupar-por-fecha.util';

/**
 * Explica "por qué debo tanto": todas las cuotas vencidas o por vencer en los próximos
 * 30 días (de todas las compras y tarjetas), sin pagar todavía. Complementa el KPI
 * "Por vencer" de compras.page, que solo da el total sin desglose.
 */
@Component({
  selector: 'app-cuotas-del-mes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonBackButton, IonButtons, IonContent, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe, FechaRelativaPipe, AnimatedCounterComponent,
  ],
  templateUrl: './cuotas-del-mes.page.html',
  styleUrl: './cuotas-del-mes.page.scss',
})
export class CuotasDelMesPage implements OnInit {
  private router = inject(Router);
  private svc = inject(FinanzasService);
  private cuotaEstado = inject(CuotaEstadoService);
  private toast = inject(ToastController);

  readonly iconos = { calendarOutline, timeOutline, sparklesOutline };

  cuotas = signal<CuotaTarjetaDetallada[]>([]);
  cargando = signal(false);
  error = signal<string | null>(null);
  /** Oculta las cuotas de terceros para ver solo lo que es deuda propia. */
  soloMias = signal(false);

  ngOnInit() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    this.cargando.set(true);
    this.error.set(null);
    this.svc.cuotasDelMes().subscribe({
      next: (lista) => {
        this.cuotas.set(lista);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo cargar el detalle del mes');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
  }

  toggleSoloMias() {
    this.soloMias.update((v) => !v);
  }

  cuotasFiltradas(): CuotaTarjetaDetallada[] {
    return this.soloMias() ? this.cuotas().filter((c) => c.propia) : this.cuotas();
  }

  /** Cuotas ya ordenadas por fecha (vienen así del backend) agrupadas por día. */
  grupos(): GrupoFecha<CuotaTarjetaDetallada>[] {
    return agruparPorFecha(this.cuotasFiltradas(), (c) => c.fechaVencimiento);
  }

  total(): number {
    return this.cuotasFiltradas().reduce((s, c) => s + c.montoTotal, 0);
  }

  tuya(): number {
    return this.cuotasFiltradas().filter((c) => c.propia).reduce((s, c) => s + c.montoTotal, 0);
  }

  deTerceros(): number {
    return this.cuotasFiltradas().filter((c) => !c.propia).reduce((s, c) => s + c.montoTotal, 0);
  }

  esVencida(item: CuotaTarjetaDetallada): boolean {
    return esFechaVencida(item.fechaVencimiento);
  }

  async toggleBanco(item: CuotaTarjetaDetallada) {
    const compra = await this.cuotaEstado.cambiarPagada(item);
    if (compra) this.cuotas.set(this.cuotas().filter((c) => c.id !== item.id));
  }

  verTarjeta(item: CuotaTarjetaDetallada) {
    this.router.navigate(['/compras'], { queryParams: { tarjetaId: item.tarjetaId } });
  }

  trackById = (_: number, c: CuotaTarjetaDetallada) => c.id;
}
