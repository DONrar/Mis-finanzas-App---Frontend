import { hoyLocal } from 'src/app/core/utils/fecha.util';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { debounceTime, of, switchMap } from 'rxjs';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
  IonInput, IonItem, IonLabel, IonSelect, IonSelectOption, IonTextarea, IonTitle,
  IonToolbar, ToastController,
} from '@ionic/angular/standalone';

import { ClienteService } from 'src/app/core/services/cliente.service';
import { PrestamoService } from 'src/app/core/services/prestamo.service';
import { FinanzasService } from 'src/app/core/services/finanzas.service';
import { Cuenta } from 'src/app/core/models/finanzas.model';
import { Cliente } from 'src/app/core/models/cliente.model';
import { Prestamo, PrestamoRequest } from 'src/app/core/models/prestamo.model';
import { FRECUENCIAS, TIPOS_INTERES } from 'src/app/core/models/enums';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';
import { AnimatedCounterComponent } from 'src/app/shared/components/animated-counter/animated-counter.component';

@Component({
  selector: 'app-prestamo-nuevo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule, RouterModule,
    IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
    IonInput, IonItem, IonLabel, IonSelect, IonSelectOption, IonTextarea, IonTitle,
    IonToolbar,
    CopPipe, AnimatedCounterComponent,
  ],
  templateUrl: './prestamo-nuevo.page.html',
  styleUrl: './prestamo-nuevo.page.scss',
})
export class PrestamoNuevoPage implements OnInit {
  private fb = inject(FormBuilder);
  private clienteSvc = inject(ClienteService);
  private prestamoSvc = inject(PrestamoService);
  private finanzasSvc = inject(FinanzasService);
  private router = inject(Router);
  private toast = inject(ToastController);

  readonly frecuencias = FRECUENCIAS;
  readonly tipos = TIPOS_INTERES;

  clientes = signal<Cliente[]>([]);
  cuentasLiquidas = signal<Cuenta[]>([]);
  simulacion = signal<Prestamo | null>(null);
  simulando = signal(false);
  guardando = signal(false);
  error = signal<string | null>(null);

  hoy = hoyLocal();

  form = this.fb.group({
    clienteId: [null as number | null, Validators.required],
    capital: [null as number | null, [Validators.required, Validators.min(1)]],
    tasaInteres: [2.0, [Validators.required, Validators.min(0), Validators.max(100)]],
    numeroCuotas: [24, [Validators.required, Validators.min(1), Validators.max(600)]],
    frecuencia: ['SEMANAL' as const, Validators.required],
    tipoInteres: ['FIJO_SOBRE_CAPITAL' as const, Validators.required],
    fechaInicio: [this.hoy, Validators.required],
    fechaPrimeraCuota: [''],
    observaciones: [''],
    cuentaOrigenId: [null as number | null],
  });

  /** Texto explicativo del tipo de interés seleccionado. */
  tipoInfo = computed(() => {
    const t = this.tipos.find((x) => x.value === this.form.value.tipoInteres);
    return t?.descripcion ?? '';
  });

  ngOnInit() {
    this.clienteSvc.listar().subscribe((l) => this.clientes.set(l));
    this.finanzasSvc.listarCuentas().subscribe({
      next: (cuentas) => this.cuentasLiquidas.set(cuentas.filter((c) => c.esLiquida)),
      error: () => this.cuentasLiquidas.set([]),
    });

    // Simulación en vivo cuando los campos relevantes son válidos
    this.form.valueChanges
      .pipe(
        debounceTime(450),
        switchMap(() => {
          const v = this.form.value;
          if (
            !v.capital || v.capital <= 0 ||
            v.tasaInteres == null || v.numeroCuotas == null || v.numeroCuotas <= 0 ||
            !v.frecuencia || !v.tipoInteres || !v.fechaInicio
          ) {
            this.simulacion.set(null);
            return of(null);
          }
          this.simulando.set(true);
          const req: PrestamoRequest = {
            clienteId: v.clienteId ?? 0,
            capital: Number(v.capital),
            tasaInteres: Number(v.tasaInteres),
            numeroCuotas: Number(v.numeroCuotas),
            frecuencia: v.frecuencia as any,
            tipoInteres: v.tipoInteres as any,
            fechaInicio: v.fechaInicio,
            fechaPrimeraCuota: v.fechaPrimeraCuota || undefined,
            observaciones: v.observaciones || undefined,
          };
          return this.prestamoSvc.simular(req);
        })
      )
      .subscribe({
        next: (r) => {
          this.simulando.set(false);
          this.simulacion.set(r);
        },
        error: () => {
          this.simulando.set(false);
          this.simulacion.set(null);
        },
      });
  }

  /** Cuota representativa (la primera) para la simulación. */
  cuotaSugerida(): number | null {
    const sim = this.simulacion();
    if (!sim?.cuotas?.length) return null;
    return sim.cuotas[0].montoTotal;
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    const v = this.form.value;
    const req: PrestamoRequest = {
      clienteId: v.clienteId!,
      capital: Number(v.capital),
      tasaInteres: Number(v.tasaInteres),
      numeroCuotas: Number(v.numeroCuotas),
      frecuencia: v.frecuencia as any,
      tipoInteres: v.tipoInteres as any,
      fechaInicio: v.fechaInicio!,
      fechaPrimeraCuota: v.fechaPrimeraCuota || undefined,
      observaciones: v.observaciones || undefined,
      cuentaOrigenId: v.cuentaOrigenId || undefined,
    };
    this.prestamoSvc.crear(req).subscribe({
      next: async (p) => {
        this.guardando.set(false);
        (await this.toast.create({
          message: '¡Préstamo creado!',
          duration: 1800, position: 'top', color: 'success',
        })).present();
        this.router.navigate(['/prestamos', p.id]);
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo crear el préstamo');
      },
    });
  }
}
