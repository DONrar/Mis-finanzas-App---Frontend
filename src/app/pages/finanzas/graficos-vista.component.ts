import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';

import { Movimiento } from 'src/app/core/models/finanzas.model';
import {
  etiquetaMes, mesesParaTabs, porCategoria, totalesDelMes,
} from 'src/app/core/utils/finanzas-mes.util';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

const RADIO = 70;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

/** Gastos o ingresos del mes por categoría: dona con porcentajes y lista de mayor a menor. */
@Component({
  selector: 'app-graficos-vista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, IonIcon, CopPipe],
  template: `
    <div class="tipo-pill" role="tablist">
      <button type="button" role="tab" [class.on]="tipo() === 'GASTO'" (click)="tipo.set('GASTO')">Gastos</button>
      <button type="button" role="tab" [class.on]="tipo() === 'INGRESO'" (click)="tipo.set('INGRESO')">Ingresos</button>
    </div>

    <div class="tabs-mes">
      <button type="button" *ngFor="let m of meses()" class="tab" [class.sel]="m === mes()" (click)="mesChange.emit(m)">
        {{ corto(m) }}
      </button>
    </div>

    <ng-container *ngIf="filas().length; else vacio">
      <div class="resumen">
        <svg viewBox="0 0 200 200" class="dona" role="img" [attr.aria-label]="'Distribución de ' + (tipo() === 'GASTO' ? 'gastos' : 'ingresos') + ' por categoría'">
          <circle cx="100" cy="100" [attr.r]="radio" fill="none" class="pista" stroke-width="26"></circle>
          <circle *ngFor="let s of segmentos()" cx="100" cy="100" [attr.r]="radio" fill="none" stroke-width="26"
                  [attr.stroke]="s.color" [attr.stroke-dasharray]="s.dash" [attr.stroke-dashoffset]="s.offset"
                  transform="rotate(-90 100 100)"></circle>
          <text x="100" y="97" text-anchor="middle" class="centro-1">{{ centro().linea1 }}</text>
          <text x="100" y="116" text-anchor="middle" class="centro-2">{{ centro().linea2 }}</text>
        </svg>
        <ul class="leyenda">
          <li *ngFor="let f of leyenda()">
            <i [style.background]="f.color"></i><span class="nom">{{ f.label }}</span><span class="pct">{{ f.pct | number:'1.2-2' }}%</span>
          </li>
        </ul>
      </div>

      <div class="lista">
        <div class="fila" *ngFor="let f of filas()">
          <div class="ico" [style.background]="f.color"><ion-icon [icon]="f.icon"></ion-icon></div>
          <div class="cuerpo">
            <div class="linea"><span class="nom">{{ f.label }}</span><span class="monto">{{ f.total | cop }}</span></div>
            <div class="barra"><div class="relleno" [style.width.%]="f.pct" [style.background]="f.color"></div><span class="p">{{ f.pct | number:'1.2-2' }}%</span></div>
          </div>
        </div>
      </div>
    </ng-container>

    <ng-template #vacio>
      <div class="vacio"><p>No hay {{ tipo() === 'GASTO' ? 'gastos' : 'ingresos' }} en {{ etiqueta() }}.</p></div>
    </ng-template>
  `,
  styles: [`
    :host { display: block; }
    .tipo-pill { display: flex; padding: 3px; border-radius: 12px; background: var(--plata-grey); max-width: 320px; margin: 0 auto 14px; }
    .tipo-pill button { flex: 1; padding: 9px 0; border: none; border-radius: 9px; background: transparent; font: inherit;
      font-weight: 700; color: var(--plata-text-soft); cursor: pointer; }
    .tipo-pill button.on { background: var(--plata-teal); color: #222831; }
    .tabs-mes { display: flex; overflow-x: auto; border-bottom: 1px solid rgba(238,238,238,0.08); scrollbar-width: none; }
    .tabs-mes::-webkit-scrollbar { display: none; }
    .tab { flex: none; padding: 12px 18px; border: none; background: transparent; font: inherit; font-weight: 600;
      color: var(--plata-text-soft); border-bottom: 3px solid transparent; cursor: pointer; text-transform: capitalize; }
    .tab.sel { color: var(--plata-text-strong); border-bottom-color: var(--plata-teal); }
    .resumen { display: flex; align-items: center; gap: 18px; padding: 22px 4px 8px; flex-wrap: wrap; justify-content: center; }
    .dona { width: 160px; height: 160px; flex: none; }
    .pista { stroke: rgba(238,238,238,0.06); }
    .centro-1 { font-size: 21px; font-weight: 800; fill: var(--plata-text-strong); }
    .centro-2 { font-size: 12px; fill: var(--plata-text-soft); }
    .leyenda { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; flex: 1; min-width: 150px; }
    .leyenda li { display: flex; align-items: center; gap: 10px; font-size: 14.5px; }
    .leyenda i { width: 14px; height: 14px; border-radius: 50%; flex: none; }
    .leyenda .nom { flex: 1; color: var(--plata-text-strong); }
    .leyenda .pct { color: var(--plata-text-soft); font-weight: 600; }
    .lista { margin-top: 14px; display: flex; flex-direction: column; }
    .fila { display: flex; gap: 14px; align-items: center; padding: 12px 4px; border-bottom: 1px solid rgba(238,238,238,0.05); }
    .ico { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; flex: none; }
    .ico ion-icon { color: #fff; font-size: 22px; }
    .cuerpo { flex: 1; min-width: 0; }
    .linea { display: flex; justify-content: space-between; gap: 10px; }
    .nom { font-weight: 600; color: var(--plata-text-strong); }
    .monto { font-weight: 700; color: var(--plata-text-strong); white-space: nowrap; }
    .barra { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
    .relleno { height: 7px; border-radius: 99px; min-width: 6px; }
    .barra .p { font-size: 12px; color: var(--plata-text-soft); white-space: nowrap; }
    .vacio { text-align: center; padding: 48px 16px; color: var(--plata-text-soft); }
  `],
})
export class GraficosVistaComponent implements AfterViewInit {
  movimientos = input.required<Movimiento[]>();
  mes = input.required<string>();
  mesChange = output<string>();

