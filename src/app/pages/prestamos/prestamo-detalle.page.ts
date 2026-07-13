import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonTitle, IonToolbar,
  IonLabel, IonFab, IonFabButton, ModalController, ToastController,
} from '@ionic/angular/standalone';

import { PrestamoService } from 'src/app/core/services/prestamo.service';
import { PagoService } from 'src/app/core/services/pago.service';
import { Prestamo } from 'src/app/core/models/prestamo.model';
import { Pago } from 'src/app/core/models/pago.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { EstadoChipComponent } from 'src/app/shared/components/estado-chip/estado-chip.component';
import { ProgresoPrestamoComponent } from 'src/app/shared/components/progreso-prestamo/progreso-prestamo.component';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { PagoFormModal } from '../pagos/pago-form.modal';

@Component({
  selector: 'app-prestamo-detalle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonTitle, IonToolbar,
    IonLabel, IonFab, IonFabButton,
    CopPipe,
    EstadoChipComponent, ProgresoPrestamoComponent, AnimatedCounterComponent,
  ],
  templateUrl: './prestamo-detalle.page.html',
  styleUrl: './prestamo-detalle.page.scss',
})
export class PrestamoDetallePage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(PrestamoService);
  private pagoSvc = inject(PagoService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);

  prestamo = signal<Prestamo | null>(null);
  pagos = signal<Pago[]>([]);
  cargando = signal(false);
  pestana = signal<'cuotas' | 'pagos'>('cuotas');

  ngOnInit() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) return;
    this.cargando.set(true);
    this.svc.obtener(id).subscribe({
      next: (p) => {
        this.prestamo.set(p);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
    this.pagoSvc.listarPorPrestamo(id).subscribe((l) => this.pagos.set(l));
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  }

  pctRecuperado(): number {
    const p = this.prestamo();
    if (!p || p.totalAPagar === 0) return 0;
    return Math.min(100, (p.totalPagado / p.totalAPagar) * 100);
  }

  async registrarPago() {
    const p = this.prestamo();
    if (!p) return;
    const m = await this.modal.create({
      component: PagoFormModal,
      componentProps: { prestamo: p },
      breakpoints: [0, 1],
      initialBreakpoint: 1,
    });
    m.present();
    const { role } = await m.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Pago registrado',
        duration: 1800, position: 'top', color: 'success',
      })).present();
    }
  }

  async editarPago(pago: Pago, ev: Event) {
    ev.stopPropagation();
    const p = this.prestamo();
    if (!p) return;
    const m = await this.modal.create({
      component: PagoFormModal,
      componentProps: { prestamo: p, pagoExistente: pago },
      breakpoints: [0, 1],
      initialBreakpoint: 1,
    });
    m.present();
    const { role } = await m.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Pago actualizado',
        duration: 1800, position: 'top', color: 'success',
      })).present();
    }
  }

  async anularPago(pago: Pago, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Anular pago?',
      message: 'Se eliminará el pago y se recalcularán los saldos de las cuotas.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Anular', role: 'destructive',
          handler: () => {
            this.pagoSvc.anular(pago.id).subscribe({
              next: async () => {
                this.cargar();
                (await this.toast.create({
                  message: 'Pago anulado', duration: 1800, position: 'top', color: 'warning',
                })).present();
              },
            });
          },
        },
      ],
    });
    a.present();
  }

  async cancelarPrestamo() {
    const a = await this.alert.create({
      header: 'Cancelar préstamo',
      message: 'El préstamo quedará marcado como CANCELADO. No se podrán registrar más pagos.',
      inputs: [{ name: 'motivo', type: 'text', placeholder: 'Motivo (opcional)' }],
      buttons: [
        { text: 'Volver', role: 'cancel' },
        {
          text: 'Cancelar préstamo', role: 'destructive',
          handler: (data) => {
            this.svc.cancelar(this.prestamo()!.id, data?.motivo).subscribe({
              next: () => this.cargar(),
            });
          },
        },
      ],
    });
    a.present();
  }

  async eliminar() {
    const a = await this.alert.create({
      header: '¿Eliminar préstamo?',
      message: 'Esta acción no se puede deshacer (solo posible si no hay pagos registrados).',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminar(this.prestamo()!.id).subscribe({
              next: () => this.router.navigate(['/prestamos']),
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

  trackCuota = (_: number, c: { id: number }) => c.id;
  trackPago = (_: number, p: Pago) => p.id;

  metodoEmoji(metodo: string): string {
    const map: Record<string, string> = {
      EFECTIVO: '💵', TRANSFERENCIA: '🏦', NEQUI: '📱',
      DAVIPLATA: '📲', BANCOLOMBIA: '🟡', OTRO: '🔁',
    };
    return map[metodo] ?? '💰';
  }
}
