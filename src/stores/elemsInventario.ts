import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/boot/axios';
import { stocksMinimosRellenos } from '@/utils/stock-minimo';
import type { PaginationMeta } from '@/stores/users';
import { createAllCache } from '@/utils/all-cache';

export type TipoElemInventarioId = 1 | 2 | 3;

interface NamedRef {
  id: number;
  nombre: string;
}

// El backend devuelve el nombre del usuario responsable en `name`; en el dominio se normaliza a `nombre`.
interface ResponsableRef {
  id: number;
  nombre: string;
}

export interface StockMinimoAlmacen {
  almacenId: number;
  almacenNombre: string;
  stockMinimo: number | null; // null = sin mínimo (solo en el formulario)
}

export interface ElemInventario {
  id: number;
  tipoElementoInventarioId: number;
  referencia: string | null;
  nombre: string;
  categoria: NamedRef | null;
  subcategoria: NamedRef | null;
  delegacion: NamedRef | null;
  ubicacion: NamedRef | null;
  estadoId: 0 | 1;
  estado: { id: number; descripcion: string } | null;
  vehiculo?: {
    matricula: string | null;
    marca: string | null;
    modelo: string | null;
    ultimaRevision: string | null;
    proximaRevision: string | null;
    responsable: ResponsableRef | null;
    critico: boolean;
  };
  maquinaria?: {
    marca: string | null;
    modelo: string | null;
    ultimaRevision: string | null;
    proximaRevision: string | null;
    responsable: ResponsableRef | null;
    critico: boolean;
  };
}

export interface ElemsInventarioFilters {
  nombre?: string;
  referencia?: string;
  nSerie?: string;
  estadoId?: 0 | 1 | null;
  categoriaId?: number | null;
  subcategoriaId?: number | null;
  delegacionId?: number | null;
  ubicacionId?: number | null;
  departamentoId?: number | null;
  proveedorId?: number | null;
  matricula?: string; // solo tipo 1
  criticoFiltro?: 0 | 1 | null; // solo tipos 1 y 2; 1 = críticos, 0 = no críticos
  vehiculoId?: number | null; // solo tipo 2 (maquinaria): la asociada a ese vehículo
}

// Estado del formulario (camelCase); se mapea a snake_case al enviar.
export interface ElemInventarioVehiculoForm {
  matricula: string | null;
  marca: string | null;
  modelo: string | null;
  fechaCompra: string | null;
  fechaPrimeraMatriculacion: string | null;
  fechaUltimaItvInicial: string | null;
  fechaVencimientoItvInicial: string | null;
  renting: boolean;
  precio: number | null;
  kmsIniciales: number | null;
  horasIniciales: number | null;
  // Solo lectura (vienen del Resource, no se envían).
  kmsActuales: number | null;
  horasActuales: number | null;
  responsableId: number | null;
  vehiculoEspecial: boolean;
  tipoFuncionamientoId: number | null;
  critico: boolean;
}

export interface ElemInventarioMaquinariaForm {
  marca: string | null;
  modelo: string | null;
  fechaCompra: string | null;
  tipoFuncionamientoId: number | null;
  kmsIniciales: number | null;
  horasIniciales: number | null;
  // Solo lectura (vienen del Resource, no se envían).
  kmsActuales: number | null;
  horasActuales: number | null;
  codInversion: string | null;
  precio: number | null;
  responsableId: number | null;
  vehiculoId: number | null;
  critico: boolean;
}

export interface ElemInventarioForm {
  nombre: string;
  descripcion: string | null;
  referencia: string | null;
  categoriaId: number | null;
  subcategoriaId: number | null;
  estadoId: 0 | 1;
  fechaAlta: string | null;
  fechaBaja: string | null;
  motivoBaja: string | null;
  delegacionId: number | null;
  ubicacionId: number | null;
  departamentoId: number | null;
  localizacion: string | null;
  comentario: string | null;
  proveedorId: number | null;
  nSerie: string | null;
  // Plan de mantenimiento propio (tipos 1 y 2); null = hereda de subcategoría o categoría.
  planMantenimientoId: number | null;
  // Plan de ITV (solo vehículos, tipo 1).
  itvPlanId: number | null;
  vehiculo?: ElemInventarioVehiculoForm;
  maquinaria?: ElemInventarioMaquinariaForm;
  epi?: { stocksMinimos: StockMinimoAlmacen[] };
}