  private host = inject(ElementRef<HTMLElement>);

  readonly radio = RADIO;
  tipo = signal<'GASTO' | 'INGRESO'>('GASTO');

  etiqueta = computed(() => etiquetaMes(this.mes()));
  meses = computed(() => mesesParaTabs(this.movimientos()));
  filas = computed(() => porCategoria(this.movimientos(), this.mes(), this.tipo()));
  leyenda = computed(() => this.filas().slice(0, 5));

  /** Un arco por categoría; se deja un pequeño hueco entre arcos como en una dona. */
  segmentos = computed(() => {
    let acumulado = 0;
    return this.filas().map((f) => {
      const largo = (f.pct / 100) * CIRCUNFERENCIA;
      const visible = Math.max(largo - 1.5, 0.5);
      const seg = { color: f.color, dash: `${visible} ${CIRCUNFERENCIA - visible}`, offset: -acumulado };
      acumulado += largo;
      return seg;
    });
  });

  centro = computed(() => {
    const total = this.filas().reduce((s, f) => s + f.total, 0);
    const etiqueta = this.tipo() === 'GASTO' ? 'gastos' : 'ingresos';
    if (total >= 1_000_000) {
      const millones = (total / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 2 });
      return { linea1: `$${millones}`, linea2: 'millones' };
    }
    return { linea1: `$${total.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`, linea2: etiqueta };
  });

  corto(m: string): string {
    return `${etiquetaMes(m, true)} ${m.slice(0, 4)}`;
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.host.nativeElement.querySelector('.tab.sel')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    });
  }
}
