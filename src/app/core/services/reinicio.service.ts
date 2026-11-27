import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular/standalone';

import { environment } from 'src/environments/environment';

export type ModuloReinicio = 'finanzas' | 'prestamos';

const TEXTOS: Record<ModuloReinicio, { titulo: string; detalle: string }> = {
  finanzas: {
    titulo: 'Vaciar Finanzas y Tarjetas',
    detalle: 'Se borrarán todas tus cuentas, movimientos, tarjetas, compras a cuotas y deudas. '
      + 'Préstamos, clientes y Negocio no se tocan.',
  },
  prestamos: {
    titulo: 'Vaciar Préstamos',
    detalle: 'Se borrarán todos los préstamos, cuotas y pagos. Tus clientes se conservan.',
  },
};

/** Vacía un módulo completo, pidiendo escribir "REINICIAR" porque no se puede deshacer. */
@Injectable({ providedIn: 'root' })
export class ReinicioService {
  private http = inject(HttpClient);
  private alert = inject(AlertController);
  private toast = inject(ToastController);

  /** Devuelve true si se vació el módulo (para que la pantalla recargue). */
  async confirmarYReiniciar(modulo: ModuloReinicio): Promise<boolean> {
    const t = TEXTOS[modulo];
    return new Promise<boolean>(async (resolve) => {
      const a = await this.alert.create({
        header: t.titulo,
        message: `${t.detalle} Esta acción no se puede deshacer. Escribe REINICIAR para confirmar.`,
        inputs: [{ name: 'texto', type: 'text', placeholder: 'REINICIAR' }],
        buttons: [
          { text: 'Cancelar', role: 'cancel', handler: () => resolve(false) },
          {
            text: 'Vaciar', role: 'destructive',
            handler: (data) => {
              if (String(data?.texto ?? '').trim().toUpperCase() !== 'REINICIAR') {
                this.avisar('Escribe REINICIAR para confirmar', 'warning');
                resolve(false);
                return;
              }
              this.http.post<void>(`${environment.apiUrl}/reinicio/${modulo}`, {}).subscribe({
                next: () => { this.avisar('Módulo vaciado', 'success'); resolve(true); },
                error: (err) => {
                  this.avisar(err?.error?.mensaje ?? 'No se pudo vaciar', 'danger');
                  resolve(false);
                },
              });
            },
          },
        ],
      });
      a.present();
    });
  }

  private async avisar(message: string, color: string) {
    (await this.toast.create({ message, duration: 2200, position: 'top', color })).present();
  }
}
