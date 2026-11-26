import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';
import type { ProgramacionOrigen } from '@/stores/mantenimientoProgramaciones';

export const INTERVENCION_RESULTADO = { FAVORABLE: 1, DESFAVORABLE: 2 } as const;

export type IntervencionResultadoId = 1 | 2;

interface IdCodigoNombre {
  id: number;
  codigo: string;
  nombre: string;
}

export interface Intervencion {
  id: number;
  elemInventarioId: number;
  programacionId: number | null;
  programacion: { id: number; origen: ProgramacionOrigen } | null;
  tipoTareaId: number;
  tipoTarea: IdCodigoNombre;
  fecha: string; // 'YYYY-MM-DD HH:mm:ss'
  km: number | null;
  horas: string | null;
  coste: string | null;
  resultadoId: IntervencionResultadoId | null; // solo ITV
  resultado: IdCodigoNombre | null;
  validaHasta: string | null; // 'YYYY-MM-DD'
  notas: string | null;
}

export interface IntervencionForm {
  programacionId: number | null;
  tipoTareaId: number | null;
  fecha: string; // 'YYYY-MM-DD HH:mm'
  km: number | null;
  horas: number | null;
  coste: number | null;
  resultadoId: IntervencionResultadoId | null;
  validaHasta: string | null;
  notas: string;
}

export interface IntervencionesFilters {
  elemInventarioId: number;
  tipoTareaId?: number;
  resultadoId?: number;
  fechaDesde?: string; // YYYY-MM-DD (inclusiva)
  fechaHasta?: string; // YYYY-MM-DD (inclusiva)
  page?: number;
  perPage?: number;
}

// Forma cruda del MantenimientoIntervencionResource del backend.
interface IntervencionResource {
  id: number;
  elem_inventario_id: number;
  programacion_id?: number | null;
  programacion?: { id: number; origen: ProgramacionOrigen } | null;
  tipo_tarea_id: number;
  tipo_tarea: IdCodigoNombre;
  fecha: string;
  km?: number | string | null;
  horas?: string | number | null;
  coste?: string | number | null;
  resultado_id?: IntervencionResultadoId | null;
  resultado?: IdCodigoNombre | null;
  valida_hasta?: string | null;
  notas?: string | null;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function toNumberOrNull(value: string | number | null | undefined): number | null {
  return value == null || value === '' ? null : Number(value);
}

function toStringOrNull(value: string | number | null | undefined): string | null {
  return value == null || value === '' ? null : String(value);
}

function mapIntervencion(r: IntervencionResource): Intervencion {
  return {
    id: r.id,
    elemInventarioId: r.elem_inventario_id,
    programacionId: r.programacion_id ?? null,
    programacion: r.programacion ?? null,
    tipoTareaId: r.tipo_tarea_id,
    tipoTarea: r.tipo_tarea,
    fecha: r.fecha,
    km: toNumberOrNull(r.km),
    horas: toStringOrNull(r.horas),
    coste: toStringOrNull(r.coste),
    resultadoId: r.resultado_id ?? null,
    resultado: r.resultado ?? null,
    validaHasta: r.valida_hasta ?? null,
    notas: r.notas ?? null,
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

// Vacíos como null (nunca string vacío). `elem_inventario_id` solo en el alta.
function toPayload(form: IntervencionForm, elemInventarioId?: number) {
  return {
    ...(elemInventarioId != null ? { elem_inventario_id: elemInventarioId } : {}),
    programacion_id: form.programacionId,
    tipo_tarea_id: form.tipoTareaId,
    fecha: form.fecha,
    km: form.km,
    horas: form.horas,
    coste: form.coste,
    resultado_id: form.resultadoId,
    valida_hasta: form.validaHasta || null,
    notas: form.notas?.trim() || null,
  };
}

// Convierte una intervención cargada en el formulario de edición.
export function intervencionToForm(i: Intervencion): IntervencionForm {
  return {
    programacionId: i.programacionId,
    tipoTareaId: i.tipoTareaId,
    fecha: i.fecha.slice(0, 16),
    km: i.km,
    horas: toNumberOrNull(i.horas),
    coste: toNumberOrNull(i.coste),
    resultadoId: i.resultadoId,
    validaHasta: i.validaHasta,
    notas: i.notas ?? '',
  };
}

export const useMantenimientoIntervencionesStore = defineStore(
  'mantenimientoIntervenciones',
  () => {
    const items = ref<Intervencion[]>([]);
    const meta = ref<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
    const loading = ref(false);

    async function fetchIntervenciones(filters: IntervencionesFilters) {
      loading.value = true;
      try {
        const response = await api.get<{
          data: { items: IntervencionResource[]; meta: RawPaginationMeta };
        }>('/mantenimiento-intervenciones', {
          params: {
            elem_inventario_id: filters.elemInventarioId,
            ...(filters.tipoTareaId != null ? { tipo_tarea_id: filters.tipoTareaId } : {}),
            ...(filters.resultadoId != null ? { resultado_id: filters.resultadoId } : {}),
            ...(filters.fechaDesde ? { fecha_desde: filters.fechaDesde } : {}),
            ...(filters.fechaHasta ? { fecha_hasta: filters.fechaHasta } : {}),
            ...(filters.page ? { page: filters.page } : {}),
            ...(filters.perPage ? { per_page: Math.min(filters.perPage, 100) } : {}),
          },
        });
        items.value = response.data.data.items.map(mapIntervencion);
        meta.value = mapMeta(response.data.data.meta);
      } finally {
        loading.value = false;
      }
    }

    async function createIntervencion(elemInventarioId: number, form: IntervencionForm) {
      await api.post('/mantenimiento-intervenciones', toPayload(form, elemInventarioId));
    }

    async function updateIntervencion(id: number, form: IntervencionForm) {
      await api.put(`/mantenimiento-intervenciones/${id}`, toPayload(form));
    }

    async function deleteIntervencion(id: number) {
      await api.delete(`/mantenimiento-intervenciones/${id}`);
    }

    return {
      items,
      meta,
      loading,
      fetchIntervenciones,
      createIntervencion,
      updateIntervencion,
      deleteIntervencion,
    };
  },
);
