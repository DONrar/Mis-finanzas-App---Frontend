import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent,
  IonTitle, IonToolbar, IonButton
} from '@ionic/angular/standalone';

import { PortalService, PortalClienteResponse } from 'src/app/core/services/portal.service';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import {
  person, logOutOutline, wallet, checkmarkCircleOutline, leafOutline
} from 'ionicons/icons';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { EstadoChipComponent } from 'src/app/shared/components/estado-chip/estado-chip.component';

@Component({
  selector: 'app-portal-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent,
    IonTitle, IonToolbar, IonButton,
    CopPipe, FechaRelativaPipe,
    AnimatedCounterComponent, EstadoChipComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class PortalDashboardPage implements OnInit {
  private svc = inject(PortalService);
  private router = inject(Router);

  portalData = signal<PortalClienteResponse | null>(null);
  cargando = signal(false);
  error = signal<string | null>(null);

  readonly iconos = { person, logOutOutline, wallet, checkmarkCircleOutline, leafOutline };

  ngOnInit() {}

  ionViewWillEnter() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    const idStr = sessionStorage.getItem('portal_cliente_id');
    if (!idStr) {
      this.salir();
      return;
    }

    const clienteId = Number(idStr);
    this.cargando.set(true);
    this.error.set(null);
    
    this.svc.dashboard(clienteId).subscribe({
      next: (res) => {
        this.portalData.set(res);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'Error al cargar el dashboard');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
        if (err?.status === 401 || err?.status === 404) {
          this.salir();
        }
      },
    });
  }

  salir() {
    sessionStorage.removeItem('portal_cliente_id');
    this.router.navigateByUrl('/login');
  }
}
