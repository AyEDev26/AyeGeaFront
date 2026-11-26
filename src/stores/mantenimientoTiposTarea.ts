import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';

export interface MantenimientoTipoTarea {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string | null;
  esLegal: boolean;
  duracionEstimadaMin: number | null;
  costeEstimado: number | null;
  activo: boolean;
}

export interface MantenimientoTiposTareaFilters {
  buscar?: string;
  categoria?: string;
  esLegal?: boolean;
  activo?: boolean;
}

// Forma cruda del recurso del backend (ver GET /api/documentation).
interface TipoTareaResource {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string | null;
  es_legal: boolean;
  duracion_estimada_min: number | null;
  coste_estimado: number | string | null; // llega como string "120.00"
  activo: boolean;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function mapTipoTarea(resource: TipoTareaResource): MantenimientoTipoTarea {
  return {
    id: resource.id,
    codigo: resource.codigo,
    nombre: resource.nombre,
    categoria: resource.categoria,
    esLegal: Boolean(resource.es_legal),
    duracionEstimadaMin: toNumberOrNull(resource.duracion_estimada_min),
    costeEstimado: toNumberOrNull(resource.coste_estimado),
    activo: Boolean(resource.activo),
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

// Los opcionales vacíos se envían como null; los numéricos como número.
export interface MantenimientoTipoTareaPayload {
  codigo: string;
  nombre: string;
  categoria: string | null;
  es_legal: boolean;
  duracion_estimada_min: number | null;
  coste_estimado: number | null;
  activo: boolean;
}

export const useMantenimientoTiposTareaStore = defineStore('mantenimientoTiposTarea', () => {
  const items = ref<MantenimientoTipoTarea[]>([]);
  const meta = ref<PaginationMeta>({
    currentPage: 1,
    lastPage: 1,
    perPage: 15,
    total: 0,
  });
  const loading = ref(false);
  const filters = ref<MantenimientoTiposTareaFilters>({});

  async function fetchTiposTarea(
    page = 1,
    perPage = 15,
    newFilters: MantenimientoTiposTareaFilters = {},
  ) {
    loading.value = true;
    filters.value = newFilters;
    try {
      const response = await api.get<{
        data: { items: TipoTareaResource[]; meta: RawPaginationMeta };
      }>('/mantenimiento-tipos-tarea', {
        params: {
          page,
          per_page: perPage,
          ...(newFilters.buscar ? { buscar: newFilters.buscar } : {}),
          ...(newFilters.categoria ? { categoria: newFilters.categoria } : {}),
          ...(newFilters.esLegal !== undefined ? { es_legal: newFilters.esLegal } : {}),
          ...(newFilters.activo !== undefined ? { activo: newFilters.activo } : {}),
        },
      });
      items.value = response.data.data.items.map(mapTipoTarea);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      loading.value = false;
    }
  }

  async function createTipoTarea(payload: MantenimientoTipoTareaPayload) {
    await api.post('/mantenimiento-tipos-tarea', payload);
    await fetchTiposTarea(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  async function updateTipoTarea(id: number, payload: MantenimientoTipoTareaPayload) {
    await api.put(`/mantenimiento-tipos-tarea/${id}`, payload);
    await fetchTiposTarea(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  async function deleteTipoTarea(id: number) {
    await api.delete(`/mantenimiento-tipos-tarea/${id}`);
    await fetchTiposTarea(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  // Búsqueda remota de tipos activos (selector de reglas); no toca items/meta/filters.
  async function searchTiposTareaActivos(buscar: string): Promise<MantenimientoTipoTarea[]> {
    const response = await api.get<{ data: { items: TipoTareaResource[] } }>(
      '/mantenimiento-tipos-tarea',
      {
        params: {
          page: 1,
          per_page: 20,
          activo: true,
          ...(buscar.trim() ? { buscar: buscar.trim() } : {}),
        },
      },
    );
    return response.data.data.items.map(mapTipoTarea);
  }

  return {
    items,
    meta,
    filters,
    loading,
    searchTiposTareaActivos,
    fetchTiposTarea,
    createTipoTarea,
    updateTipoTarea,
    deleteTipoTarea,
  };
});
