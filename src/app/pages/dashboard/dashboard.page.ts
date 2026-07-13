import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  IonButton,
} from '@ionic/angular/standalone';

import { ReporteService } from 'src/app/core/services/reporte.service';
import { ReporteGeneral } from 'src/app/core/models/reporte.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { FechaRelativaPipe } from 'src/app/shared/pipes/fecha-relativa.pipe';
import {
  sparkles, refresh, logOutOutline, trendingUp, rocketOutline,
  walletOutline, cashOutline, receiptOutline, alertCircleOutline,
  pieChartOutline, flame, calendarOutline, sparklesOutline, add
} from 'ionicons/icons';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';
import { EstadoChipComponent } from 'src/app/shared/components/estado-chip/estado-chip.component';

@Component({
  selector: 'app-dashboard',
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
export class DashboardPage implements OnInit {
  private reporteSvc = inject(ReporteService);
  private router = inject(Router);

  reporte = signal<ReporteGeneral | null>(null);
  cargando = signal(false);
  error = signal<string | null>(null);

  readonly iconos = {
    sparkles, refresh, logOutOutline, trendingUp, rocketOutline,
    walletOutline, cashOutline, receiptOutline, alertCircleOutline,
    pieChartOutline, flame, calendarOutline, sparklesOutline, add
  };

  ngOnInit() {}

  ionViewWillEnter() {
    this.cargar();
  }

  cargar(refresher?: CustomEvent) {
    this.cargando.set(true);
    this.error.set(null);
    this.reporteSvc.general(7).subscribe({
      next: (r) => {
        this.reporte.set(r);
        this.cargando.set(false);
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo cargar el reporte');
        (refresher?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
    });
  }

  irA(ruta: string) {
    this.router.navigateByUrl(ruta);
  }

  salir() {
    sessionStorage.removeItem('admin_id');
    sessionStorage.removeItem('admin_username');
    this.router.navigateByUrl('/admin/login');
  }

  /** Porcentaje recuperado del capital (para el gauge). */
  pctRecuperado(): number {
    const r = this.reporte();
    if (!r || r.totalCapitalPrestado === 0) return 0;
    return Math.min(100, (r.capitalRecuperado / r.totalCapitalPrestado) * 100);
  }

  /** Porcentaje cobrado del interes esperado (ganancia). */
  pctGanancia(): number {
    const r = this.reporte();
    if (!r || r.interesEsperado === 0) return 0;
    return Math.min(100, (r.interesCobrado / r.interesEsperado) * 100);
  }
}
