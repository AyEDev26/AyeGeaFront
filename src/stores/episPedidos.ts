import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import type { PaginationMeta } from '@/stores/users';
import { useLocaleStore } from '@/stores/locale';
import { createAllCache } from '@/utils/all-cache';

export interface CodigoNombre {
  id: number;
  codigo: string;
  nombre: string;
}

export interface EpiPedidoLinea {
  id: number;
  epi: { id: number; nombre: string; referencia: string | null };
  cantidad: number;
  precioUnitario: number; // la API lo devuelve como string
  importe: number;
  estado: CodigoNombre;
  recepcion: { movimientoId: number; fecha: string } | null;
}

export interface EpiPedido {
  id: number;
  codigo: string;
  referenciaProveedor: string | null;
  descripcion: string | null;
  fecha: string; // YYYY-MM-DD
  fechaPrevista: string | null;
  proveedor: { id: number; nombre: string };
  almacen: { id: number; nombre: string };
  estado: CodigoNombre;
  editable: boolean;
  fechaCancelacion: string | null;
  motivoCancelacion: string | null;
  observaciones: string | null;
  creadoPor: { id: number; name: string } | null;
  numLineas: number;
  total: number;
  lineas: EpiPedidoLinea[]; // vacío en el listado
}

export interface EpiPedidoForm {
  referenciaProveedor: string | null;
  descripcion: string | null;
  fecha: string;
  fechaPrevista: string | null;
  proveedorId: number | null;
  almacenId: number | null;
  observaciones: string | null;
  lineas: {
    id?: number; // solo líneas ya guardadas
    epiId: number | null;
    cantidad: number | null;
    precioUnitario: number | null;
  }[];
}

export interface EpisPedidosFilters {
  buscar?: string;
  estadoId?: number;
  proveedorId?: number;
  almacenId?: number;
  elemInventarioId?: number;
  fechaDesde?: string;
  fechaHasta?: string;
}

// Forma cruda del EpiPedidoResource del backend.
interface EpiPedidoLineaResource {
  id: number;
  elem_inventario: { id: number; nombre: string; referencia?: string | null };
  cantidad: number;
  precio_unitario: string | number;
  importe: string | number;
  estado: CodigoNombre;
  recepcion?: { movimiento_id: number; fecha: string } | null;
}

