import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  inject,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CopPipe } from '../../pipes/cop.pipe';

/**
 * Anima un numero de 0 (o desde el valor anterior) hasta el target con easing.
 * Soporta formato moneda COP via [money]="true".
 */
@Component({
  selector: 'plata-counter',
  standalone: true,
  imports: [CommonModule, CopPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="num">{{ money ? (display | cop) : (display | number:'1.0-0':'es-CO') }}</span>`,
  styles: [
    `:host { display: inline-block; }
     .num { font-variant-numeric: tabular-nums; }`,
  ],
})
export class AnimatedCounterComponent implements OnChanges, OnDestroy {
  @Input() value: number | null | undefined = 0;
  @Input() money = false;
  @Input() durationMs = 900;

  display = 0;
  private rafId?: number;
  private cdr = inject(ChangeDetectorRef);

  ngOnChanges(changes: SimpleChanges): void {
    if (!('value' in changes)) return;
    this.animate(this.display, Number(this.value ?? 0));
  }

  ngOnDestroy(): void {
    if (this.rafId != null) cancelAnimationFrame(this.rafId);
  }

  private animate(from: number, to: number) {
    if (this.rafId != null) cancelAnimationFrame(this.rafId);
    if (!Number.isFinite(to)) { this.display = 0; this.cdr.markForCheck(); return; }
    if (from === to) { this.display = to; this.cdr.markForCheck(); return; }
    const start = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / this.durationMs);
      this.display = from + (to - from) * ease(p);
      if (p < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.display = to;
      }
      this.cdr.markForCheck();
    };
    this.rafId = requestAnimationFrame(step);
  }
}
