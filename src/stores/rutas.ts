import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';

interface IdName {
  id: number;
  name: string;
}

export interface RutaConsumo {
  id: number;
  fecha: string;
  kms: number;
  litros: string;
}

export interface Ruta {
  id: number;
  elemInventarioId: number;
  conductorId: number;
  conductor: IdName | null;
  fechaInicio: string; // 'YYYY-MM-DD HH:mm:ss'
  fechaFinal: string | null;
  lugarInicio: string | null; // máx. 100
  lugarFinal: string | null; // máx. 100
  tipoFuncionamientoId: number | null; // elem_inventario.tipo_funcionamiento_id (1 km, 2 horas; null → km)
  kmsHorasInicio: number;
  kmsHorasFinal: number | null;
  kmsHorasRecorridos: number | null; // calculado (solo lectura)
  terminada: boolean; // calculado (solo lectura)
  litrosTotal: string | null; // calculado (solo lectura)
  consumos: RutaConsumo[]; // solo lectura
  peaje: number | null;
  usoPrivado: boolean;
  limpieza: boolean;
  hombreCaido: boolean;
  hombreCaidoId: number | null;
  dispositivoHombreCaido: { id: number; nombre: string } | null;
  observaciones: string | null; // máx. 255
}

export interface RutaForm {
  conductorId: number | null;
  fechaInicio: string;
  fechaFinal: string | null;
  lugarInicio: string | null;
  lugarFinal: string | null;
  kmsHorasInicio: number | null;
  kmsHorasFinal: number | null;
  peaje: number | null;
  usoPrivado: boolean;
  limpieza: boolean;
  hombreCaido: boolean;
  hombreCaidoId: number | null;
  observaciones: string | null;
}

export interface RutaTerminarForm {
  fechaFinal: string;
  kmsHorasFinal: number | null;
}

export interface ConsumoForm {
  fecha: string; // 'YYYY-MM-DD HH:mm:ss'
  kms: number | null; // lectura al repostar (km u horas según el vehículo; campo de la API: kms)
  litros: number | null;
}

export type RutasOrden = 'fecha_inicio' | 'fecha_final' | 'kms_horas_inicio' | 'kms_horas_final';

export interface RutasFilters {
  elemInventarioId: number;
  terminada?: boolean; // undefined = todas
  fechaDesde?: string; // YYYY-MM-DD
  fechaHasta?: string; // YYYY-MM-DD
  orden?: RutasOrden;
  direccion?: 'asc' | 'desc';
  page: number;
  perPage: number;
}

