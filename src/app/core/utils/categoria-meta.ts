import {
  briefcaseOutline, busOutline, cardOutline, cartOutline, cashOutline, cubeOutline,
  ellipsisHorizontalCircleOutline, flashOutline, gameControllerOutline, giftOutline,
  handLeftOutline, heartOutline, homeOutline, peopleOutline, receiptOutline, refreshOutline,
  restaurantOutline, returnDownBackOutline, schoolOutline, storefrontOutline, swapHorizontalOutline,
  trendingUpOutline, tvOutline,
} from 'ionicons/icons';

import { CategoriaMovimiento, Movimiento, labelCategoria } from '../models/finanzas.model';

export interface MetaCategoria {
  icon: string;
  color: string;
  label: string;
}

const META: Record<string, { icon: string; color: string }> = {
  // Ingresos
  SALARIO: { icon: briefcaseOutline, color: '#2ecc71' },
  NEGOCIO: { icon: storefrontOutline, color: '#1abc9c' },
  INTERESES: { icon: trendingUpOutline, color: '#3498db' },
  COBRO_PRESTAMO: { icon: handLeftOutline, color: '#16a085' },
  REGALO: { icon: giftOutline, color: '#ff6b3d' },
  REEMBOLSO: { icon: refreshOutline, color: '#5dade2' },
  PRESTAMO_RECIBIDO: { icon: peopleOutline, color: '#9b59b6' },
  VENTA_NEGOCIO: { icon: storefrontOutline, color: '#00adb5' },
  OTRO_INGRESO: { icon: ellipsisHorizontalCircleOutline, color: '#7f8c8d' },
  // Gastos
  COMIDA: { icon: restaurantOutline, color: '#e67e22' },
  TRANSPORTE: { icon: busOutline, color: '#c98f86' },
  SERVICIOS: { icon: flashOutline, color: '#e1b12c' },
  VIVIENDA: { icon: homeOutline, color: '#e8689b' },
  SALUD: { icon: heartOutline, color: '#5b8def' },
  EDUCACION: { icon: schoolOutline, color: '#f39c12' },
  OCIO: { icon: gameControllerOutline, color: '#33c24d' },
  COMPRAS: { icon: cartOutline, color: '#d9a82f' },
  SUSCRIPCIONES: { icon: tvOutline, color: '#8e6bd8' },
  ABONO_DEUDA: { icon: peopleOutline, color: '#c0392b' },
  INVENTARIO_NEGOCIO: { icon: cubeOutline, color: '#3b9ccf' },
  PRESTAMO_OTORGADO: { icon: cashOutline, color: '#2a9d8f' },
  OTRO_GASTO: { icon: ellipsisHorizontalCircleOutline, color: '#8a949b' },
};

/** Ícono, color y nombre de una categoría; sin categoría usa "Otro" según sea ingreso o gasto. */
export function metaCategoria(
  cat: CategoriaMovimiento | null | undefined,
  tipo: 'INGRESO' | 'GASTO' = 'GASTO',
): MetaCategoria {
  const clave = cat ?? (tipo === 'INGRESO' ? 'OTRO_INGRESO' : 'OTRO_GASTO');
  const m = META[clave] ?? META['OTRO_GASTO'];
  return { icon: m.icon, color: m.color, label: labelCategoria(clave as CategoriaMovimiento) || 'Otro' };
}

/** Igual que {@link metaCategoria} pero entiende transferencias y pagos de tarjeta. */
export function metaMovimiento(m: Movimiento): MetaCategoria {
  if (m.tipo === 'TRANSFERENCIA') return { icon: swapHorizontalOutline, color: '#7f8c8d', label: 'Transferencia' };
  if (m.tipo === 'PAGO_TARJETA') return { icon: cardOutline, color: '#3498db', label: 'Pago de tarjeta' };
  if (m.tipo === 'PAGO_CUOTA') return { icon: receiptOutline, color: '#3498db', label: 'Pago de cuota' };
  if (m.tipo === 'REINTEGRO') return { icon: returnDownBackOutline, color: '#7d8ac9', label: 'Dinero de terceros' };
  return metaCategoria(m.categoria, m.tipo);
}
