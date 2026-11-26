import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';

// 1 fecha, 2 km, 3 horas, 4 lo que ocurra antes.
export type TipoPeriodicidadRegla = 1 | 2 | 3 | 4;

export interface MantenimientoRegla {
  id: number;
  planId: number;
  tipoTareaId: number;
  tipoTarea: { id: number; codigo: string; nombre: string };
  tipoPeriodicidadId: TipoPeriodicidadRegla;
  intervaloDias: number | null;
  intervaloKm: number | null;
  intervaloHoras: number | null;
  avisoAntelacionDias: number | null;
  avisoAntelacionKm: number | null;
  avisoAntelacionHoras: number | null;
  activa: boolean;
}

export interface MantenimientoPlan {
  id: number;
  nombre: string;
  activo: boolean;
  reglasCount: number;
  asignado: { categorias: number; subcategorias: number; elemsInventario: number };
  reglas?: MantenimientoRegla[]; // solo en el detalle
}

export interface MantenimientoPlanesFilters {
  nombre?: string;
  activo?: boolean;
}

// Formas crudas de los recursos del backend (ver GET /api/documentation).
interface ReglaResource {
  id: number;
  plan_id: number;
  tipo_tarea_id: number;
  tipo_tarea: { id: number; codigo: string; nombre: string };
  tipo_periodicidad_id: TipoPeriodicidadRegla;
  intervalo_dias: number | null;
  intervalo_km: number | null;
  intervalo_horas: number | string | null; // llega como string
  aviso_antelacion_dias: number | null;
  aviso_antelacion_km: number | null;
  aviso_antelacion_horas: number | string | null; // llega como string
  activa: boolean;
}

interface PlanResource {
  id: number;
  nombre: string;
  activo: boolean;
  reglas_count?: number;
  asignado?: { categorias: number; subcategorias: number; elems_inventario: number };
  reglas?: ReglaResource[];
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

function mapRegla(resource: ReglaResource): MantenimientoRegla {
  return {
    id: resource.id,
    planId: resource.plan_id,
    tipoTareaId: resource.tipo_tarea_id,
    tipoTarea: resource.tipo_tarea,
    tipoPeriodicidadId: resource.tipo_periodicidad_id,
    intervaloDias: toNumberOrNull(resource.intervalo_dias),
    intervaloKm: toNumberOrNull(resource.intervalo_km),
    intervaloHoras: toNumberOrNull(resource.intervalo_horas),
    avisoAntelacionDias: toNumberOrNull(resource.aviso_antelacion_dias),
    avisoAntelacionKm: toNumberOrNull(resource.aviso_antelacion_km),
    avisoAntelacionHoras: toNumberOrNull(resource.aviso_antelacion_horas),
    activa: Boolean(resource.activa),
  };
}

function mapPlan(resource: PlanResource): MantenimientoPlan {
  return {
    id: resource.id,
    nombre: resource.nombre,
    activo: Boolean(resource.activo),
    reglasCount: resource.reglas_count ?? resource.reglas?.length ?? 0,
    asignado: {
      categorias: resource.asignado?.categorias ?? 0,
      subcategorias: resource.asignado?.subcategorias ?? 0,
      elemsInventario: resource.asignado?.elems_inventario ?? 0,
    },
    ...(resource.reglas ? { reglas: resource.reglas.map(mapRegla) } : {}),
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

// Las reglas no van en el payload del plan.
export interface MantenimientoPlanPayload {
  nombre: string;
  activo: boolean;
}

// Los intervalos/avisos que no aplican al tipo de periodicidad se envían como null.
// `plan_id` solo se envía en el alta.
export interface MantenimientoReglaPayload {
  plan_id?: number;
  tipo_tarea_id: number;
  tipo_periodicidad_id: TipoPeriodicidadRegla;
  intervalo_dias: number | null;
  intervalo_km: number | null;
  intervalo_horas: number | null;
  aviso_antelacion_dias: number | null;
  aviso_antelacion_km: number | null;
  aviso_antelacion_horas: number | null;
  activa: boolean;
}

export const useMantenimientoPlanesStore = defineStore('mantenimientoPlanes', () => {
  const items = ref<MantenimientoPlan[]>([]);
  const meta = ref<PaginationMeta>({
    currentPage: 1,
    lastPage: 1,
    perPage: 15,
    total: 0,
  });
  const loading = ref(false);
  const filters = ref<MantenimientoPlanesFilters>({});

  async function fetchPlanes(page = 1, perPage = 15, newFilters: MantenimientoPlanesFilters = {}) {
    loading.value = true;
    filters.value = newFilters;
    try {
      const response = await api.get<{
        data: { items: PlanResource[]; meta: RawPaginationMeta };
      }>('/mantenimiento-planes', {
        params: {
          page,
          per_page: perPage,
          ...(newFilters.nombre ? { nombre: newFilters.nombre } : {}),
          ...(newFilters.activo !== undefined ? { activo: newFilters.activo } : {}),
        },
      });
      items.value = response.data.data.items.map(mapPlan);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      loading.value = false;
    }
  }

  // Opciones para selectores externos (p. ej. el formulario de vehículos): planes activos,
  // sin tocar items/meta/filters del listado de administración.
  async function searchPlanesActivos(
    nombre = '',
    perPage = 20,
  ): Promise<{ id: number; nombre: string }[]> {
    const response = await api.get<{ data: { items: PlanResource[] } }>('/mantenimiento-planes', {
      params: {
        page: 1,
        per_page: perPage,
        activo: true,
        ...(nombre.trim() ? { nombre: nombre.trim() } : {}),
      },
    });
    return response.data.data.items.map((p) => ({ id: p.id, nombre: p.nombre }));
  }

  // Detalle del plan, con sus reglas.
  async function fetchPlan(id: number): Promise<MantenimientoPlan> {
    const response = await api.get<{ data: PlanResource }>(`/mantenimiento-planes/${id}`);
    return mapPlan(response.data.data);
  }

  async function createPlan(payload: MantenimientoPlanPayload): Promise<MantenimientoPlan> {
    const response = await api.post<{ data: PlanResource }>('/mantenimiento-planes', payload);
    return mapPlan(response.data.data);
  }

  async function updatePlan(id: number, payload: MantenimientoPlanPayload) {
    await api.put(`/mantenimiento-planes/${id}`, payload);
  }

  async function deletePlan(id: number) {
    await api.delete(`/mantenimiento-planes/${id}`);
    await fetchPlanes(meta.value.currentPage, meta.value.perPage, filters.value);
  }

  // Las reglas se gestionan desde el detalle del plan, que recarga con fetchPlan(id).
  async function createRegla(payload: MantenimientoReglaPayload) {
    await api.post('/mantenimiento-reglas', payload);
  }

  async function updateRegla(id: number, payload: MantenimientoReglaPayload) {
    await api.put(`/mantenimiento-reglas/${id}`, payload);
  }

  async function deleteRegla(id: number) {
    await api.delete(`/mantenimiento-reglas/${id}`);
  }

  return {
    items,
    meta,
    filters,
    loading,
    createRegla,
    updateRegla,
    deleteRegla,
    fetchPlanes,
    searchPlanesActivos,
    fetchPlan,
    createPlan,
    updatePlan,
    deletePlan,
  };
});