export interface PlanMantenimientoEfectivo {
  id: number;
  nombre: string;
  origen: 'elemento' | 'subcategoria' | 'categoria';
}

// Resultado de GET /elems-inventario/{id}: el formulario más los datos que no se editan en él.
export interface ElemInventarioDetail {
  id: number;
  tipoElementoInventarioId: number;
  imagenUrl: string | null;
  // Nombres de categoría y subcategoría (el formulario solo guarda sus ids).
  categoria: NamedRef | null;
  subcategoria: NamedRef | null;
  // Planes (solo lectura): nombres y plan efectivo resuelto por la API.
  planMantenimiento: NamedRef | null;
  planMantenimientoEfectivo: PlanMantenimientoEfectivo | null;
  itvPlan: NamedRef | null;
  // Costes calculados (solo lectura); null en EPIs o si la API no los devuelve.
  costes: ElemInventarioCostes | null;
  form: ElemInventarioForm;
}

export interface ElemInventarioCostes {
  precioCompra: number | null;
  intervenciones: number;
  total: number;
}

// Opción del select de vehículo en el formulario de maquinaria.
export interface VehiculoOption {
  id: number;
  referencia: string | null;
  matricula: string | null;
  nombre: string;
}

// Resultado de buscar un elemento por referencia exacta (ver findElemByReferencia).
export interface ElemReferenciaMatch {
  id: number;
  tipoId: TipoElemInventarioId;
}

// Forma cruda del ElemInventarioResource del backend (ver GET /api/documentation).
interface ElemInventarioResource {
  id: number;
  tipo_elemento_inventario_id: number;
  referencia?: string | null;
  nombre: string;
  categoria?: NamedRef | null;
  subcategoria?: NamedRef | null;
  delegacion?: NamedRef | null;
  ubicacion?: NamedRef | null;
  estado_id: number;
  estado?: { id: number; descripcion: string } | null;
  vehiculo?: {
    matricula?: string | null;
    marca?: string | null;
    modelo?: string | null;
    ultima_revision?: string | null;
    proxima_revision?: string | null;
    responsable?: { id: number; name: string } | null;
    critico?: boolean | null;
  } | null;
  maquinaria?: {
    marca?: string | null;
    modelo?: string | null;
    ultima_revision?: string | null;
    proxima_revision?: string | null;
    responsable?: { id: number; name: string } | null;
    critico?: boolean | null;
  } | null;
  epi?: {
    stocks_minimos?:
      | {
          almacen: { id: number; nombre: string };
          stock_minimo: number;
        }[]
      | null;
  } | null;
}