interface EpiPedidoResource {
  id: number;
  codigo: string;
  referencia_proveedor?: string | null;
  descripcion?: string | null;
  fecha: string;
  fecha_prevista?: string | null;
  proveedor: { id: number; nombre: string };
  almacen: { id: number; nombre: string };
  estado: CodigoNombre;
  editable: boolean;
  fecha_cancelacion?: string | null;
  motivo_cancelacion?: string | null;
  observaciones?: string | null;
  creado_por?: { id: number; name: string } | null;
  num_lineas?: number;
  total: string | number;
  lineas?: EpiPedidoLineaResource[];
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function mapLinea(r: EpiPedidoLineaResource): EpiPedidoLinea {
  return {
    id: r.id,
    epi: {
      id: r.elem_inventario.id,
      nombre: r.elem_inventario.nombre,
      referencia: r.elem_inventario.referencia ?? null,
    },
    cantidad: Number(r.cantidad),
    precioUnitario: Number(r.precio_unitario),
    importe: Number(r.importe),
    estado: r.estado,
    recepcion: r.recepcion
      ? { movimientoId: r.recepcion.movimiento_id, fecha: r.recepcion.fecha }
      : null,
  };
}

function mapPedido(r: EpiPedidoResource): EpiPedido {
  return {
    id: r.id,
    codigo: r.codigo,
    referenciaProveedor: r.referencia_proveedor ?? null,
    descripcion: r.descripcion ?? null,
    fecha: r.fecha.slice(0, 10),
    fechaPrevista: r.fecha_prevista?.slice(0, 10) ?? null,
    proveedor: r.proveedor,
    almacen: r.almacen,
    estado: r.estado,
    editable: !!r.editable,
    fechaCancelacion: r.fecha_cancelacion ?? null,
    motivoCancelacion: r.motivo_cancelacion ?? null,
    observaciones: r.observaciones ?? null,
    creadoPor: r.creado_por ?? null,
    numLineas: r.num_lineas ?? r.lineas?.length ?? 0,
    total: Number(r.total),
    lineas: (r.lineas ?? []).map(mapLinea),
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

// Nunca se envían codigo, creado_por, estado, importe ni total. En la edición `lineas`
// es la lista completa: las que llevan `id` se actualizan y las que faltan se borran.
function toPayload(form: EpiPedidoForm) {
  return {
    referencia_proveedor: form.referenciaProveedor?.trim() || null,
    descripcion: form.descripcion?.trim() || null,
    fecha: form.fecha,
    fecha_prevista: form.fechaPrevista || null,
    proveedor_id: form.proveedorId,
    almacen_id: form.almacenId,
    observaciones: form.observaciones?.trim() || null,
    lineas: form.lineas.map((linea) => ({
      ...(linea.id != null ? { id: linea.id } : {}),
      elem_inventario_id: linea.epiId,
      cantidad: linea.cantidad,
      precio_unitario: linea.precioUnitario,
    })),
  };
}

// Convierte un pedido cargado en el formulario de edición.
export function pedidoToForm(pedido: EpiPedido): EpiPedidoForm {
  return {
    referenciaProveedor: pedido.referenciaProveedor,
    descripcion: pedido.descripcion,
    fecha: pedido.fecha,
    fechaPrevista: pedido.fechaPrevista,
    proveedorId: pedido.proveedor.id,
    almacenId: pedido.almacen.id,
    observaciones: pedido.observaciones,
    lineas: pedido.lineas.map((linea) => ({
      id: linea.id,
      epiId: linea.epi.id,
      cantidad: linea.cantidad,
      precioUnitario: linea.precioUnitario,
    })),
  };
}

// Importes en céntimos (enteros) para evitar errores de redondeo al sumar.
export function importeCentimos(cantidad: number | null, precioUnitario: number | null): number {
  return Math.round((cantidad ?? 0) * Math.round((precioUnitario ?? 0) * 100));
}

export const useEpisPedidosStore = defineStore('episPedidos', () => {
  const items = ref<EpiPedido[]>([]);
  const meta = ref<PaginationMeta>({ currentPage: 1, lastPage: 1, perPage: 15, total: 0 });
  const loading = ref(false);
  // Los nombres de los estados vienen traducidos: la caché es por idioma.
  const estadosCache = createAllCache<CodigoNombre>();
  const estadosLineaCache = createAllCache<CodigoNombre>();
  // Solo la última petición del listado escribe el resultado.
  let listRequest = 0;

  async function fetchPedidos(page = 1, perPage = 15, filters: EpisPedidosFilters = {}) {
    const request = ++listRequest;
    loading.value = true;
    try {
      const response = await api.get<{
        data: { items: EpiPedidoResource[]; meta: RawPaginationMeta };
      }>('/epis-pedidos', {
        params: {
          page,
          per_page: perPage,
          ...(filters.buscar ? { buscar: filters.buscar } : {}),
          ...(filters.estadoId != null ? { estado_id: filters.estadoId } : {}),
          ...(filters.proveedorId != null ? { proveedor_id: filters.proveedorId } : {}),
          ...(filters.almacenId != null ? { almacen_id: filters.almacenId } : {}),
          ...(filters.elemInventarioId != null
            ? { elem_inventario_id: filters.elemInventarioId }
            : {}),
          ...(filters.fechaDesde ? { fecha_desde: filters.fechaDesde } : {}),
          ...(filters.fechaHasta ? { fecha_hasta: filters.fechaHasta } : {}),
        },
      });
      if (request !== listRequest) return;
      items.value = response.data.data.items.map(mapPedido);
      meta.value = mapMeta(response.data.data.meta);
    } finally {
      if (request === listRequest) loading.value = false;
    }
  }

  // Búsqueda para selects: no toca el listado ni su paginación.
  async function searchPedidos(buscar: string): Promise<EpiPedido[]> {
    const response = await api.get<{ data: { items: EpiPedidoResource[] } }>('/epis-pedidos', {
      params: { per_page: 20, ...(buscar ? { buscar } : {}) },
    });
    return response.data.data.items.map(mapPedido);
  }

  async function fetchPedido(id: number): Promise<EpiPedido> {
    const response = await api.get<{ data: EpiPedidoResource }>(`/epis-pedidos/${id}`);
    return mapPedido(response.data.data);
  }

  async function createPedido(form: EpiPedidoForm): Promise<EpiPedido> {
    const response = await api.post<{ data: EpiPedidoResource }>('/epis-pedidos', toPayload(form));
    return mapPedido(response.data.data);
  }

  async function updatePedido(id: number, form: EpiPedidoForm): Promise<EpiPedido> {
    const response = await api.put<{ data: EpiPedidoResource }>(
      `/epis-pedidos/${id}`,
      toPayload(form),
    );
    return mapPedido(response.data.data);
  }

  async function cancelarPedido(id: number, motivo: string | null) {
    const texto = motivo?.trim();
    await api.post(`/epis-pedidos/${id}/cancelar`, texto ? { motivo_cancelacion: texto } : {});
  }

  // `fecha` llega ya como `YYYY-MM-DD HH:mm:ss` en hora local.
  async function recibirPedido(id: number, fecha: string, lineaIds: number[]): Promise<EpiPedido> {
    const response = await api.post<{ data: EpiPedidoResource }>(`/epis-pedidos/${id}/recibir`, {
      fecha,
      lineas: lineaIds,
    });
    return mapPedido(response.data.data);
  }

  async function deshacerRecepcion(id: number, lineaIds: number[]): Promise<EpiPedido> {
    const response = await api.post<{ data: EpiPedidoResource }>(
      `/epis-pedidos/${id}/deshacer-recepcion`,
      { lineas: lineaIds },
    );
    return mapPedido(response.data.data);
  }

  async function deletePedido(id: number) {
    await api.delete(`/epis-pedidos/${id}`);
  }

  async function loadEstados(url: string): Promise<CodigoNombre[]> {
    const response = await api.get<{ data: CodigoNombre[] }>(url);
    return response.data.data;
  }

  function fetchEstados(): Promise<CodigoNombre[]> {
    return estadosCache.get({ locale: useLocaleStore().current }, () =>
      loadEstados('/epis-pedidos-estados'),
    );
  }

  function fetchEstadosLinea(): Promise<CodigoNombre[]> {
    return estadosLineaCache.get({ locale: useLocaleStore().current }, () =>
      loadEstados('/epis-pedidos-lineas-estados'),
    );
  }

  return {
    items,
    meta,
    loading,
    fetchPedidos,
    searchPedidos,
    fetchPedido,
    createPedido,
    updatePedido,
    cancelarPedido,
    recibirPedido,
    deshacerRecepcion,
    deletePedido,
    fetchEstados,
    fetchEstadosLinea,
  };
});
