import { ChangeDetectionStrategy, Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { Subject, switchMap, tap, finalize, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton, IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent,
  IonSegment, IonSegmentButton, IonTitle, IonToolbar, IonButtons, IonFab, IonFabButton, IonLabel,
} from '@ionic/angular/standalone';

import { PrestamoService } from 'src/app/core/services/prestamo.service';
import { ReinicioService } from 'src/app/core/services/reinicio.service';
import { Prestamo } from 'src/app/core/models/prestamo.model';
import { EstadoPrestamo } from 'src/app/core/models/enums';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { add, people, cashOutline, calendarOutline } from 'ionicons/icons';
import { EstadoChipComponent } from 'src/app/shared/components/estado-chip/estado-chip.component';
import { ProgresoPrestamoComponent } from 'src/app/shared/components/progreso-prestamo/progreso-prestamo.component';

@Component({
  selector: 'app-prestamos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    IonButton, IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent,
    IonSegment, IonSegmentButton, IonTitle, IonToolbar, IonButtons, IonFab, IonFabButton, IonLabel,
    CopPipe, FechaRelativaPipe,
    EstadoChipComponent, ProgresoPrestamoComponent,
  ],
  templateUrl: './prestamos.page.html',
  styleUrl: './prestamos.page.scss',
})
export class PrestamosPage implements OnInit {
  private svc = inject(PrestamoService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private reinicio = inject(ReinicioService);

  prestamos = signal<Prestamo[]>([]);
  cargando = signal(false);
  filtroEstado = signal<EstadoPrestamo | 'TODOS'>('TODOS');
  clienteId?: number;

  private destroy$ = new Subject<void>();
  private loadTrigger$ = new Subject<{ estado?: EstadoPrestamo; clienteId?: number; refresher?: CustomEvent }>();

  readonly iconos = { add, people, cash: cashOutline, calendar: calendarOutline };

  ngOnInit() {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const cidParam = params['clienteId'];
      this.clienteId = cidParam ? Number(cidParam) : undefined;
      // Cargar automáticamente cuando cambia el parámetro
      this.cargar();
    });

    // Configurar el flujo de carga reactivo
    this.loadTrigger$.pipe(
      takeUntil(this.destroy$),
      tap(() => this.cargando.set(true)),
      switchMap(({ estado, clienteId, refresher }) => 
        this.svc.listar({ estado, clienteId }).pipe(
          tap({
            next: (l) => this.prestamos.set(l),
            error: () => this.cargando.set(false),
            finalize: () => {
              this.cargando.set(false);
              (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
            }
          })
        )
      )
    ).subscribe();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ionViewWillEnter() {
    // La carga inicial o por cambio de query params ya se maneja en ngOnInit,
    // pero si se entra sin cambiar params (ej. volver de detalle), recargamos:
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    const filtros: { estado?: EstadoPrestamo; clienteId?: number } = {};
    if (this.filtroEstado() !== 'TODOS') filtros.estado = this.filtroEstado() as EstadoPrestamo;
    if (this.clienteId != null) filtros.clienteId = this.clienteId;
    
    this.loadTrigger$.next({ ...filtros, refresher });
  }

  cambiarFiltro(valor: string) {
    this.filtroEstado.set(valor as EstadoPrestamo | 'TODOS');
    this.cargar();
  }

  limpiarFiltroCliente() {
    this.clienteId = undefined;
    this.router.navigate([], { queryParams: {} });
    this.cargar();
  }

  async vaciar() {
    if (await this.reinicio.confirmarYReiniciar('prestamos')) this.cargar();
  }

  abrir(p: Prestamo) {
    this.router.navigate(['/prestamos', p.id]);
  }

  nuevo() {
    this.router.navigate(['/prestamos/nuevo']);
  }

  trackById = (_: number, p: Prestamo) => p.id;

  iniciales(nombre?: string | null): string {
    if (!nombre) return '?';
    return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  }

  /** Si tiene mora, tarjeta toma tinte rose; si pagado, mint; si activo, violeta. */
  tinteCard(p: Prestamo): string {
    switch (p.estado) {
      case 'EN_MORA': return 'is-tinted-rose';
      case 'PAGADO':  return 'is-tinted-mint';
      case 'CANCELADO': return 'is-soft';
      default: return '';
    }
  }
}
