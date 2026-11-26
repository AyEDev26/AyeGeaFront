import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';

export interface ItvPlanTramo {
  id?: number; // solo en tramos ya guardados; no se envía
  antiguedadDesdeMeses: number; // el primero es 0; el resto = hasta del anterior
  antiguedadHastaMeses: number | null; // excluido; null solo en el último («en adelante»)
  frecuenciaMeses: number; // ≥ 1
}

export interface ItvPlan {
  id: number;
  nombre: string;
  categoriaItv: string | null;
  norma: string | null;
  vigenteDesde: string | null; // YYYY-MM-DD
  vigenteHasta: string | null; // YYYY-MM-DD
  avisoAntelacionDias: number | null; // 0–365
  activo: boolean;
  elemsInventarioCount: number;
  periodicidades: ItvPlanTramo[]; // ordenados por antigüedad (vacío si el listado no los trae)
  tramosCount: number; // nº de tramos, también disponible en el listado
}

export interface ItvPlanesFilters {
  buscar?: string;
  activo?: boolean;
  vigenteEn?: string; // YYYY-MM-DD
}

// Formas crudas de los recursos del backend (ver GET /api/documentation).
interface TramoResource {
  id: number;
  antiguedad_desde_meses: number | string;
  antiguedad_hasta_meses: number | string | null;
  frecuencia_meses: number | string;
}

interface PlanResource {
  id: number;
  nombre: string;
  categoria_itv: string | null;
  norma: string | null;
  vigente_desde: string | null;
  vigente_hasta: string | null;
  aviso_antelacion_dias: number | string | null;
  activo: boolean;
  elems_inventario_count?: number;
  periodicidades?: TramoResource[];
  periodicidades_count?: number;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

// Payload de alta y edición (igual a la API). Los opcionales vacíos van como null;
// los tramos no llevan `id`: la API reemplaza todos los tramos.
export interface ItvPlanTramoPayload {
  antiguedad_desde_meses: number;
  antiguedad_hasta_meses: number | null;
  frecuencia_meses: number;
}

export interface ItvPlanPayload {
  nombre: string;
  categoria_itv: string | null;
  norma: string | null;
  vigente_desde: string | null;
  vigente_hasta: string | null;
  aviso_antelacion_dias: number | null;
  activo: boolean;
  periodicidades: ItvPlanTramoPayload[];
}

function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function mapTramo(resource: TramoResource): ItvPlanTramo {
  return {
    id: resource.id,
    antiguedadDesdeMeses: Number(resource.antiguedad_desde_meses),
    antiguedadHastaMeses: toNumberOrNull(resource.antiguedad_hasta_meses),
    frecuenciaMeses: Number(resource.frecuencia_meses),
  };
}

function mapPlan(resource: PlanResource): ItvPlan {
  const periodicidades = (resource.periodicidades ?? [])
    .map(mapTramo)
    .sort((a, b) => a.antiguedadDesdeMeses - b.antiguedadDesdeMeses);
  return {
    id: resource.id,
    nombre: resource.nombre,
    categoriaItv: resource.categoria_itv ?? null,
    norma: resource.norma ?? null,
    vigenteDesde: resource.vigente_desde ?? null,
    vigenteHasta: resource.vigente_hasta ?? null,
    avisoAntelacionDias: toNumberOrNull(resource.aviso_antelacion_dias),
    activo: Boolean(resource.activo),
    elemsInventarioCount: resource.elems_inventario_count ?? 0,
    periodicidades,
    // En el listado puede llegar solo el contador de tramos.
    tramosCount: resource.periodicidades_count ?? periodicidades.length,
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

export const useItvPlanesStore = defineStore('itvPlanes', () => {
  const items = ref<ItvPlan[]>([]);
  const meta = ref<PaginationMeta>({
    currentPage: 1,
    lastPage: 1,
    perPage: 15,
    total: 0,
  });
  const loading = ref(false);
  const filters = ref<ItvPlanesFilters>({});

  async function fetchPlanes(page = 1, perPage = 15, newFilters: ItvPlanesFilters = {}) {
    loading.value = true;
    filters.value = newFilters;
    try {
      const response = await api.get<{
        data: { items: PlanResource[]; meta: RawPaginationMeta };
      }>('/itv-planes', {
        params: {
          page,
          per_page: perPage,
          ...(newFilters.buscar ? { buscar: newFilters.buscar } : {}),
          ...(newFilters.activo !== undefined ? { activo: newFilters.activo } : {}),
          ...(newFilters.vigenteEn ? { vigente_en: newFilters.vigenteEn } : {}),
        },
      });
      items.value = response.data.data.items.map(mapPlan);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      loading.value = false;
    }
  }

  // Detalle del plan, con sus tramos.
  // Opciones para selectores externos (p. ej. el formulario de vehículos): planes activos,
  // sin tocar items/meta/filters del listado de administración.
  async function searchPlanesActivos(
    buscar = '',
    perPage = 20,
  ): Promise<{ id: number; nombre: string }[]> {
    const response = await api.get<{ data: { items: PlanResource[] } }>('/itv-planes', {
      params: {
        page: 1,
        per_page: perPage,
        activo: true,
        ...(buscar.trim() ? { buscar: buscar.trim() } : {}),
      },
    });
    return response.data.data.items.map((p) => ({ id: p.id, nombre: p.nombre }));
  }

  async function fetchPlan(id: number): Promise<ItvPlan> {
    const response = await api.get<{ data: PlanResource }>(`/itv-planes/${id}`);
    return mapPlan(response.data.data);
  }

  async function createPlan(payload: ItvPlanPayload): Promise<ItvPlan> {
    const response = await api.post<{ data: PlanResource }>('/itv-planes', payload);
    return mapPlan(response.data.data);
  }

  async function updatePlan(id: number, payload: ItvPlanPayload) {
    await api.put(`/itv-planes/${id}`, payload);
  }

  async function deletePlan(id: number) {
    await api.delete(`/itv-planes/${id}`);
    await fetchPlanes(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  return {
    items,
    meta,
    filters,
    loading,
    fetchPlanes,
    searchPlanesActivos,
    fetchPlan,
    createPlan,
    updatePlan,
    deletePlan,
  };
});