// Campos adicionales que devuelve GET /elems-inventario/{id} (detalle completo).
interface ElemInventarioDetailResource extends ElemInventarioResource {
  descripcion?: string | null;
  categoria_id?: number | null;
  subcategoria_id?: number | null;
  fecha_alta?: string | null;
  fecha_baja?: string | null;
  motivo_baja?: string | null;
  delegacion_id?: number | null;
  ubicacion_id?: number | null;
  departamento_id?: number | null;
  localizacion?: string | null;
  imagenUrl?: string | null;
  comentario?: string | null;
  proveedor_id?: number | null;
  n_serie?: string | null;
  plan_mantenimiento_id?: number | null;
  itv_plan_id?: number | null;
  plan_mantenimiento?: NamedRef | null;
  plan_mantenimiento_efectivo?: {
    id: number;
    nombre: string;
    origen?: string | null;
  } | null;
  itv_plan?: NamedRef | null;
  // Calculado por la API; solo en la ficha de vehículos y maquinaria (decimales como string).
  costes?: {
    precio_compra?: string | number | null;
    intervenciones?: string | number | null;
    total?: string | number | null;
  } | null;
  vehiculo?: {
    matricula?: string | null;
    marca?: string | null;
    modelo?: string | null;
    fecha_compra?: string | null;
    fecha_primera_matriculacion?: string | null;
    fecha_ultima_itv_inicial?: string | null;
    fecha_vencimiento_itv_inicial?: string | null;
    renting?: boolean | null;
    precio?: string | number | null;
    kms_iniciales?: number | null;
    horas_iniciales?: number | null;
    kms_actuales?: number | null;
    horas_actuales?: number | null;
    responsable_id?: number | null;
    vehiculo_especial?: boolean | null;
    tipo_funcionamiento_id?: number | null;
    critico?: boolean | null;
  } | null;
  maquinaria?: {
    marca?: string | null;
    modelo?: string | null;
    fecha_compra?: string | null;
    tipo_funcionamiento_id?: number | null;
    kms_iniciales?: number | null;
    horas_iniciales?: number | null;
    kms_actuales?: number | null;
    horas_actuales?: number | null;
    cod_inversion?: string | null;
    precio?: string | number | null;
    responsable_id?: number | null;
    vehiculo_id?: number | null;
    critico?: boolean | null;
  } | null;
}

interface RawPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function mapNamed(ref: NamedRef | null | undefined): NamedRef | null {
  return ref ? { id: ref.id, nombre: ref.nombre } : null;
}

function mapResponsable(
  ref: { id: number; name: string } | null | undefined,
): ResponsableRef | null {
  return ref ? { id: ref.id, nombre: ref.name } : null;
}

function mapStocksMinimos(epi: NonNullable<ElemInventarioResource['epi']>): StockMinimoAlmacen[] {
  return (epi.stocks_minimos ?? []).map((s) => ({
    almacenId: s.almacen.id,
    almacenNombre: s.almacen.nombre,
    stockMinimo: s.stock_minimo,
  }));
}

function mapElem(resource: ElemInventarioResource): ElemInventario {
  const elem: ElemInventario = {
    id: resource.id,
    tipoElementoInventarioId: resource.tipo_elemento_inventario_id,
    referencia: resource.referencia ?? null,
    nombre: resource.nombre,
    categoria: mapNamed(resource.categoria),
    subcategoria: mapNamed(resource.subcategoria),
    delegacion: mapNamed(resource.delegacion),
    ubicacion: mapNamed(resource.ubicacion),
    estadoId: resource.estado_id === 1 ? 1 : 0,
    estado: resource.estado
      ? { id: resource.estado.id, descripcion: resource.estado.descripcion }
      : null,
  };
  if (resource.vehiculo) {
    elem.vehiculo = {
      matricula: resource.vehiculo.matricula ?? null,
      marca: resource.vehiculo.marca ?? null,
      modelo: resource.vehiculo.modelo ?? null,
      ultimaRevision: resource.vehiculo.ultima_revision ?? null,
      proximaRevision: resource.vehiculo.proxima_revision ?? null,
      responsable: mapResponsable(resource.vehiculo.responsable),
      critico: resource.vehiculo.critico ?? false,
    };
  }
  if (resource.maquinaria) {
    elem.maquinaria = {
      marca: resource.maquinaria.marca ?? null,
      modelo: resource.maquinaria.modelo ?? null,
      ultimaRevision: resource.maquinaria.ultima_revision ?? null,
      proximaRevision: resource.maquinaria.proxima_revision ?? null,
      responsable: mapResponsable(resource.maquinaria.responsable),
      critico: resource.maquinaria.critico ?? false,
    };
  }
  return elem;
}

function mapMeta(meta: RawPaginationMeta): PaginationMeta {
  return {
    currentPage: meta.current_page,
    lastPage: meta.last_page,
    perPage: meta.per_page,
    total: meta.total,
  };
}

// La API devuelve las fechas de bloque como date y las de alta/baja como date-time;
// el formulario trabaja con YYYY-MM-DD.
function toDate(value: string | null | undefined): string | null {
  return value ? value.slice(0, 10) : null;
}

