import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon, IonItem, IonItemOption, IonItemOptions, IonItemSliding } from '@ionic/angular/standalone';
import { chevronBackOutline, chevronForwardOutline, searchOutline, sparklesOutline } from 'ionicons/icons';

import { Cuenta, Movimiento } from 'src/app/core/models/finanzas.model';
import { MetaCategoria, metaMovimiento } from 'src/app/core/utils/categoria-meta';
import {
  agruparPorDia, desplazarMes, etiquetaMes, mesActual, mesDe, saldoAlCierre, totalesDelMes,
} from 'src/app/core/utils/finanzas-mes.util';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

/** Diario del mes: totales arriba y los movimientos agrupados por día, con íconos de color por categoría. */
@Component({
  selector: 'app-movimientos-vista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, IonIcon, IonItem, IonItemOption, IonItemOptions, IonItemSliding, CopPipe],
  template: `
    <div class="mes-bar">
      <button type="button" class="nav-btn" (click)="cambiarMes(-1)" aria-label="Mes anterior">
        <ion-icon [icon]="ic.atras"></ion-icon>
      </button>
      <div class="mes-label">{{ etiqueta() }}</div>
      <button type="button" class="nav-btn" (click)="cambiarMes(1)" [disabled]="esMesActual()" aria-label="Mes siguiente">
        <ion-icon [icon]="ic.adelante"></ion-icon>
      </button>
      <button type="button" class="nav-btn buscar" [class.on]="buscando()" (click)="alternarBusqueda()" aria-label="Buscar">
        <ion-icon [icon]="ic.buscar"></ion-icon>
      </button>
    </div>

    <input *ngIf="buscando()" class="buscador" type="search" placeholder="Buscar por descripción, categoría o cuenta"
           [value]="busqueda()" (input)="busqueda.set($any($event.target).value)" />

    <div class="totales">
      <div><span class="k">Gastos</span><span class="v gasto">{{ t().gastos | cop }}</span></div>
      <div><span class="k">Ingresos</span><span class="v ingreso">{{ t().ingresos | cop }}</span></div>
      <div><span class="k">{{ esMesActual() ? 'Saldo hoy' : 'Saldo al cierre' }}</span><span class="v">{{ saldo() | cop }}</span></div>
      <div class="balance-mes">
        Balance del mes:
        <strong [class.ingreso]="t().balance > 0" [class.gasto]="t().balance < 0">{{ t().balance > 0 ? '+' : '' }}{{ t().balance | cop }}</strong>
      </div>
    </div>

    <ng-container *ngIf="dias().length; else vacio">
      <section class="dia" *ngFor="let d of dias(); trackBy: trackDia">
        <header class="dia-head">
          <div class="dia-fecha"><strong>{{ d.dia }} {{ d.mes }}</strong><span>{{ d.semana }}</span></div>
          <div class="dia-sumas">
            <span *ngIf="d.ingresos" class="ingreso">Ingresos: {{ d.ingresos | cop }}</span>
            <span *ngIf="d.gastos">Gastos: {{ d.gastos | cop }}</span>
          </div>
        </header>
        <ion-item-sliding *ngFor="let m of d.items; trackBy: trackMov">
          <ion-item lines="none" button detail="false" class="fila" (click)="editar.emit(m)">
            <div class="ico" [style.background]="meta(m).color"><ion-icon [icon]="meta(m).icon"></ion-icon></div>
            <div class="txt">
              <div class="tit">{{ titulo(m) }}</div>
              <div class="sub">{{ subtitulo(m) }}</div>
            </div>
            <div slot="end" class="monto" [class.gasto]="m.tipo === 'GASTO'" [class.ingreso]="m.tipo === 'INGRESO'">
              {{ signo(m) }}{{ m.monto | cop }}
            </div>
          </ion-item>
          <ion-item-options side="end">
            <ion-item-option color="danger" (click)="eliminar.emit(m)">Eliminar</ion-item-option>
          </ion-item-options>
        </ion-item-sliding>
      </section>
    </ng-container>

    <ng-template #vacio>
      <div class="vacio">
        <ion-icon [icon]="ic.destello"></ion-icon>
        <p *ngIf="!busqueda()">Aún no hay movimientos en {{ etiqueta() }}.</p>
        <p *ngIf="busqueda()">No encontré movimientos con esa búsqueda.</p>
        <button type="button" class="btn-registrar" (click)="registrar.emit()">Registrar movimiento</button>
      </div>
    </ng-template>
  `,
  styles: [`
    :host { display: block; }
    .mes-bar { display: flex; align-items: center; gap: 6px; }
    .mes-label { flex: 1; text-align: center; font-weight: 800; font-size: 18px; text-transform: capitalize; color: var(--plata-text-strong); }
    .nav-btn { width: 40px; height: 40px; border-radius: 12px; border: none; background: var(--plata-grey); color: var(--plata-text-strong);
      display: grid; place-items: center; font-size: 20px; cursor: pointer; }
    .nav-btn:disabled { opacity: 0.35; cursor: default; }
    .nav-btn.on { background: rgba(0, 173, 181, 0.2); color: var(--plata-teal); }
    .buscar { margin-left: 6px; }
    .buscador { width: 100%; margin-top: 10px; padding: 11px 14px; border-radius: 12px; border: 1px solid rgba(238,238,238,0.08);
      background: var(--plata-grey); color: var(--plata-text-strong); font: inherit; }
    .totales { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0 6px; padding: 14px 12px;
      background: var(--plata-grey); border-radius: 16px; }
    .totales > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; text-align: center; }
    .totales > .balance-mes { grid-column: 1 / -1; flex-direction: row; justify-content: center; gap: 6px;
      padding-top: 8px; border-top: 1px solid rgba(238,238,238,0.06); font-size: 12.5px; color: var(--plata-text-soft); }
    .k { font-size: 12px; color: var(--plata-text-soft); font-weight: 600; }
    .v { font-weight: 800; font-size: 15px; color: var(--plata-text-strong); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gasto { color: #ec7063; } .ingreso { color: #2ecc71; }
    .dia { margin-top: 14px; }
    .dia-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 6px 4px;
      font-size: 13px; color: var(--plata-text-soft); border-bottom: 1px solid rgba(238,238,238,0.06); }
    .dia-fecha strong { color: var(--plata-text-strong); margin-right: 8px; font-size: 14px; }
    .dia-sumas { display: flex; gap: 10px; flex-wrap: wrap; justify-content: flex-end; font-weight: 600; }
    .dia-sumas .ingreso { color: #2ecc71; }
    ion-item.fila { --background: transparent; --padding-start: 4px; --inner-padding-end: 4px; --min-height: 62px; }
    .ico { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; flex: none; margin-right: 14px; }
    .ico ion-icon { color: #fff; font-size: 21px; }
    .txt { flex: 1; min-width: 0; }
    .tit { font-weight: 600; color: var(--plata-text-strong); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sub { font-size: 12.5px; color: var(--plata-text-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .monto { font-weight: 700; white-space: nowrap; color: var(--plata-text-soft); margin-left: 10px; }
    .vacio { text-align: center; padding: 40px 16px; color: var(--plata-text-soft); }
    .vacio ion-icon { font-size: 42px; color: var(--plata-teal); }
    .btn-registrar { margin-top: 6px; padding: 11px 20px; border: none; border-radius: 12px; font: inherit; font-weight: 700;
      background: linear-gradient(135deg, #00ADB5, #00cdd7); color: #222831; cursor: pointer; }
  `],
})
export class MovimientosVistaComponent {
  movimientos = input.required<Movimiento[]>();
  mes = input.required<string>();
  /** Dinero en cuentas líquidas hoy; desde aquí se reconstruye el saldo de meses anteriores. */
  disponible = input(0);
  cuentas = input<Cuenta[]>([]);

