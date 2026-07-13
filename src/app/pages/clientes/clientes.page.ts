import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AlertController, IonButton, IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent,
  IonSearchbar, IonTitle, IonToolbar, IonButtons, IonFab, IonFabButton, ModalController, ToastController,
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { debounceTime, Subject } from 'rxjs';

import { ClienteService } from 'src/app/core/services/cliente.service';
import { Cliente } from 'src/app/core/models/cliente.model';
import { ClienteFormModal } from './cliente-form.modal';
import { add, peopleOutline, documentTextOutline, callOutline, pencilOutline, trashOutline } from 'ionicons/icons';

@Component({
  selector: 'app-clientes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    IonButton, IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent,
    IonSearchbar, IonTitle, IonToolbar, IonButtons, IonFab, IonFabButton,
  ],
  templateUrl: './clientes.page.html',
  styleUrl: './clientes.page.scss',
})
export class ClientesPage implements OnInit {
  private svc = inject(ClienteService);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);
  private router = inject(Router);

  readonly iconos = { add, peopleOutline, documentTextOutline, callOutline, pencilOutline, trashOutline };

  clientes = signal<Cliente[]>([]);
  cargando = signal(false);
  busqueda = '';
  private buscar$ = new Subject<string>();

  ngOnInit() {
    this.buscar$.pipe(debounceTime(280)).subscribe((q) => this.cargar(q));
    this.cargar();
  }

  onBuscar(value: string) {
    this.busqueda = value ?? '';
    this.buscar$.next(this.busqueda);
  }

  cargar(nombre?: string, refresher?: CustomEvent) {
    this.cargando.set(true);
    this.svc.listar(nombre).subscribe({
      next: (lista) => {
        this.clientes.set(lista);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
  }

  iniciales(nombre: string): string {
    return nombre
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');
  }

  /** Devuelve un gradiente determinístico basado en el id, para variar los avatares. */
  gradiente(id: number): string {
    const paletas = [
      'linear-gradient(135deg, #7c3aed, #ec4899)',
      'linear-gradient(135deg, #10b981, #34d399)',
      'linear-gradient(135deg, #fb7185, #fda4af)',
      'linear-gradient(135deg, #38bdf8, #818cf8)',
      'linear-gradient(135deg, #f59e0b, #fb923c)',
      'linear-gradient(135deg, #06b6d4, #22d3ee)',
      'linear-gradient(135deg, #a78bfa, #f472b6)',
    ];
    return paletas[id % paletas.length];
  }

  async nuevo() {
    const modal = await this.modal.create({
      component: ClienteFormModal,
      breakpoints: [0, 1],
      initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar(this.busqueda);
      (await this.toast.create({
        message: 'Cliente creado',
        duration: 1800,
        position: 'top',
        color: 'success',
      })).present();
    }
  }

  async editar(c: Cliente) {
    const modal = await this.modal.create({
      component: ClienteFormModal,
      componentProps: { cliente: c },
      breakpoints: [0, 1],
      initialBreakpoint: 1,
    });
    modal.present();
    const { role } = await modal.onDidDismiss();
    if (role === 'saved') {
      this.cargar(this.busqueda);
    }
  }

  async eliminar(c: Cliente, ev: Event) {
    ev.stopPropagation();
    const a = await this.alert.create({
      header: '¿Eliminar cliente?',
      message: `Se eliminará a "${c.nombreCompleto}". Esta acción no se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive', cssClass: 'danger',
          handler: () => {
            this.svc.eliminar(c.id).subscribe({
              next: () => this.cargar(this.busqueda),
              error: async (err) => {
                (await this.toast.create({
                  message: err?.error?.mensaje ?? 'No se pudo eliminar',
                  duration: 2400,
                  position: 'top',
                  color: 'danger',
                })).present();
              },
            });
          },
        },
      ],
    });
    a.present();
  }

  irAPrestamosDe(c: Cliente) {
    this.router.navigate(['/prestamos'], { queryParams: { clienteId: c.id } });
  }

  trackById = (_: number, c: Cliente) => c.id;
}
