import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';

export type ProgramacionOrigen = 'PLAN' | 'ITV' | 'MANUAL';

export const PROGRAMACION_ORIGEN = {
  PLAN: 'PLAN',
  ITV: 'ITV',
  MANUAL: 'MANUAL',
} as const;

export const PROGRAMACION_ESTADO = {
  AL_DIA: 1,
  PROXIMO: 2,
  VENCIDO: 3,
  COMPLETADA: 4,
  SUSPENDIDA: 5,
} as const;

export type ProgramacionEstadoId = 1 | 2 | 3 | 4 | 5;

// Código del tipo de tarea ITV: la API no lo admite en programaciones manuales.
export const TIPO_TAREA_ITV_CODIGO = 'ITV';

interface IdCodigoNombre {
  id: number;
  codigo: string;
  nombre: string;
}

export interface ProgramacionElemInventario {
  id: number;
  nombre: string;
  tipoElementoInventarioId: number;
}

export interface Programacion {
  id: number;
  elemInventarioId: number;
  elemInventario: ProgramacionElemInventario | null;
  origen: ProgramacionOrigen;
  reglaId: number | null;
  itvPlanId: number | null;
  tipoTareaId: number | null;
  tipoTarea: IdCodigoNombre | null;
  descripcion: string | null;
  ultimaFecha: string | null; // 'YYYY-MM-DD HH:mm:ss'
  ultimoKm: number | null;
  ultimasHoras: string | null;
  proximaFecha: string | null; // 'YYYY-MM-DD'
  proximoKm: number | null;
  proximasHoras: string | null;
  avisoDias: number | null;
  avisoKm: number | null;
  avisoHoras: string | null;
  estadoId: ProgramacionEstadoId;
  estado: IdCodigoNombre;
  activa: boolean;
  fechaDesactivacion: string | null;
  motivoDesactivacion: string | null;
  diasRestantes: number | null;
  kmsRestantes: number | null;
  horasRestantes: number | null;
}

export interface ProgramacionForm {
  tipoTareaId: number | null;
  descripcion: string;
  proximaFecha: string | null;
  proximoKm: number | null;
  proximasHoras: number | null;
  avisoDias: number | null;
  avisoKm: number | null;
  avisoHoras: number | null;
}

export interface ProgramacionesFilters {
  elemInventarioId?: number;
  delegacionId?: number;
  estadoIds?: number[];
  origen?: ProgramacionOrigen;
  activa?: boolean; // por defecto true (igual que el backend)
  page?: number;
  perPage?: number;
}

