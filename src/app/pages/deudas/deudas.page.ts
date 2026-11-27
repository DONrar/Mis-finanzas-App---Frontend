import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AlertController, IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ModalController, ToastController,
} from '@ionic/angular/standalone';
import {
  add, refresh, walletOutline, peopleOutline, cashOutline, trashOutline,
  chevronDown, chevronUp, checkmarkCircle, sparklesOutline,
} from 'ionicons/icons';

import { DeudaService } from 'src/app/core/services/deuda.service';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { Deuda } from 'src/app/core/models/deuda.model';
import { Cuenta } from 'src/app/core/models/finanzas.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { DeudaFormModal } from './deuda-form.modal';
import { AbonoDeudaModal } from './abono-deuda.modal';

@Component({
  selector: 'app-deudas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe, FechaRelativaPipe,
  ],
  templateUrl: './deudas.page.html',
  styleUrl: './deudas.page.scss',
})
export class DeudasPage {
  private svc = inject(DeudaService);
  private finanzasSvc = inject(FinanzasService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);

  readonly iconos = {
    add, refresh, walletOutline, peopleOutline, cashOutline, trashOutline,
    chevronDown, chevronUp, checkmarkCircle, sparklesOutline,
  };

  deudas = signal<Deuda[]>([]);
  cuentas = signal<Cuenta[]>([]);
  cargando = signal(false);
  error = signal<string | null>(null);
  expandidaId = signal<number | null>(null);

  ionViewWillEnter() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    this.cargando.set(true);
    this.error.set(null);
    this.svc.listar().subscribe({
      next: (lista) => {
        this.deudas.set(lista);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudieron cargar las deudas');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
    this.finanzasSvc.listarCuentas().subscribe({
      next: (cuentas) => this.cuentas.set(cuentas),
      error: () => this.cuentas.set([]),
    });
  }

  totalPendiente(): number {
    return this.deudas().reduce((s, d) => s + d.saldoPendiente, 0);
  }

  pendientes(): Deuda[] { return this.deudas().filter((d) => !d.pagada); }
  saldadas(): Deuda[] { return this.deudas().filter((d) => d.pagada); }

  progreso(d: Deuda): number {
    if (!d.montoTotal) return 0;
    return Math.round(((d.montoTotal - d.saldoPendiente) / d.montoTotal) * 100);
  }

  expandir(d: Deuda) {
    this.expandidaId.set(this.expandidaId() === d.id ? null : d.id);
  }

  async nueva() {
    const modal = await this.modal.create({
      component: DeudaFormModal,
      componentProps: { cuentas: this.cuentas() },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Deuda registrada', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async abonar(d: Deuda, ev: Event) {
    ev.stopPropagation();
    const modal = await this.modal.create({
      component: AbonoDeudaModal,
      componentProps: { deuda: d, cuentas: this.cuentas() },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Abono registrado', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async eliminarAbono(d: Deuda, abonoId: number, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar abono?',
      message: 'Se revertirá su efecto sobre tus cuentas y el saldo de la deuda.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarAbono(d.id, abonoId).subscribe({
              next: () => this.cargar(),
              error: async (err) => {
                (await this.toast.create({
                  message: err?.error?.mensaje ?? 'No se pudo eliminar', duration: 2400, position: 'top', color: 'danger',
                })).present();
              },
            });
          },
        },
      ],
    });
    a.present();
  }

  async eliminar(d: Deuda, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar deuda?',
      message: 'Se borrará la deuda y todos sus abonos, revirtiendo lo que hayan movido en Finanzas.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminar(d.id).subscribe({
              next: () => { if (this.expandidaId() === d.id) this.expandidaId.set(null); this.cargar(); },
              error: async (err) => {
                (await this.toast.create({
                  message: err?.error?.mensaje ?? 'No se pudo eliminar', duration: 2400, position: 'top', color: 'danger',
                })).present();
              },
            });
          },
        },
      ],
    });
    a.present();
  }

  trackDeuda = (_: number, d: Deuda) => d.id;
}
