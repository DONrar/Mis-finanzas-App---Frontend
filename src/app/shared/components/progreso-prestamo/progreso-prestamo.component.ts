import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Barra de progreso "clay" con gradiente, animada al cambiar el porcentaje.
 */
@Component({
  selector: 'plata-progreso',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="track">
      <div class="bar" [style.width.%]="clamped" [class.is-mora]="enMora"></div>
      <span class="dot" [style.left.%]="clamped"></span>
    </div>
    <div class="legend">
      <span class="t-soft">{{ pagadas }} de {{ total }} cuotas</span>
      <span class="pct">{{ clamped | number:'1.0-1':'es-CO' }}%</span>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .track {
      position: relative;
      height: 10px;
      border-radius: 999px;
      background: rgba(238, 238, 238, 0.06);
      overflow: visible;
    }
    .bar {
      position: absolute; inset: 0; right: auto;
      border-radius: 999px;
      background: linear-gradient(90deg, #00ADB5, #00cdd7);
      box-shadow: 0 2px 10px rgba(0, 173, 181, 0.35);
      transition: width 700ms cubic-bezier(.2,.9,.3,1.1);
    }
    .bar.is-mora {
      background: linear-gradient(90deg, #e74c3c, #f39c12);
      box-shadow: 0 2px 10px rgba(231, 76, 60, 0.35);
    }
    .dot {
      position: absolute; top: 50%;
      width: 16px; height: 16px;
      transform: translate(-50%, -50%);
      background: #222831; border-radius: 50%;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
      border: 3px solid #00ADB5;
      transition: left 700ms cubic-bezier(.2,.9,.3,1.1);
    }
    .legend {
      display: flex; justify-content: space-between;
      margin-top: 6px; font-size: 12px;
    }
    .pct { font-weight: 700; color: #00ADB5; }
  `],
})
export class ProgresoPrestamoComponent {
  @Input() pagadas = 0;
  @Input() total = 1;
  @Input() enMora = false;

  get clamped(): number {
    if (!this.total) return 0;
    return Math.max(0, Math.min(100, (this.pagadas / this.total) * 100));
  }
}
