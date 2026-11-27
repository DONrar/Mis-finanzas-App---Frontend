import { Injectable, inject } from '@angular/core';
import { ActionSheetController, ToastController } from '@ionic/angular/standalone';
import { firstValueFrom } from 'rxjs';

import { FinanzasService } from './finanzas.service';
import { CompraTarjeta, CuotaEstadoRequest } from '../models/compra.model';
import { Cuenta } from '../models/finanzas.model';

interface CuotaMarcable {
  id: number;
  montoTotal: number;
  pagadaAlBanco: boolean;
  devuelta: boolean;
  movimientoPagoId?: number | null;
  movimientoDevolucionId?: number | null;
}

const COP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/**
 * Marca una cuota como pagada al banco o devuelta por el tercero. Al marcar pregunta qué
 * cuenta usar, para que el dinero se mueva de verdad: pagar descuenta de la cuenta elegida,
 * y una devolución entra a la cuenta como "dinero de terceros" (no como ingreso).
 */
@Injectable({ providedIn: 'root' })
export class CuotaEstadoService {
  private svc = inject(FinanzasService);
  private sheet = inject(ActionSheetController);
  private toast = inject(ToastController);

  /** Devuelve la compra actualizada, o null si se canceló o falló. */
  async cambiarPagada(cuota: CuotaMarcable): Promise<CompraTarjeta | null> {
    if (cuota.pagadaAlBanco) {
      const compra = await this.enviar(cuota.id, { pagadaAlBanco: false });
      if (compra && cuota.movimientoPagoId) this.avisar('Desmarcada. El dinero volvió a tu cuenta.');
      return compra;
    }
    const cuenta = await this.elegirCuenta(
      '¿Con qué cuenta pagaste esta cuota?',
      `Se descontarán ${COP.format(cuota.montoTotal)} de esa cuenta.`,
    );
    if (cuenta === undefined) return null;
    const compra = await this.enviar(cuota.id, { pagadaAlBanco: true, cuentaId: cuenta?.id ?? null });
    if (compra && cuenta) this.avisar(`Se descontaron ${COP.format(cuota.montoTotal)} de ${cuenta.nombre}.`);
    return compra;
  }

  async cambiarDevuelta(cuota: CuotaMarcable, persona?: string | null): Promise<CompraTarjeta | null> {
    if (cuota.devuelta) {
      const compra = await this.enviar(cuota.id, { devuelta: false });
      if (compra && cuota.movimientoDevolucionId) this.avisar('Desmarcada. Se quitó ese dinero de tu cuenta.');
      return compra;
    }
    const cuenta = await this.elegirCuenta(
      `¿A qué cuenta te llegó la plata${persona ? ' de ' + persona : ''}?`,
      'Sube el saldo de esa cuenta, pero no cuenta como ingreso.',
    );
    if (cuenta === undefined) return null;
    const compra = await this.enviar(cuota.id, { devuelta: true, cuentaId: cuenta?.id ?? null });
    if (compra && cuenta) this.avisar(`Entraron ${COP.format(cuota.montoTotal)} a ${cuenta.nombre} como dinero de terceros.`);
    return compra;
  }

  /** undefined = canceló; null = marcar sin mover dinero. */
  private async elegirCuenta(header: string, subHeader: string): Promise<Cuenta | null | undefined> {
    let cuentas: Cuenta[] = [];
    try {
      cuentas = (await firstValueFrom(this.svc.listarCuentas())).filter((c) => c.esLiquida);
    } catch {
      cuentas = [];
    }
    return new Promise(async (resolve) => {
      const s = await this.sheet.create({
        header,
        subHeader,
        buttons: [
          ...cuentas.map((c) => ({ text: `${c.nombre} · ${COP.format(c.saldo)}`, handler: () => resolve(c) })),
          { text: 'Solo marcar, sin mover dinero', handler: () => resolve(null) },
          { text: 'Cancelar', role: 'cancel', handler: () => resolve(undefined) },
        ],
      });
      await s.present();
      await s.onDidDismiss();
      resolve(undefined);
    });
  }

  private async enviar(cuotaId: number, req: CuotaEstadoRequest): Promise<CompraTarjeta | null> {
    try {
      return await firstValueFrom(this.svc.actualizarEstadoCuota(cuotaId, req));
    } catch (err: any) {
      this.avisar(err?.error?.mensaje ?? 'No se pudo actualizar la cuota', 'danger');
      return null;
    }
  }

  private async avisar(message: string, color = 'success') {
    (await this.toast.create({ message, duration: 2600, position: 'top', color })).present();
  }
}
