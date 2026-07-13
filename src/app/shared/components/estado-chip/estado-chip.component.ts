import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';

import { EstadoCuota, EstadoPrestamo } from 'src/app/core/models/enums';

import {
  pulse, checkmarkCircle, flame, closeCircle,
  timeOutline, swapHorizontal, checkmark, pricetag
} from 'ionicons/icons';

type Estado = EstadoPrestamo | EstadoCuota;

const META: Record<Estado, { label: string; cls: string; icon: any }> = {
  ACTIVO:    { label: 'Activo',    cls: 'sky',    icon: pulse },
  PAGADO:    { label: 'Pagado',    cls: 'mint',   icon: checkmarkCircle },
  EN_MORA:   { label: 'En mora',   cls: 'rose',   icon: flame },
  CANCELADO: { label: 'Cancelado', cls: 'slate',  icon: closeCircle },
  PENDIENTE: { label: 'Pendiente', cls: 'amber',  icon: timeOutline },
  PARCIAL:   { label: 'Parcial',   cls: 'violet', icon: swapHorizontal },
  PAGADA:    { label: 'Pagada',    cls: 'mint',   icon: checkmark },
};

@Component({
  selector: 'plata-estado-chip',
  standalone: true,
  imports: [CommonModule, IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="chip {{ meta.cls }}">
      <ion-icon [icon]="meta.icon"></ion-icon>
      <span>{{ meta.label }}</span>
    </span>
  `,
})
export class EstadoChipComponent {
  @Input({ required: true }) estado!: Estado;

  get meta() {
    return META[this.estado] ?? { label: this.estado, cls: 'slate', icon: pricetag };
  }
}
