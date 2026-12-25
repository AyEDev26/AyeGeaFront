import type { StockMinimoAlmacen } from '@/stores/elemsInventario';

type StockConValor = StockMinimoAlmacen & { stockMinimo: number };

// Almacenes con mínimo definido (0 incluido), ordenados por nombre de almacén.
export function stocksMinimosDefinidos(stocks: StockMinimoAlmacen[] | undefined): StockConValor[] {
  return (stocks ?? [])
    .filter((s): s is StockConValor => s.stockMinimo !== null)
    .sort((a, b) => a.almacenNombre.localeCompare(b.almacenNombre));
}

// Filas del formulario: unión de los almacenes visibles y los mínimos actuales, por nombre.
export function filasStocksMinimos(
  almacenes: { id: number; nombre: string }[],
  actuales: StockMinimoAlmacen[],
): StockMinimoAlmacen[] {
  const filas = new Map<number, StockMinimoAlmacen>(
    almacenes.map((a) => [a.id, { almacenId: a.id, almacenNombre: a.nombre, stockMinimo: null }]),
  );
  for (const s of actuales) filas.set(s.almacenId, { ...s });
  return [...filas.values()].sort((a, b) => a.almacenNombre.localeCompare(b.almacenNombre));
}

// Filas que se envían a la API (0 incluido). Su orden es el de los índices de los errores 422.
export function stocksMinimosRellenos(stocks: StockMinimoAlmacen[]): StockMinimoAlmacen[] {
  return stocks.filter((s) => s.stockMinimo !== null);
}