function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function mapPlanEfectivo(
  ref: ElemInventarioDetailResource['plan_mantenimiento_efectivo'],
): PlanMantenimientoEfectivo | null {
  if (!ref) return null;
  const origen =
    ref.origen === 'subcategoria' || ref.origen === 'categoria' ? ref.origen : 'elemento';
  return { id: ref.id, nombre: ref.nombre, origen };
}

function mapDetail(resource: ElemInventarioDetailResource): ElemInventarioDetail {
  const form: ElemInventarioForm = {
    nombre: resource.nombre,
    descripcion: resource.descripcion ?? null,
    referencia: resource.referencia ?? null,
    categoriaId: resource.categoria_id ?? resource.categoria?.id ?? null,
    subcategoriaId: resource.subcategoria_id ?? resource.subcategoria?.id ?? null,
    estadoId: resource.estado_id === 1 ? 1 : 0,
    fechaAlta: toDate(resource.fecha_alta),
    fechaBaja: toDate(resource.fecha_baja),
    motivoBaja: resource.motivo_baja ?? null,
    delegacionId: resource.delegacion_id ?? resource.delegacion?.id ?? null,
    ubicacionId: resource.ubicacion_id ?? resource.ubicacion?.id ?? null,
    departamentoId: resource.departamento_id ?? null,
    localizacion: resource.localizacion ?? null,
    comentario: resource.comentario ?? null,
    proveedorId: resource.proveedor_id ?? null,
    nSerie: resource.n_serie ?? null,
    planMantenimientoId: resource.plan_mantenimiento_id ?? resource.plan_mantenimiento?.id ?? null,
    itvPlanId: resource.itv_plan_id ?? resource.itv_plan?.id ?? null,
  };
  const v = resource.vehiculo;
  if (v) {
    form.vehiculo = {
      matricula: v.matricula ?? null,
      marca: v.marca ?? null,
      modelo: v.modelo ?? null,
      fechaCompra: toDate(v.fecha_compra),
      fechaPrimeraMatriculacion: toDate(v.fecha_primera_matriculacion),
      fechaUltimaItvInicial: toDate(v.fecha_ultima_itv_inicial),
      fechaVencimientoItvInicial: toDate(v.fecha_vencimiento_itv_inicial),
      renting: v.renting ?? false,
      precio: toNumber(v.precio),
      kmsIniciales: v.kms_iniciales ?? null,
      horasIniciales: v.horas_iniciales ?? null,
      kmsActuales: v.kms_actuales ?? null,
      horasActuales: v.horas_actuales ?? null,
      responsableId: v.responsable_id ?? null,
      vehiculoEspecial: v.vehiculo_especial ?? false,
      tipoFuncionamientoId: v.tipo_funcionamiento_id ?? null,
      critico: v.critico ?? false,
    };
  }
  const m = resource.maquinaria;
  if (m) {
    form.maquinaria = {
      marca: m.marca ?? null,
      modelo: m.modelo ?? null,
      fechaCompra: toDate(m.fecha_compra),
      tipoFuncionamientoId: m.tipo_funcionamiento_id ?? null,
      kmsIniciales: m.kms_iniciales ?? null,
      horasIniciales: m.horas_iniciales ?? null,
      kmsActuales: m.kms_actuales ?? null,
      horasActuales: m.horas_actuales ?? null,
      codInversion: m.cod_inversion ?? null,
      precio: toNumber(m.precio),
      responsableId: m.responsable_id ?? null,
      vehiculoId: m.vehiculo_id ?? null,
      critico: m.critico ?? false,
    };
  }
  if (resource.epi) {
    form.epi = { stocksMinimos: mapStocksMinimos(resource.epi) };
  }
  return {
    id: resource.id,
    tipoElementoInventarioId: resource.tipo_elemento_inventario_id,
    imagenUrl: resource.imagenUrl ?? null,
    categoria: mapNamed(resource.categoria),
    subcategoria: mapNamed(resource.subcategoria),
    planMantenimiento: mapNamed(resource.plan_mantenimiento),
    planMantenimientoEfectivo: mapPlanEfectivo(resource.plan_mantenimiento_efectivo),
    itvPlan: mapNamed(resource.itv_plan),
    costes: mapCostes(resource.costes),
    form,
  };
}

