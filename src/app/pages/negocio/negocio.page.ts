import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ModalController, ToastController,
} from '@ionic/angular/standalone';
import {
  add, refresh, storefrontOutline, cubeOutline, cashOutline, trendingUpOutline,
  chevronForward, sparklesOutline,
} from 'ionicons/icons';

import { NegocioService } from 'src/app/core/services/negocio.service';
import { Producto, ResumenNegocio } from 'src/app/core/models/negocio.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { ProductoFormModal } from './producto-form.modal';

@Component({
  selector: 'app-negocio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe,
  ],
  templateUrl: './negocio.page.html',
  styleUrl: './negocio.page.scss',
})
export class NegocioPage {
  private svc = inject(NegocioService);
  private modal = inject(ModalController);
  private toast = inject(ToastController);
  private router = inject(Router);

  readonly iconos = {
    add, refresh, storefrontOutline, cubeOutline, cashOutline, trendingUpOutline,
    chevronForward, sparklesOutline,
  };

  resumen = signal<ResumenNegocio | null>(null);
  productos = signal<Producto[]>([]);
  soloActivos = signal(false);
  cargando = signal(false);
  error = signal<string | null>(null);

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
    this.svc.listarProductos().subscribe({
      next: (lista) => this.productos.set(lista),
      error: () => this.productos.set([]),
    });
  }

  productosFiltrados(): Producto[] {
    return this.soloActivos() ? this.productos().filter((p) => p.activo) : this.productos();
  }

  toggleSoloActivos() { this.soloActivos.update((v) => !v); }

  verProducto(p: Producto) {
    this.router.navigate(['/negocio', p.id]);
  }

  async nuevoProducto() {
    const modal = await this.modal.create({
      component: ProductoFormModal,
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Producto creado', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  trackProducto = (_: number, p: Producto) => p.id;
}
