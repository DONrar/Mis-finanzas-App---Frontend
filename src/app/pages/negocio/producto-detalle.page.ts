import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
  IonRefresher, IonRefresherContent, IonTitle, IonToolbar, ModalController, ToastController,
} from '@ionic/angular/standalone';
import {
  createOutline, cashOutline, addCircleOutline, trashOutline, cubeOutline,
  chevronDown, chevronUp, checkmarkCircle, sparklesOutline, pricetagOutline,
} from 'ionicons/icons';

import { NegocioService } from 'src/app/core/services/negocio.service';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { CompraInventario, Producto, Venta } from 'src/app/core/models/negocio.model';
import { Cuenta } from 'src/app/core/models/finanzas.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import { ProductoFormModal } from './producto-form.modal';
import { CompraInventarioModal } from './compra-inventario.modal';
import { VentaModal } from './venta.modal';
import { AbonoVentaModal } from './abono-venta.modal';

/** Ficha de un producto: su historial de compras de inventario y de ventas con abonos. */
@Component({
  selector: 'app-producto-detalle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
    IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
    CopPipe, FechaRelativaPipe,
  ],
  templateUrl: './producto-detalle.page.html',
  styleUrl: './producto-detalle.page.scss',
})
export class ProductoDetallePage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(NegocioService);
  private finanzasSvc = inject(FinanzasService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);

  readonly iconos = {
    createOutline, cashOutline, addCircleOutline, trashOutline, cubeOutline,
    chevronDown, chevronUp, checkmarkCircle, sparklesOutline, pricetagOutline,
  };

  producto = signal<Producto | null>(null);
  compras = signal<CompraInventario[]>([]);
  ventas = signal<Venta[]>([]);
  cuentas = signal<Cuenta[]>([]);
  cargando = signal(false);
  error = signal<string | null>(null);
  expandidaVentaId = signal<number | null>(null);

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

    this.svc.obtenerProducto(id).subscribe({
      next: (p) => {
        this.producto.set(p);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo cargar el producto');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
    this.svc.listarComprasInventario(id).subscribe({
      next: (lista) => this.compras.set(lista),
      error: () => this.compras.set([]),
    });
    this.svc.listarVentas(id).subscribe({
      next: (lista) => this.ventas.set(lista),
      error: () => this.ventas.set([]),
    });
    this.finanzasSvc.listarCuentas().subscribe({
      next: (cuentas) => this.cuentas.set(cuentas),
      error: () => this.cuentas.set([]),
    });
  }

  expandirVenta(v: Venta) {
    this.expandidaVentaId.set(this.expandidaVentaId() === v.id ? null : v.id);
  }

  progreso(v: Venta): number {
    if (!v.montoTotal) return 0;
    return Math.round((v.montoPagado / v.montoTotal) * 100);
  }

  async editar() {
    const p = this.producto();
    if (!p) return;
    const modal = await this.modal.create({
      component: ProductoFormModal,
      componentProps: { producto: p },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') this.cargar();
  }

  async comprarInventario() {
    const p = this.producto();
    if (!p) return;
    const modal = await this.modal.create({
      component: CompraInventarioModal,
      componentProps: { producto: p },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Compra de inventario registrada', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async vender() {
    const p = this.producto();
    if (!p) return;
    if (p.stock === 0) {
      (await this.toast.create({
        message: 'No hay stock disponible de este producto', duration: 2000, position: 'top', color: 'warning',
      })).present();
      return;
    }
    const modal = await this.modal.create({
      component: VentaModal,
      componentProps: { producto: p },
      breakpoints: [0, 1], initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar();
      (await this.toast.create({
        message: 'Venta registrada', duration: 1600, position: 'top', color: 'success',
      })).present();
    }
  }

  async abonar(v: Venta, ev: Event) {
    ev.stopPropagation();
    const modal = await this.modal.create({
      component: AbonoVentaModal,
      componentProps: { venta: v, cuentas: this.cuentas() },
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

  async eliminarVenta(v: Venta, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar venta?',
      message: 'Se repondrá el stock y se revertirán los abonos vinculados a Finanzas.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarVenta(v.id).subscribe({
              next: () => { if (this.expandidaVentaId() === v.id) this.expandidaVentaId.set(null); this.cargar(); },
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

  async eliminarAbono(v: Venta, abonoId: number, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar abono?',
      message: 'Se revertirá su efecto sobre tus cuentas y el saldo de la venta.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarAbonoVenta(v.id, abonoId).subscribe({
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

  async eliminarCompra(c: CompraInventario, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar compra de inventario?',
      message: 'Se bajará el stock y se revertirá el gasto o la compra a cuotas vinculada.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: () => {
            this.svc.eliminarCompraInventario(c.id).subscribe({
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

  trackVenta = (_: number, v: Venta) => v.id;
  trackCompra = (_: number, c: CompraInventario) => c.id;
}
