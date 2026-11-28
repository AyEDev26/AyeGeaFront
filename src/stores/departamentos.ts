import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';
import { createAllCache } from '@/utils/all-cache';

export interface Departamento {
  id: number;
  nombre: string;
}

export interface DepartamentosFilters {
  nombre?: string;
}

// Forma cruda del DepartamentoResource del backend (ver GET /api/documentation).
interface DepartamentoResource {
  id: number;
  nombre: string;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function mapDepartamento(resource: DepartamentoResource): Departamento {
  return { id: resource.id, nombre: resource.nombre };
}

function mapMeta(meta: RawPaginationMeta): PaginationMeta {
  return {
    currentPage: meta.current_page,
    lastPage: meta.last_page,
    perPage: meta.per_page,
    total: meta.total,
  };
}

export interface DepartamentoPayload {
  nombre: string;
}

export const useDepartamentosStore = defineStore('departamentos', () => {
  const items = ref<Departamento[]>([]);
  const meta = ref<PaginationMeta>({
    currentPage: 1,
    lastPage: 1,
    perPage: 15,
    total: 0,
  });
  const loading = ref(false);
  const filters = ref<DepartamentosFilters>({});
  // Caché de sesión de fetchAllDepartamentos (SPEC 73); se invalida en create/update/delete.
  const allCache = createAllCache<Departamento>();

  async function fetchDepartamentos(page = 1, perPage = 15, newFilters: DepartamentosFilters = {}) {
    loading.value = true;
    filters.value = newFilters;
    try {
      const response = await api.get<{
        data: { items: DepartamentoResource[]; meta: RawPaginationMeta };
      }>('/departamentos', {
        params: {
          page,
          per_page: perPage,
          ...(newFilters.nombre ? { nombre: newFilters.nombre } : {}),
        },
      });
      items.value = response.data.data.items.map(mapDepartamento);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      loading.value = false;
    }
  }

  async function createDepartamento(payload: DepartamentoPayload) {
    await api.post('/departamentos', payload);
    allCache.clear();
    await fetchDepartamentos(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  async function updateDepartamento(id: number, payload: DepartamentoPayload) {
    await api.put(`/departamentos/${id}`, payload);
    allCache.clear();
    await fetchDepartamentos(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  async function deleteDepartamento(id: number) {
    await api.delete(`/departamentos/${id}`);
    allCache.clear();
    await fetchDepartamentos(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  // Búsqueda parcial por nombre para los selects de relación (no toca items/meta/filters).
  async function searchDepartamentosByNombre(nombre: string): Promise<Departamento[]> {
    const response = await api.get<{
      data: { items: DepartamentoResource[]; meta: RawPaginationMeta };
    }>('/departamentos', {
      params: { per_page: 10, ...(nombre ? { nombre } : {}) },
    });
    return response.data.data.items.map(mapDepartamento);
  }

  // Recorre todas las páginas (per_page=100) sin tocar items/meta/filters.
  async function loadAllDepartamentos(): Promise<Departamento[]> {
    const fetchPage = async (page: number) => {
      const response = await api.get<{
        data: { items: DepartamentoResource[]; meta: RawPaginationMeta };
      }>('/departamentos', { params: { page, per_page: 100 } });
      return response.data.data;
    };
    const first = await fetchPage(1);
    const rest = await Promise.all(
      Array.from({ length: Math.max(first.meta.last_page - 1, 0) }, (_, i) => fetchPage(i + 2)),
    );
    return [first, ...rest].flatMap((page) => page.items.map(mapDepartamento));
  }

  // Con caché de sesión y deduplicación de peticiones en vuelo.
  function fetchAllDepartamentos(): Promise<Departamento[]> {
    return allCache.get({}, loadAllDepartamentos);
  }

  return {
    items,
    meta,
    filters,
    loading,
    fetchAllDepartamentos,
    searchDepartamentosByNombre,
    fetchDepartamentos,
    createDepartamento,
    updateDepartamento,
    deleteDepartamento,
  };
});