  mesChange = output<string>();
  editar = output<Movimiento>();
  eliminar = output<Movimiento>();
  registrar = output<void>();

  readonly ic = { atras: chevronBackOutline, adelante: chevronForwardOutline, buscar: searchOutline, destello: sparklesOutline };

  buscando = signal(false);
  busqueda = signal('');

  etiqueta = computed(() => etiquetaMes(this.mes()));
  esMesActual = computed(() => this.mes() >= mesActual());
  t = computed(() => totalesDelMes(this.movimientos(), this.mes()));
  saldo = computed(() => {
    const liquidas = new Set(this.cuentas().filter((c) => c.esLiquida).map((c) => c.id));
    return saldoAlCierre(this.movimientos(), this.mes(), this.disponible(), liquidas);
  });

  dias = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const delMes = this.movimientos().filter((m) => mesDe(m.fecha) === this.mes());
    const filtrados = q ? delMes.filter((m) => this.textoBusqueda(m).includes(q)) : delMes;
    return agruparPorDia(filtrados);
  });

  cambiarMes(delta: number) {
    const nuevo = desplazarMes(this.mes(), delta);
    if (nuevo <= mesActual()) this.mesChange.emit(nuevo);
  }

  alternarBusqueda() {
    this.buscando.update((v) => !v);
    if (!this.buscando()) this.busqueda.set('');
  }

  meta(m: Movimiento): MetaCategoria { return metaMovimiento(m); }

  titulo(m: Movimiento): string { return m.descripcion || this.meta(m).label; }

  subtitulo(m: Movimiento): string {
    const cuenta = this.cuenta(m);
    return m.descripcion ? `${this.meta(m).label} · ${cuenta}` : cuenta;
  }

  signo(m: Movimiento): string {
    if (m.tipo === 'INGRESO' || m.tipo === 'REINTEGRO') return '+';
    if (m.tipo === 'GASTO' || m.tipo === 'PAGO_CUOTA') return '−';
    return '';
  }

  private cuenta(m: Movimiento): string {
    if (m.tipo === 'INGRESO' || m.tipo === 'REINTEGRO') return m.cuentaDestinoNombre ?? '';
    if (m.tipo === 'GASTO') return m.cuentaOrigenNombre ?? '';
    return `${m.cuentaOrigenNombre ?? ''} → ${m.cuentaDestinoNombre ?? ''}`;
  }

  private textoBusqueda(m: Movimiento): string {
    return `${m.descripcion ?? ''} ${this.meta(m).label} ${this.cuenta(m)}`.toLowerCase();
  }

  trackDia = (_: number, d: { fecha: string }) => d.fecha;
  trackMov = (_: number, m: Movimiento) => m.id;
}
