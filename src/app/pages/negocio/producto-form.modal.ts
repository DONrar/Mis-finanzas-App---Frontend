import { ChangeDetectionStrategy, Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
  IonItem, IonLabel, IonTextarea, IonTitle, IonToggle, IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';

import { NegocioService } from 'src/app/core/services/negocio.service';
import { Producto, ProductoRequest } from 'src/app/core/models/negocio.model';
import { CopPipe } from 'src/app/shared/pipes/cop.pipe';

/** Crea o edita un producto del catálogo de reventa. El stock NUNCA se edita aquí. */
@Component({
  selector: 'app-producto-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, CopPipe,
    IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput,
    IonItem, IonLabel, IonTextarea, IonToggle, IonTitle, IonToolbar,
  ],
  template: `
    <ion-header class="glass">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button>
        </ion-buttons>
        <ion-title>{{ producto ? 'Editar producto' : 'Nuevo producto' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="form stagger">
        <div class="foto-picker" (click)="fotoInput.click()">
          <img *ngIf="foto()" [src]="foto()" class="foto-preview" alt="Foto del producto" />
          <div *ngIf="!foto()" class="foto-placeholder">
            <ion-icon name="camera-outline"></ion-icon>
            <span>Agregar foto</span>
          </div>
          <button *ngIf="foto()" type="button" class="foto-quitar" (click)="quitarFoto($event)">
            <ion-icon name="close-circle"></ion-icon>
          </button>
        </div>
        <input #fotoInput type="file" accept="image/*" hidden (change)="onFotoSeleccionada($event)" />

        <div class="clay-card is-soft">
          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Nombre *</ion-label>
            <ion-input [(ngModel)]="nombre" placeholder="Audífonos Bluetooth..."></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Descripción (opcional)</ion-label>
            <ion-textarea [(ngModel)]="descripcion" autoGrow="true" rows="2"></ion-textarea>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Costo por unidad *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="costoUnitario" placeholder="0"></ion-input>
          </ion-item>

          <ion-item lines="none" class="clay-field">
            <ion-label position="stacked">Precio de venta *</ion-label>
            <ion-input type="number" inputmode="decimal" [(ngModel)]="precioVenta" placeholder="0"></ion-input>
          </ion-item>

          <ion-item *ngIf="producto" lines="none" class="clay-field">
            <ion-label>Activo</ion-label>
            <ion-toggle slot="end" [(ngModel)]="activo"></ion-toggle>
          </ion-item>
        </div>

        <div *ngIf="margen() !== null" class="clay-card is-tinted-mint preview">
          <div class="preview-row">
            <span>Ganas por unidad</span>
            <strong class="money gradient-mint">{{ margen() | cop }}</strong>
          </div>
          <div class="preview-row t-soft" *ngIf="margenPct() !== null">
            <span>Margen</span>
            <span class="money">{{ margenPct() }}%</span>
          </div>
        </div>

        <p *ngIf="error()" class="error">{{ error() }}</p>
      </div>
    </ion-content>

    <ion-footer class="glass">
      <ion-toolbar>
        <div class="footer-actions">
          <ion-button class="clay-btn is-ghost" fill="clear" (click)="cerrar()">Cancelar</ion-button>
          <ion-button class="clay-btn is-primary" (click)="guardar()" [disabled]="!puedeGuardar() || guardando()">
            <ion-icon slot="start" name="checkmark"></ion-icon>
            {{ producto ? 'Guardar cambios' : 'Crear' }}
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .form { padding: 16px; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    ion-item { --background: transparent; --inner-padding-end: 0; }
    .foto-picker {
      position: relative;
      width: 100%; height: 160px;
      border-radius: 16px;
      background: var(--plata-grey);
      border: 1px dashed rgba(238, 238, 238, 0.2);
      display: grid; place-items: center;
      overflow: hidden;
      cursor: pointer;
    }
    .foto-preview { width: 100%; height: 100%; object-fit: cover; }
    .foto-placeholder {
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      color: var(--plata-text-soft); font-size: 13px; font-weight: 600;
      ion-icon { font-size: 28px; }
    }
    .foto-quitar {
      position: absolute; top: 8px; right: 8px;
      background: rgba(0,0,0,0.5); border: none; border-radius: 50%;
      width: 28px; height: 28px; display: grid; place-items: center;
      ion-icon { color: #fff; font-size: 20px; }
    }
    .preview { padding: 14px 16px; }
    .preview-row { display: flex; justify-content: space-between; align-items: center; padding: 3px 0; }
    .preview-row strong { font-size: 18px; }
    .error { color: #ec7063; background: rgba(231,76,60,0.1); padding: 10px 14px; border-radius: 12px;
      border: 1px solid rgba(231,76,60,0.15); font-weight: 600; font-size: 14px; }
    .footer-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 8px 14px; }
  `],
})
export class ProductoFormModal implements OnInit {
  @Input() producto?: Producto;

  private modal = inject(ModalController);
  private svc = inject(NegocioService);

  nombre = '';
  descripcion = '';
  costoUnitario: number | null = null;
  precioVenta: number | null = null;
  activo = true;
  foto = signal<string | null>(null);

  guardando = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    if (this.producto) {
      this.nombre = this.producto.nombre;
      this.descripcion = this.producto.descripcion ?? '';
      this.costoUnitario = this.producto.costoUnitario;
      this.precioVenta = this.producto.precioVenta;
      this.activo = this.producto.activo;
      this.foto.set(this.producto.foto ?? null);
    }
  }

  /** Lee el archivo elegido y lo redimensiona/comprime a JPEG antes de guardarlo como base64. */
  onFotoSeleccionada(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 700;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          const escala = MAX / Math.max(width, height);
          width = Math.round(width * escala);
          height = Math.round(height * escala);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
        this.foto.set(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = lector.result as string;
    };
    lector.readAsDataURL(archivo);
    input.value = '';
  }

  quitarFoto(ev: Event) {
    ev.stopPropagation();
    this.foto.set(null);
  }

  margen(): number | null {
    if (this.costoUnitario == null || this.precioVenta == null) return null;
    return Math.round((this.precioVenta - this.costoUnitario) * 100) / 100;
  }

  margenPct(): number | null {
    const m = this.margen();
    if (m === null || !this.costoUnitario) return null;
    return Math.round((m / this.costoUnitario) * 1000) / 10;
  }

  puedeGuardar(): boolean {
    return !!this.nombre?.trim() && this.costoUnitario != null && this.costoUnitario >= 0
      && this.precioVenta != null && this.precioVenta >= 0;
  }

  cerrar() { this.modal.dismiss(null, 'cancel'); }

  guardar() {
    if (!this.puedeGuardar()) return;
    this.guardando.set(true);
    this.error.set(null);

    const req: ProductoRequest = {
      nombre: this.nombre.trim(),
      descripcion: this.descripcion?.trim() || null,
      foto: this.foto(),
      costoUnitario: Number(this.costoUnitario),
      precioVenta: Number(this.precioVenta),
      activo: this.activo,
    };

    const obs$ = this.producto
      ? this.svc.actualizarProducto(this.producto.id, req)
      : this.svc.crearProducto(req);

    obs$.subscribe({
      next: (p) => {
        this.guardando.set(false);
        this.modal.dismiss(p, 'saved');
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.mensaje ?? 'No se pudo guardar el producto');
      },
    });
  }
}