// Forma cruda del RutaResource del backend.
interface RutaResource {
  id: number;
  elem_inventario_id: number;
  conductor_id: number;
  conductor?: IdName | null;
  fecha_inicio: string;
  fecha_final: string | null;
  lugar_inicio: string | null;
  lugar_final: string | null;
  elem_inventario?: { id: number; nombre?: string; tipo_funcionamiento_id?: number | null } | null;
  kms_horas_inicio: number | string;
  kms_horas_final: number | string | null;
  kms_horas_recorridos?: number | string | null;
  terminada?: boolean;
  litros_total?: string | number | null;
  consumos?: { id: number; fecha: string; kms: number | string; litros: string | number }[] | null;
  peaje: string | number | null;
  uso_privado: boolean;
  limpieza: boolean;
  hombre_caido: boolean;
  hombre_caido_id: number | null;
  dispositivo_hombre_caido?: { id: number; nombre: string } | null;
  observaciones: string | null;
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

function mapRuta(r: RutaResource): Ruta {
  return {
    id: r.id,
    elemInventarioId: r.elem_inventario_id,
    conductorId: r.conductor_id,
    conductor: r.conductor ?? null,
    fechaInicio: r.fecha_inicio,
    fechaFinal: r.fecha_final ?? null,
    lugarInicio: r.lugar_inicio ?? null,
    lugarFinal: r.lugar_final ?? null,
    tipoFuncionamientoId: r.elem_inventario?.tipo_funcionamiento_id ?? null,
    kmsHorasInicio: Number(r.kms_horas_inicio),
    kmsHorasFinal: toNumberOrNull(r.kms_horas_final),
    kmsHorasRecorridos: toNumberOrNull(r.kms_horas_recorridos),
    terminada: r.terminada ?? r.fecha_final != null,
    litrosTotal: r.litros_total != null ? String(r.litros_total) : null,
    consumos: (r.consumos ?? []).map((c) => ({
      id: c.id,
      fecha: c.fecha,
      kms: Number(c.kms),
      litros: String(c.litros),
    })),
    peaje: toNumberOrNull(r.peaje),
    usoPrivado: !!r.uso_privado,
    limpieza: !!r.limpieza,
    hombreCaido: !!r.hombre_caido,
    hombreCaidoId: r.hombre_caido_id ?? null,
    dispositivoHombreCaido: r.dispositivo_hombre_caido ?? null,
    observaciones: r.observaciones ?? null,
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

// Vacíos como null (nunca string vacío). `hombre_caido` solo es true con dispositivo;
// si no, se envía false y `hombre_caido_id: null` (regla de la API).
function toPayload(elemInventarioId: number, form: RutaForm) {
  const hombreCaido = form.hombreCaido && form.hombreCaidoId != null;
  return {
    elem_inventario_id: elemInventarioId,
    conductor_id: form.conductorId,
    fecha_inicio: form.fechaInicio,
    fecha_final: form.fechaFinal || null,
    lugar_inicio: form.lugarInicio?.trim() || null,
    lugar_final: form.lugarFinal?.trim() || null,
    kms_horas_inicio: form.kmsHorasInicio,
    kms_horas_final: form.kmsHorasFinal,
    peaje: form.peaje,
    uso_privado: form.usoPrivado,
    limpieza: form.limpieza,
    hombre_caido: hombreCaido,
    hombre_caido_id: hombreCaido ? form.hombreCaidoId : null,
    observaciones: form.observaciones?.trim() || null,
  };
}

// Convierte una ruta cargada en el formulario de edición (también base de «terminar»).
export function rutaToForm(ruta: Ruta): RutaForm {
  return {
    conductorId: ruta.conductorId,
    fechaInicio: ruta.fechaInicio,
    fechaFinal: ruta.fechaFinal,
    lugarInicio: ruta.lugarInicio,
    lugarFinal: ruta.lugarFinal,
    kmsHorasInicio: ruta.kmsHorasInicio,
    kmsHorasFinal: ruta.kmsHorasFinal,
    peaje: ruta.peaje,
    usoPrivado: ruta.usoPrivado,
    limpieza: ruta.limpieza,
    hombreCaido: ruta.hombreCaido,
    hombreCaidoId: ruta.hombreCaidoId,
    observaciones: ruta.observaciones,
  };
}

// Convierte un repostaje cargado en el formulario de edición.
export function consumoToForm(consumo: RutaConsumo): ConsumoForm {
  return {
    fecha: consumo.fecha,
    kms: consumo.kms,
    litros: toNumberOrNull(consumo.litros),
  };
}

export const useRutasStore = defineStore('rutas', () => {
  const items = ref<Ruta[]>([]);
  const meta = ref<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
  const loading = ref(false);

  async function fetchRutas(filters: RutasFilters) {
    loading.value = true;
    try {
      const response = await api.get<{
        data: { items: RutaResource[]; meta: RawPaginationMeta };
      }>('/rutas', {
        params: {
          elem_inventario_id: filters.elemInventarioId,
          ...(filters.terminada != null ? { terminada: filters.terminada } : {}),
          ...(filters.fechaDesde ? { fecha_desde: filters.fechaDesde } : {}),
          ...(filters.fechaHasta ? { fecha_hasta: filters.fechaHasta } : {}),
          ...(filters.orden ? { orden: filters.orden } : {}),
          ...(filters.direccion ? { direccion: filters.direccion } : {}),
          page: filters.page,
          per_page: filters.perPage,
        },
      });
      items.value = response.data.data.items.map(mapRuta);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      loading.value = false;
    }
  }

  // Última ruta terminada del vehículo (mayor inicio), sin tocar `items` del listado.
  async function fetchUltimaRutaTerminada(elemInventarioId: number): Promise<Ruta | null> {
    const response = await api.get<{ data: { items: RutaResource[] } }>('/rutas', {
      params: {
        elem_inventario_id: elemInventarioId,
        terminada: true,
        orden: 'fecha_inicio',
        direccion: 'desc',
        page: 1,
        per_page: 1,
      },
    });
    const first = response.data.data.items[0];
    return first ? mapRuta(first) : null;
  }

  // Detalle (incluye `consumos`); también para recargar antes de editar/terminar.
  async function fetchRuta(id: number): Promise<Ruta> {
    const response = await api.get<{ data: RutaResource }>(`/rutas/${id}`);
    return mapRuta(response.data.data);
  }

  async function createRuta(elemInventarioId: number, form: RutaForm) {
    await api.post('/rutas', toPayload(elemInventarioId, form));
  }

  async function updateRuta(id: number, elemInventarioId: number, form: RutaForm) {
    await api.put(`/rutas/${id}`, toPayload(elemInventarioId, form));
  }

  // PUT con la ruta completa (mapeada desde el dato recién cargado) + kms_horas_final y fecha_final.
  async function terminarRuta(ruta: Ruta, form: RutaTerminarForm) {
    await updateRuta(ruta.id, ruta.elemInventarioId, {
      ...rutaToForm(ruta),
      fechaFinal: form.fechaFinal,
      kmsHorasFinal: form.kmsHorasFinal,
    });
  }

  // Sin `ruta_id`: la API no lo admite al actualizar un repostaje.
  async function updateConsumo(id: number, form: ConsumoForm) {
    await api.put(`/consumos/${id}`, {
      fecha: form.fecha,
      kms: form.kms,
      litros: form.litros,
    });
  }

  async function deleteRuta(id: number) {
    await api.delete(`/rutas/${id}`);
  }

  return {
    items,
    meta,
    loading,
    fetchRutas,
    fetchRuta,
    fetchUltimaRutaTerminada,
    createRuta,
    updateRuta,
    terminarRuta,
    updateConsumo,
    deleteRuta,
  };
});