function mapCostes(raw: ElemInventarioDetailResource['costes']): ElemInventarioCostes | null {
  if (!raw) return null;
  return {
    precioCompra: toNumber(raw.precio_compra),
    intervenciones: toNumber(raw.intervenciones) ?? 0,
    total: toNumber(raw.total) ?? 0,
  };
}

// Los textos vacíos se envían como null.
function nullIfBlank(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function buildBlockPayload(tipoId: TipoElemInventarioId, form: ElemInventarioForm) {
  if (tipoId === 1 && form.vehiculo) {
    const v = form.vehiculo;
    return {
      plan_mantenimiento_id: form.planMantenimientoId,
      itv_plan_id: form.itvPlanId,
      vehiculo: {
        matricula: nullIfBlank(v.matricula),
        marca: nullIfBlank(v.marca),
        modelo: nullIfBlank(v.modelo),
        fecha_compra: v.fechaCompra || null,
        fecha_primera_matriculacion: v.fechaPrimeraMatriculacion || null,
        fecha_ultima_itv_inicial: v.fechaUltimaItvInicial || null,
        fecha_vencimiento_itv_inicial: v.fechaVencimientoItvInicial || null,
        renting: v.renting,
        precio: v.precio,
        kms_iniciales: v.kmsIniciales,
        horas_iniciales: v.horasIniciales,
        responsable_id: v.responsableId,
        vehiculo_especial: v.vehiculoEspecial,
        tipo_funcionamiento_id: v.tipoFuncionamientoId,
        critico: v.critico,
      },
    };
  }
  if (tipoId === 2 && form.maquinaria) {
    const m = form.maquinaria;
    return {
      plan_mantenimiento_id: form.planMantenimientoId,
      maquinaria: {
        marca: nullIfBlank(m.marca),
        modelo: nullIfBlank(m.modelo),
        fecha_compra: m.fechaCompra || null,
        tipo_funcionamiento_id: m.tipoFuncionamientoId,
        kms_iniciales: m.kmsIniciales,
        horas_iniciales: m.horasIniciales,
        cod_inversion: nullIfBlank(m.codInversion),
        precio: m.precio,
        responsable_id: m.responsableId,
        en_vehiculo: m.vehiculoId !== null,
        vehiculo_id: m.vehiculoId,
        critico: m.critico,
      },
    };
  }
  if (tipoId === 3 && form.epi) {
    // Solo las filas rellenas (0 incluido): la API reemplaza la lista de los almacenes visibles.
    const stocks = stocksMinimosRellenos(form.epi.stocksMinimos).map((s) => ({
      almacen_id: s.almacenId,
      stock_minimo: s.stockMinimo,
    }));
    return { epi: { stocks_minimos: stocks } };
  }
  return {};
}

function buildPayload(tipoId: TipoElemInventarioId, form: ElemInventarioForm) {
  return {
    nombre: form.nombre.trim(),
    descripcion: nullIfBlank(form.descripcion),
    referencia: nullIfBlank(form.referencia),
    categoria_id: form.categoriaId,
    subcategoria_id: form.subcategoriaId,
    estado_id: form.estadoId,
    fecha_alta: form.fechaAlta || null,
    fecha_baja: form.fechaBaja || null,
    motivo_baja: nullIfBlank(form.motivoBaja),
    delegacion_id: form.delegacionId,
    ubicacion_id: form.ubicacionId,
    departamento_id: form.departamentoId,
    localizacion: nullIfBlank(form.localizacion),
    comentario: nullIfBlank(form.comentario),
    proveedor_id: form.proveedorId,
    n_serie: nullIfBlank(form.nSerie),
    ...buildBlockPayload(tipoId, form),
  };
}

// Los filtros vacíos no se envían; estado_id = 0 y critico = 0 sí.
function buildFilterParams(tipoId: TipoElemInventarioId, f: ElemsInventarioFilters) {
  const params: Record<string, string | number> = {};
  if (f.nombre) params.nombre = f.nombre;
  if (f.referencia) params.referencia = f.referencia;
  if (f.nSerie) params.n_serie = f.nSerie;
  if (f.estadoId !== undefined && f.estadoId !== null) params.estado_id = f.estadoId;
  if (f.categoriaId) params.categoria_id = f.categoriaId;
  if (f.subcategoriaId) params.subcategoria_id = f.subcategoriaId;
  if (f.delegacionId) params.delegacion_id = f.delegacionId;
  if (f.ubicacionId) params.ubicacion_id = f.ubicacionId;
  if (f.departamentoId) params.departamento_id = f.departamentoId;
  if (f.proveedorId) params.proveedor_id = f.proveedorId;
  if (tipoId === 1 && f.matricula) params.matricula = f.matricula;
  if (tipoId !== 3 && f.criticoFiltro !== undefined && f.criticoFiltro !== null) {
    params.critico = f.criticoFiltro;
  }
  if (tipoId === 2 && f.vehiculoId) params.vehiculo_id = f.vehiculoId;
  return params;
}

interface TipoState {
  items: ElemInventario[];
  meta: PaginationMeta;
  loading: boolean;
  filters: ElemsInventarioFilters;
}

function createTipoState(): TipoState {
  return {
    items: [],
    meta: { currentPage: 1, lastPage: 1, perPage: 15, total: 0 },
    loading: false,
    filters: {},
  };
}

export const useElemsInventarioStore = defineStore('elemsInventario', () => {
  // Estado independiente por tipo: cada pantalla conserva su página, filtros y filas por página.
  const byTipo = ref<Record<TipoElemInventarioId, TipoState>>({
    1: createTipoState(),
    2: createTipoState(),
    3: createTipoState(),
  });
  // Caché de sesión de fetchAllVehiculos (SPEC 74); se invalida con invalidateTipo(1).
  const vehiculosCache = createAllCache<VehiculoOption>();

  async function fetchElems(
    tipoId: TipoElemInventarioId,
    page = 1,
    perPage = 15,
    newFilters: ElemsInventarioFilters = {},
  ) {
    const state = byTipo.value[tipoId];
    state.loading = true;
    state.filters = newFilters;
    try {
      const response = await api.get<{
        data: { items: ElemInventarioResource[]; meta: RawPaginationMeta };
      }>('/elems-inventario', {
        params: {
          tipo_elemento_inventario_id: tipoId,
          page,
          per_page: perPage,
          ...buildFilterParams(tipoId, newFilters),
        },
      });
      state.items = response.data.data.items.map(mapElem);
      state.meta = mapMeta(response.data.data.meta);
    } finally {
      state.loading = false;
    }
  }

  // El listado del tipo se recarga al montarse: basta con descartar el estado en caché.
  function invalidateTipo(tipoId: TipoElemInventarioId) {
    byTipo.value[tipoId] = createTipoState();
    // La lista de vehículos del select de maquinaria (SPEC 74) depende del tipo 1.
    if (tipoId === 1) vehiculosCache.clear();
  }

  // Peticiones de detalle en curso, por id. Solo deduplica en vuelo: la entrada se elimina al
  // terminar y el resultado NO se cachea, así `refreshKey` sigue obteniendo datos frescos.
  const detalleEnVuelo = new Map<number, Promise<ElemInventarioDetail>>();

  async function fetchElem(id: number): Promise<ElemInventarioDetail> {
    let pending = detalleEnVuelo.get(id);
    if (!pending) {
      pending = api
        .get<{ data: ElemInventarioDetailResource }>(`/elems-inventario/${id}`)
        .then((response) => mapDetail(response.data.data))
        .finally(() => {
          detalleEnVuelo.delete(id);
        });
      detalleEnVuelo.set(id, pending);
    }
    // Copia por consumidor: la promesa compartida no debe devolver el mismo objeto mutable.
    return structuredClone(await pending);
  }

  // Devuelve el id del elemento creado (necesario para subir la imagen después).
  async function createElem(tipoId: TipoElemInventarioId, form: ElemInventarioForm) {
    const response = await api.post<{ data: { id: number } }>('/elems-inventario', {
      tipo_elemento_inventario_id: tipoId,
      ...buildPayload(tipoId, form),
    });
    invalidateTipo(tipoId);
    return response.data.data.id;
  }

  // El tipo no se puede cambiar: no se envía tipo_elemento_inventario_id.
  async function updateElem(id: number, tipoId: TipoElemInventarioId, form: ElemInventarioForm) {
    await api.put(`/elems-inventario/${id}`, buildPayload(tipoId, form));
    invalidateTipo(tipoId);
  }

  // Desasocia una maquinaria de su vehículo. La API no ofrece operación parcial: se carga el
  // detalle y se reenvía el formulario completo con vehiculoId = null (buildPayload deriva
  // en_vehiculo = false). updateElem invalida la caché del tipo 2.
  async function desasociarMaquinaria(id: number): Promise<void> {
    const detail = await fetchElem(id);
    if (!detail.form.maquinaria) {
      throw new Error(`El elemento ${id} no es una maquinaria`);
    }
    const form: ElemInventarioForm = {
      ...detail.form,
      maquinaria: { ...detail.form.maquinaria, vehiculoId: null },
    };
    await updateElem(id, 2, form);
  }

  async function deleteElem(id: number, tipoId: TipoElemInventarioId) {
    await api.delete(`/elems-inventario/${id}`);
    invalidateTipo(tipoId);
  }

  // Devuelve la nueva imagenUrl.
  async function uploadImagen(id: number, tipoId: TipoElemInventarioId, file: File) {
    const formData = new FormData();
    formData.append('imagen', file);
    const response = await api.post<{ data: { imagenUrl?: string | null } }>(
      `/elems-inventario/${id}/imagen`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    invalidateTipo(tipoId);
    return response.data.data.imagenUrl ?? null;
  }

  // Todos los vehículos (tipo 1) recorriendo las páginas (per_page=100), sin tocar byTipo.
  function fetchAllVehiculos(): Promise<VehiculoOption[]> {
    return vehiculosCache.get({}, loadAllVehiculos);
  }

  async function loadAllVehiculos(): Promise<VehiculoOption[]> {
    const fetchPage = async (page: number) => {
      const response = await api.get<{
        data: { items: ElemInventarioResource[]; meta: RawPaginationMeta };
      }>('/elems-inventario', {
        params: { tipo_elemento_inventario_id: 1, page, per_page: 100 },
      });
      return response.data.data;
    };
    const first = await fetchPage(1);
    const rest = await Promise.all(
      Array.from({ length: Math.max(first.meta.last_page - 1, 0) }, (_, i) => fetchPage(i + 2)),
    );
    return [first, ...rest].flatMap((page) =>
      page.items.map((r) => ({
        id: r.id,
        referencia: r.referencia ?? null,
        matricula: r.vehiculo?.matricula ?? null,
        nombre: r.nombre,
      })),
    );
  }

  // Todos los elementos de un tipo que cumplen los filtros, recorriendo las páginas
  // (per_page=100; las posteriores a la primera, en lotes de 5), sin tocar byTipo.
  // Si alguna petición falla se propaga el error y no se devuelve nada parcial.
  async function fetchAllElems(
    tipoId: TipoElemInventarioId,
    filters: ElemsInventarioFilters = {},
  ): Promise<ElemInventario[]> {
    const fetchPage = async (page: number) => {
      const response = await api.get<{
        data: { items: ElemInventarioResource[]; meta: RawPaginationMeta };
      }>('/elems-inventario', {
        params: {
          tipo_elemento_inventario_id: tipoId,
          page,
          per_page: 100,
          ...buildFilterParams(tipoId, filters),
        },
      });
      return response.data.data;
    };
    const first = await fetchPage(1);
    const pages = [first];
    const batchSize = 5;
    for (let start = 2; start <= first.meta.last_page; start += batchSize) {
      const end = Math.min(start + batchSize - 1, first.meta.last_page);
      const batch = await Promise.all(
        Array.from({ length: end - start + 1 }, (_, i) => fetchPage(start + i)),
      );
      pages.push(...batch);
    }
    // Los datos pueden cambiar entre peticiones: se deduplica por id.
    const byId = new Map<number, ElemInventario>();
    for (const page of pages) {
      for (const resource of page.items) byId.set(resource.id, mapElem(resource));
    }
    return [...byId.values()];
  }

  // Maquinaria (tipo 2) asociada a un vehículo, paginada en servidor, sin tocar byTipo.
  // Requiere que el backend admita el filtro vehiculo_id en GET /elems-inventario.
  async function fetchMaquinariaDeVehiculo(
    vehiculoId: number,
    page = 1,
    perPage = 15,
  ): Promise<{ rows: ElemInventario[]; total: number }> {
    const response = await api.get<{
      data: { items: ElemInventarioResource[]; meta: RawPaginationMeta };
    }>('/elems-inventario', {
      params: {
        tipo_elemento_inventario_id: 2,
        page,
        per_page: perPage,
        ...buildFilterParams(2, { vehiculoId }),
      },
    });
    return {
      rows: response.data.data.items.map(mapElem),
      total: mapMeta(response.data.data.meta).total,
    };
  }

  // Búsqueda ligera por nombre en los 3 tipos (máx. 20 por tipo), sin tocar byTipo.
  // Sirve a selectores remotos (p. ej. dispositivo de «hombre caído» de una ruta).
  async function searchElemsByNombre(
    nombre: string,
  ): Promise<{ id: number; nombre: string; referencia: string | null }[]> {
    const tipos: TipoElemInventarioId[] = [1, 2, 3];
    const results = await Promise.all(
      tipos.map((tipoId) =>
        api.get<{ data: { items: ElemInventarioResource[] } }>('/elems-inventario', {
          params: {
            tipo_elemento_inventario_id: tipoId,
            per_page: 20,
            ...buildFilterParams(tipoId, { nombre: nombre.trim() }),
          },
        }),
      ),
    );
    return results
      .flatMap((response) => response.data.data.items.map(mapElem))
      .map((elem) => ({ id: elem.id, nombre: elem.nombre, referencia: elem.referencia }));
  }

  // Busca por referencia exacta (sin distinguir mayúsculas) en los 3 tipos, sin tocar byTipo.
  // El filtro de la API puede ser parcial: la igualdad exacta se comprueba en cliente.
  // Si alguna petición falla se propaga el error y no se devuelve ningún resultado.
  async function findElemByReferencia(referencia: string): Promise<ElemReferenciaMatch | null> {
    const wanted = referencia.trim().toLowerCase();
    const tipos: TipoElemInventarioId[] = [1, 2, 3];
    const results = await Promise.all(
      tipos.map((tipoId) =>
        api.get<{ data: { items: ElemInventarioResource[] } }>('/elems-inventario', {
          params: {
            tipo_elemento_inventario_id: tipoId,
            per_page: 100,
            ...buildFilterParams(tipoId, { referencia: referencia.trim() }),
          },
        }),
      ),
    );
    for (const [i, response] of results.entries()) {
      const match = response.data.data.items
        .map(mapElem)
        .find((elem) => elem.referencia?.trim().toLowerCase() === wanted);
      if (match) return { id: match.id, tipoId: tipos[i]! };
    }
    return null;
  }

  return {
    byTipo,
    fetchElems,
    invalidateTipo,
    fetchElem,
    createElem,
    updateElem,
    desasociarMaquinaria,
    deleteElem,
    uploadImagen,
    fetchAllVehiculos,
    fetchAllElems,
    fetchMaquinariaDeVehiculo,
    findElemByReferencia,
    searchElemsByNombre,
  };
});