// Forma cruda del MantenimientoProgramacionResource del backend.
interface ProgramacionResource {
  id: number;
  elem_inventario_id: number;
  elem_inventario?: {
    id: number;
    nombre: string;
    tipo_elemento_inventario_id: number;
  } | null;
  origen: ProgramacionOrigen;
  regla_id?: number | null;
  itv_plan_id?: number | null;
  tipo_tarea_id?: number | null;
  tipo_tarea?: IdCodigoNombre | null;
  descripcion?: string | null;
  ultima_fecha?: string | null;
  ultimo_km?: number | string | null;
  ultimas_horas?: string | number | null;
  proxima_fecha?: string | null;
  proximo_km?: number | string | null;
  proximas_horas?: string | number | null;
  aviso_dias?: number | string | null;
  aviso_km?: number | string | null;
  aviso_horas?: string | number | null;
  estado_id: ProgramacionEstadoId;
  estado: IdCodigoNombre;
  activa: boolean;
  fecha_desactivacion?: string | null;
  motivo_desactivacion?: string | null;
  dias_restantes?: number | string | null;
  kms_restantes?: number | string | null;
  horas_restantes?: number | string | null;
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

function mapProgramacion(r: ProgramacionResource): Programacion {
  return {
    id: r.id,
    elemInventarioId: r.elem_inventario_id,
    elemInventario: r.elem_inventario
      ? {
          id: r.elem_inventario.id,
          nombre: r.elem_inventario.nombre,
          tipoElementoInventarioId: r.elem_inventario.tipo_elemento_inventario_id,
        }
      : null,
    origen: r.origen,
    reglaId: r.regla_id ?? null,
    itvPlanId: r.itv_plan_id ?? null,
    tipoTareaId: r.tipo_tarea_id ?? null,
    tipoTarea: r.tipo_tarea ?? null,
    descripcion: r.descripcion ?? null,
    ultimaFecha: r.ultima_fecha ?? null,
    ultimoKm: toNumberOrNull(r.ultimo_km),
    ultimasHoras: toStringOrNull(r.ultimas_horas),
    proximaFecha: r.proxima_fecha ?? null,
    proximoKm: toNumberOrNull(r.proximo_km),
    proximasHoras: toStringOrNull(r.proximas_horas),
    avisoDias: toNumberOrNull(r.aviso_dias),
    avisoKm: toNumberOrNull(r.aviso_km),
    avisoHoras: toStringOrNull(r.aviso_horas),
    estadoId: r.estado_id,
    estado: r.estado,
    activa: !!r.activa,
    fechaDesactivacion: r.fecha_desactivacion ?? null,
    motivoDesactivacion: r.motivo_desactivacion ?? null,
    diasRestantes: toNumberOrNull(r.dias_restantes),
    kmsRestantes: toNumberOrNull(r.kms_restantes),
    horasRestantes: toNumberOrNull(r.horas_restantes),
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
function toPayload(form: ProgramacionForm, elemInventarioId?: number) {
  return {
    ...(elemInventarioId != null ? { elem_inventario_id: elemInventarioId } : {}),
    tipo_tarea_id: form.tipoTareaId,
    descripcion: form.descripcion?.trim() || null,
    proxima_fecha: form.proximaFecha || null,
    proximo_km: form.proximoKm,
    proximas_horas: form.proximasHoras,
    aviso_dias: form.avisoDias,
    aviso_km: form.avisoKm,
    aviso_horas: form.avisoHoras,
  };
}

// Convierte una programación cargada en el formulario de edición.
export function programacionToForm(p: Programacion): ProgramacionForm {
  return {
    tipoTareaId: p.tipoTareaId,
    descripcion: p.descripcion ?? '',
    proximaFecha: p.proximaFecha,
    proximoKm: p.proximoKm,
    proximasHoras: toNumberOrNull(p.proximasHoras),
    avisoDias: p.avisoDias,
    avisoKm: p.avisoKm,
    avisoHoras: toNumberOrNull(p.avisoHoras),
  };
}

// Solo envía elem_inventario_id / delegacion_id si vienen informados.
function buildListParams(filters: ProgramacionesFilters) {
  return {
    ...(filters.elemInventarioId != null ? { elem_inventario_id: filters.elemInventarioId } : {}),
    ...(filters.delegacionId != null ? { delegacion_id: filters.delegacionId } : {}),
    ...(filters.estadoIds?.length ? { estado_id: filters.estadoIds } : {}),
    ...(filters.origen ? { origen: filters.origen } : {}),
    ...(filters.activa != null ? { activa: filters.activa } : {}),
    ...(filters.page ? { page: filters.page } : {}),
    ...(filters.perPage ? { per_page: Math.min(filters.perPage, 100) } : {}),
  };
}

export const useMantenimientoProgramacionesStore = defineStore(
  'mantenimientoProgramaciones',
  () => {
    const items = ref<Programacion[]>([]);
    const meta = ref<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
    const loading = ref(false);

    async function fetchProgramaciones(filters: ProgramacionesFilters) {
      loading.value = true;
      try {
        const response = await api.get<{
          data: { items: ProgramacionResource[]; meta: RawPaginationMeta };
        }>('/mantenimiento-programaciones', {
          params: buildListParams(filters),
        });
        items.value = response.data.data.items.map(mapProgramacion);
        meta.value = mapMeta(response.data.data.meta);
      } finally {
        loading.value = false;
      }
    }

    // Listado sin estado: no toca `items` / `meta` (dashboard global, SPEC 66).
    async function listProgramaciones(
      filters: ProgramacionesFilters,
    ): Promise<{ items: Programacion[]; meta: PaginationMeta }> {
      const response = await api.get<{
        data: { items: ProgramacionResource[]; meta: RawPaginationMeta };
      }>('/mantenimiento-programaciones', { params: buildListParams(filters) });
      return {
        items: response.data.data.items.map(mapProgramacion),
        meta: mapMeta(response.data.data.meta),
      };
    }

    // Carga todas las páginas sin tocar `items` / `meta` (dashboard de programaciones).
    // Página 1 con per_page=100 y el resto en paralelo; orden del backend y
    // deduplicado por id. Si falla cualquier página, rechaza (sin datos parciales).
    async function listAllProgramaciones(
      filters: Omit<ProgramacionesFilters, 'page' | 'perPage'>,
    ): Promise<Programacion[]> {
      const first = await listProgramaciones({ ...filters, page: 1, perPage: 100 });
      const rest = await Promise.all(
        Array.from({ length: Math.max(first.meta.lastPage - 1, 0) }, (_, i) =>
          listProgramaciones({ ...filters, page: i + 2, perPage: 100 }),
        ),
      );
      const seen = new Set<number>();
      const all: Programacion[] = [];
      for (const page of [first, ...rest]) {
        for (const row of page.items) {
          if (seen.has(row.id)) continue;
          seen.add(row.id);
          all.push(row);
        }
      }
      return all;
    }

    // Listado ligero sin tocar `items` (p. ej. selector del diálogo de intervención).
    async function fetchProgramacionesActivas(elemInventarioId: number): Promise<Programacion[]> {
      const response = await api.get<{ data: { items: ProgramacionResource[] } }>(
        '/mantenimiento-programaciones',
        {
          params: {
            elem_inventario_id: elemInventarioId,
            activa: true,
            per_page: 100,
          },
        },
      );
      return response.data.data.items.map(mapProgramacion);
    }

    async function createProgramacion(elemInventarioId: number, form: ProgramacionForm) {
      await api.post('/mantenimiento-programaciones', toPayload(form, elemInventarioId));
    }

    async function updateProgramacion(id: number, form: ProgramacionForm) {
      await api.put(`/mantenimiento-programaciones/${id}`, toPayload(form));
    }

    async function deleteProgramacion(id: number) {
      await api.delete(`/mantenimiento-programaciones/${id}`);
    }

    return {
      items,
      meta,
      loading,
      fetchProgramaciones,
      listProgramaciones,
      listAllProgramaciones,
      fetchProgramacionesActivas,
      createProgramacion,
      updateProgramacion,
      deleteProgramacion,
    };
  },
);
