// Presentación y reglas compartidas entre el listado y la página de pedidos de EPIs.
import type { EpiPedido, EpiPedidoLinea } from '@/stores/episPedidos';

// Ids de los catálogos /epis-pedidos-estados y /epis-pedidos-lineas-estados → color del chip.
const ESTADO_COLORS: Record<number, string> = { 1: 'orange-8', 2: 'green-8', 3: 'grey-6' };

export function estadoPedidoColor(id: number): string {
  return ESTADO_COLORS[id] ?? 'grey-6';
}

export function formatEuros(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value);
}

// Estado 2 del catálogo de líneas: Recibida.
export function lineaRecibida(linea: EpiPedidoLinea): boolean {
  return linea.recepcion !== null || linea.estado.id === 2;
}

// Cancelar y eliminar: solo pedidos pendientes (estado 1) sin líneas recibidas. El listado no
// trae líneas; si alguna está recibida, lo rechaza el backend.
export function pedidoAnulable(pedido: EpiPedido): boolean {
  return pedido.estado.id === 1 && !pedido.lineas.some(lineaRecibida);
}
