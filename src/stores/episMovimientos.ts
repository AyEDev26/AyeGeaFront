import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';
import { useLocaleStore } from '@/stores/locale';
import { createAllCache } from '@/utils/all-cache';
import { toUtcDateTime } from '@/utils/date';

export interface EpiMovimientoTipo {
  id: number;
  codigo: string;
  nombre: string;
  signo: 1 | -1;
  manual: boolean;
}

export interface EpiMovimiento {
  id: number;
  tipo: { id: number; codigo: string; nombre: string; signo: 1 | -1 };
  epi: { id: number; nombre: string; referencia: string | null };
  almacen: { id: number; nombre: string };
  cantidad: number; // siempre positiva
  fecha: string;
  precioUnitario: number | null; // la API lo devuelve como string
  importe: number | null;
  pedido: { id: number; codigo: string; lineaId: number } | null;
  usuario: { id: number; name: string } | null; // quien recibe el EPI
  registradoPor: { id: number; name: string } | null;
  comentario: string | null;
  eliminable: boolean;
}

export interface EpiEntradaForm {
  tipoId: number | null;
  epiId: number | null;
  almacenId: number | null;
  cantidad: number | null;
  fecha: string; // YYYY-MM-DDTHH:mm en hora local
  precioUnitario: number | null;
  comentario: string | null;
}

export interface EpiSalidaForm {
  tipoId: number | null;
  epiId: number | null;
  almacenId: number | null;
  cantidad: number | null;
  fecha: string; // YYYY-MM-DDTHH:mm en hora local
  usuarioId: number | null; // solo en la entrega para uso
  comentario: string | null;
}

export interface EpisMovimientosFilters {
  sentido?: 'entrada' | 'salida';
  tipoId?: number;
  elemInventarioId?: number;
  almacenId?: number;
  usuarioId?: number;
  pedidoId?: number;
  fechaDesde?: string;
  fechaHasta?: string;
}

// Forma cruda del EpiMovimientoResource del backend.
interface EpiMovimientoResource {
  id: number;
  tipo: EpiMovimiento['tipo'];
  elem_inventario: { id: number; nombre: string; referencia?: string | null };
  almacen: { id: number; nombre: string };
  cantidad: number;
  fecha: string;
  precio_unitario?: string | number | null;
  importe?: string | number | null;
  pedido?: { id: number; codigo: string; linea_id: number } | null;
  usuario?: { id: number; name: string } | null;
  registrado_por?: { id: number; name: string } | null;
  comentario?: string | null;
  eliminable: boolean;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

// Number(null) daría 0: un movimiento sin precio debe seguir sin precio.
function toNumberOrNull(value: string | number | null | undefined): number | null {
  return value == null || value === '' ? null : Number(value);
}

function mapMovimiento(r: EpiMovimientoResource): EpiMovimiento {
  return {
    id: r.id,
    tipo: r.tipo,
    epi: {
      id: r.elem_inventario.id,
      nombre: r.elem_inventario.nombre,
      referencia: r.elem_inventario.referencia ?? null,
    },
    almacen: r.almacen,
    cantidad: Number(r.cantidad),
    fecha: r.fecha,
    precioUnitario: toNumberOrNull(r.precio_unitario),
    importe: toNumberOrNull(r.importe),
    pedido: r.pedido
      ? { id: r.pedido.id, codigo: r.pedido.codigo, lineaId: r.pedido.linea_id }
      : null,
    usuario: r.usuario ?? null,
    registradoPor: r.registrado_por ?? null,
    comentario: r.comentario ?? null,
    eliminable: !!r.eliminable,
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

// Campos comunes a entradas y salidas. Quién registra lo pone el backend.
function toPayload(form: EpiEntradaForm | EpiSalidaForm) {
  return {
    tipo_id: form.tipoId,
    elem_inventario_id: form.epiId,
    almacen_id: form.almacenId,
    cantidad: form.cantidad,
    fecha: toUtcDateTime(form.fecha),
    comentario: form.comentario?.trim() || null,
  };
}

export const useEpisMovimientosStore = defineStore('episMovimientos', () => {
  const items = ref<EpiMovimiento[]>([]);
  const meta = ref<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
  const loading = ref(false);
  // Los nombres de los tipos vienen traducidos: la caché es por idioma.
  const tiposCache = createAllCache<EpiMovimientoTipo>();
  // Solo la última petición del listado escribe el resultado.
  let listRequest = 0;

  async function fetchMovimientos(page = 1, perPage = 15, filters: EpisMovimientosFilters = {}) {
    const request = ++listRequest;
    loading.value = true;
    try {
      const response = await api.get<{
        data: { items: EpiMovimientoResource[]; meta: RawPaginationMeta };
      }>('/epis-movimientos', {
        params: {
          page,
          per_page: perPage,
          ...(filters.sentido ? { sentido: filters.sentido } : {}),
          ...(filters.tipoId != null ? { tipo_id: filters.tipoId } : {}),
          ...(filters.elemInventarioId != null
            ? { elem_inventario_id: filters.elemInventarioId }
            : {}),
          ...(filters.almacenId != null ? { almacen_id: filters.almacenId } : {}),
          ...(filters.usuarioId != null ? { usuario_id: filters.usuarioId } : {}),
          ...(filters.pedidoId != null ? { pedido_id: filters.pedidoId } : {}),
          ...(filters.fechaDesde ? { fecha_desde: filters.fechaDesde } : {}),
          ...(filters.fechaHasta ? { fecha_hasta: filters.fechaHasta } : {}),
        },
      });
      if (request !== listRequest) return;
      items.value = response.data.data.items.map(mapMovimiento);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      if (request === listRequest) loading.value = false;
    }
  }

  function fetchTipos(): Promise<EpiMovimientoTipo[]> {
    return tiposCache.get({ locale: useLocaleStore().current }, async () => {
      const response = await api.get<{ data: EpiMovimientoTipo[] }>('/epis-movimientos-tipos');
      return response.data.data;
    });
  }

  async function createEntrada(form: EpiEntradaForm): Promise<EpiMovimiento> {
    const response = await api.post<{ data: EpiMovimientoResource }>('/epis-movimientos', {
      ...toPayload(form),
      precio_unitario: form.precioUnitario,
    });
    return mapMovimiento(response.data.data);
  }

  // La API rechaza `usuario_id` fuera de la entrega para uso y `precio_unitario` en las salidas.
  async function createSalida(form: EpiSalidaForm, esEntrega: boolean): Promise<EpiMovimiento> {
    const response = await api.post<{ data: EpiMovimientoResource }>('/epis-movimientos', {
      ...toPayload(form),
      ...(esEntrega ? { usuario_id: form.usuarioId } : {}),
    });
    return mapMovimiento(response.data.data);
  }

  async function deleteMovimiento(id: number) {
    await api.delete(`/epis-movimientos/${id}`);
  }

  return {
    items,
    meta,
    loading,
    fetchMovimientos,
    fetchTipos,
    createEntrada,
    createSalida,
    deleteMovimiento,
  };
});
