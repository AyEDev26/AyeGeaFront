import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';

export interface EpiStock {
  epi: { id: number; nombre: string; referencia: string | null };
  almacen: { id: number; nombre: string };
  stock: number;
  stockMinimo: number | null;
  bajoMinimo: boolean;
}

export interface EpisStockFilters {
  elemInventarioId?: number;
  almacenId?: number;
  buscar?: string;
  bajoMinimo?: boolean;
  conStock?: boolean;
}

// Forma cruda de cada fila de `GET /epis-stock`.
interface EpiStockResource {
  elem_inventario: { id: number; nombre: string; referencia?: string | null };
  almacen: { id: number; nombre: string };
  stock: number;
  stock_minimo?: number | null;
  bajo_minimo: boolean;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface EpiStockPage {
  items: EpiStockResource[];
  meta: RawPaginationMeta;
}

function mapStock(r: EpiStockResource): EpiStock {
  return {
    epi: {
      id: r.elem_inventario.id,
      nombre: r.elem_inventario.nombre,
      referencia: r.elem_inventario.referencia ?? null,
    },
    almacen: r.almacen,
    stock: Number(r.stock),
    // Number(null) daría 0: sin mínimo definido debe seguir sin mínimo.
    stockMinimo: r.stock_minimo == null ? null : Number(r.stock_minimo),
    bajoMinimo: !!r.bajo_minimo,
  };
}

function mapMeta(meta: RawPaginationMeta): PaginationMeta {
  return {
    currentPage: meta.current_page,
    lastPage: meta.last_page,
    perPage: meta.per_page,
    total: meta.total,
  };
}

// La fila no tiene `id`: la identifica la pareja EPI y almacén.
export function epiStockKey(row: EpiStock): string {
  return `${row.epi.id}-${row.almacen.id}`;
}

async function requestStock(
  page: number,
  perPage: number,
  filters: EpisStockFilters,
): Promise<EpiStockPage> {
  const buscar = filters.buscar?.trim();
  const response = await api.get<{ data: EpiStockPage }>('/epis-stock', {
    params: {
      page,
      per_page: perPage,
      ...(filters.elemInventarioId != null ? { elem_inventario_id: filters.elemInventarioId } : {}),
      ...(filters.almacenId != null ? { almacen_id: filters.almacenId } : {}),
      ...(buscar ? { buscar } : {}),
      ...(filters.bajoMinimo ? { bajo_minimo: 1 } : {}),
      ...(filters.conStock ? { con_stock: 1 } : {}),
    },
  });
  return response.data.data;
}

export const useEpisStockStore = defineStore('episStock', () => {
  const items = ref<EpiStock[]>([]);
  const meta = ref<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
  const loading = ref(false);
  // Solo la última petición del listado escribe el resultado.
  let listRequest = 0;

  async function fetchStock(page = 1, perPage = 15, filters: EpisStockFilters = {}) {
    const request = ++listRequest;
    loading.value = true;
    try {
      const data = await requestStock(page, perPage, filters);
      if (request !== listRequest) return;
      items.value = data.items.map(mapStock);
      meta.value = mapMeta(data.meta);
    } finally {
      if (request === listRequest) loading.value = false;
    }
  }

  // Stock de un EPI en un almacén; 0 si la API no devuelve fila. No altera la tabla.
  async function fetchDisponible(elemInventarioId: number, almacenId: number): Promise<number> {
    const data = await requestStock(1, 1, { elemInventarioId, almacenId });
    return Number(data.items[0]?.stock ?? 0);
  }

  // Recorre todas las páginas (per_page=100) sin tocar items/meta, para exportar.
  async function fetchAllStock(filters: EpisStockFilters = {}): Promise<EpiStock[]> {
    const first = await requestStock(1, 100, filters);
    const pages = [first];
    const batchSize = 5;
    for (let start = 2; start <= first.meta.last_page; start += batchSize) {
      const end = Math.min(start + batchSize - 1, first.meta.last_page);
      const batch = await Promise.all(
        Array.from({ length: end - start + 1 }, (_, i) => requestStock(start + i, 100, filters)),
      );
      pages.push(...batch);
    }
    // Los datos pueden cambiar entre peticiones: se deduplica por EPI y almacén.
    const byKey = new Map<string, EpiStock>();
    for (const page of pages) {
      for (const resource of page.items) {
        const row = mapStock(resource);
        byKey.set(epiStockKey(row), row);
      }
    }
    return [...byKey.values()];
  }

  return {
    items,
    meta,
    loading,
    fetchStock,
    fetchAllStock,
    fetchDisponible,
  };
});
