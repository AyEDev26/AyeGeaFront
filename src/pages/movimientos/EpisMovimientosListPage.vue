<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md movimientos-cabecera">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ t('episMovimientos.title') }}
        </div>
        <div class="row q-gutter-sm">
          <q-btn
            no-caps
            color="primary"
            icon="filter_alt"
            class="elegant-btn"
            :unelevated="filtersVisible"
            :outline="!filtersVisible"
            :label="t('episMovimientos.filters.toggle')"
            :aria-pressed="filtersVisible"
            @click="toggleFilters"
          >
            <q-badge v-if="appliedFiltersCount > 0" color="orange-8" floating rounded>
              {{ appliedFiltersCount }}
            </q-badge>
          </q-btn>
          <q-btn
            v-if="auth.hasPermission('epis_movimientos.crear')"
            unelevated
            no-caps
            color="primary"
            icon="add"
            class="elegant-btn"
            :label="t('episMovimientos.addButton')"
            @click="entradaVisible = true"
          />
          <q-btn
            v-if="auth.hasPermission('epis_movimientos.crear')"
            unelevated
            no-caps
            color="primary"
            icon="north_east"
            class="elegant-btn"
            :label="t('episMovimientos.salidaButton')"
            @click="salidaVisible = true"
          />
        </div>
      </div>

      <q-slide-transition>
        <div v-show="filtersVisible">
          <div class="row q-col-gutter-sm q-mb-md items-start">
            <div class="col-6 col-sm-3 col-md-2">
              <q-select
                v-model="form.sentido"
                outlined
                dense
                clearable
                emit-value
                map-options
                class="elegant-input"
                :options="sentidoOptions"
                :label="t('episMovimientos.filters.sentido')"
                @update:model-value="onFilterChange"
              />
            </div>
            <div class="col-6 col-sm-3 col-md-2">
              <q-select
                v-model="form.tipoId"
                outlined
                dense
                clearable
                emit-value
                map-options
                option-value="id"
                option-label="nombre"
                class="elegant-input"
                :options="tipos"
                :label="t('episMovimientos.filters.tipo')"
                @update:model-value="onFilterChange"
              />
            </div>
            <div v-for="sel in searchSelects" :key="sel.key" class="col-6 col-sm-3 col-md-2">
              <q-select
                v-model="form[sel.key]"
                outlined
                dense
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="nombre"
                class="elegant-input"
                :options="sel.select.shown.value"
                :label="sel.label"
                @filter="sel.select.onFilter"
                @update:model-value="onFilterChange"
              />
            </div>
            <div v-if="canViewPedido" class="col-6 col-sm-3 col-md-2">
              <!-- Sin emit-value: el pedido elegido conserva su código aunque cambien las opciones. -->
              <q-select
                v-model="form.pedido"
                outlined
                dense
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="300"
                option-value="id"
                option-label="codigo"
                class="elegant-input"
                :options="pedidoOptions"
                :label="t('episMovimientos.filters.pedido')"
                @filter="onPedidoFilter"
                @update:model-value="onFilterChange"
              />
            </div>
            <div class="col-6 col-sm-3 col-md-2">
              <q-input
                v-model="form.fechaDesde"
                outlined
                dense
                clearable
                stack-label
                type="date"
                class="elegant-input"
                :label="t('episMovimientos.filters.fechaDesde')"
                @update:model-value="onFilterChange"
              />
            </div>
            <div class="col-6 col-sm-3 col-md-2">
              <q-input
                v-model="form.fechaHasta"
                outlined
                dense
                clearable
                stack-label
                type="date"
                class="elegant-input"
                :label="t('episMovimientos.filters.fechaHasta')"
                @update:model-value="onFilterChange"
              />
            </div>
            <div v-if="appliedFiltersCount > 0" class="col-auto">
              <q-btn
                flat
                no-caps
                dense
                color="primary"
                icon="filter_alt_off"
                class="q-px-sm"
                :label="t('episMovimientos.filters.clear')"
                @click="clearFilters"
              />
            </div>
          </div>
        </div>
      </q-slide-transition>

      <div v-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
        <div class="text-red-9 text-center">{{ errorMessage }}</div>
        <q-btn
          flat
          no-caps
          color="primary"
          icon="refresh"
          :label="t('episMovimientos.retry')"
          @click="reload"
        />
      </div>

      <q-table
        v-else
        v-model:pagination="pagination"
        flat
        bordered
        dense
        class="elegant-table"
        :rows="movimientosStore.items"
        :columns="columns"
        row-key="id"
        :rows-per-page-options="[10, 15, 25, 50]"
        :no-data-label="t('episMovimientos.empty')"
        v-bind="loadingAttrs"
        @request="onRequest"
      >
        <template #body-cell-actions="cell">
          <q-td :props="cell">
            <q-btn
              v-if="cell.row.eliminable"
              flat
              round
              dense
              size="sm"
              color="negative"
              icon="delete"
              :aria-label="t(eliminarKey(cell.row, 'action'))"
              @click="confirmDelete(cell.row)"
            >
              <q-tooltip>{{ t(eliminarKey(cell.row, 'action')) }}</q-tooltip>
            </q-btn>
          </q-td>
        </template>
        <template #body-cell-sentido="cell">
          <q-td :props="cell">
            <q-chip
              dense
              square
              class="q-ma-none text-weight-medium"
              :color="esEntrada(cell.row) ? 'positive' : 'orange-9'"
              text-color="white"
              :icon="esEntrada(cell.row) ? 'south_west' : 'north_east'"
            >
              {{ cell.value }}
            </q-chip>
          </q-td>
        </template>
        <template #body-cell-epi="cell">
          <q-td :props="cell">
            <div class="text-weight-medium">{{ cell.row.epi.nombre }}</div>
            <div v-if="cell.row.epi.referencia" class="text-caption text-grey-7">
              {{ cell.row.epi.referencia }}
            </div>
          </q-td>
        </template>
        <template #body-cell-cantidad="cell">
          <q-td
            :props="cell"
            class="text-weight-bold"
            :class="esEntrada(cell.row) ? 'text-positive' : 'text-orange-9'"
          >
            {{ cell.value }}
          </q-td>
        </template>
        <template #body-cell-pedido="cell">
          <q-td :props="cell">
            <router-link
              v-if="cell.row.pedido && canViewPedido"
              :to="`/pedidos-epis/${cell.row.pedido.id}`"
              class="text-primary text-weight-medium"
            >
              {{ cell.value }}
            </router-link>
            <template v-else>{{ cell.value }}</template>
          </q-td>
        </template>
        <template #body-cell-comentario="cell">
          <q-td :props="cell">
            <div class="movimiento-comentario">{{ cell.value }}</div>
          </q-td>
        </template>
      </q-table>

      <EpiEntradaDialog v-model="entradaVisible" @saved="onMovimientoSaved" />
      <EpiSalidaDialog v-model="salidaVisible" @saved="onMovimientoSaved" />
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type Ref } from 'vue';
import { isAxiosError } from 'axios';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import {
  useEpisMovimientosStore,
  type EpiMovimiento,
  type EpiMovimientoTipo,
  type EpisMovimientosFilters,
} from '@/stores/episMovimientos';
import { useEpisPedidosStore, type EpiPedido } from '@/stores/episPedidos';
import { useAlmacenesStore } from '@/stores/almacenes';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { useUsersStore } from '@/stores/users';
import { useAuthStore } from '@/stores/auth';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDateTime } from '@/utils/date';
import { formatEuros } from '@/utils/epi-pedido-presentacion';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';
import EpiEntradaDialog from '@/components/movimientos/EpiEntradaDialog.vue';
import EpiSalidaDialog from '@/components/movimientos/EpiSalidaDialog.vue';

const EMPTY = '—';

const $q = useQuasar();
const { t, locale } = useI18n();
const auth = useAuthStore();
const route = useRoute();
const movimientosStore = useEpisMovimientosStore();
const pedidosStore = useEpisPedidosStore();
const almacenesStore = useAlmacenesStore();
const elemsStore = useElemsInventarioStore();
const usersStore = useUsersStore();

const canViewPedido = computed(() => auth.hasPermission('epis_pedidos.ver'));

const canDelete = computed(() => auth.hasPermission('epis_movimientos.eliminar'));

function esEntrada(movimiento: EpiMovimiento) {
  return movimiento.tipo.signo === 1;
}

function sentidoDe(movimiento: EpiMovimiento) {
  return esEntrada(movimiento) ? 'entrada' : 'salida';
}

// Los textos del borrado cambian según sea una entrada o una salida.
function eliminarKey(movimiento: EpiMovimiento, key: string) {
  return `episMovimientos.eliminar.${sentidoDe(movimiento)}.${key}`;
}

// --- Filtros -----------------------------------------------------------------

interface FormState {
  sentido: 'entrada' | 'salida' | null;
  tipoId: number | null;
  elemInventarioId: number | null;
  almacenId: number | null;
  usuarioId: number | null;
  pedido: EpiPedido | null;
  fechaDesde: string | null;
  fechaHasta: string | null;
}

function emptyForm(): FormState {
  return {
    sentido: null,
    tipoId: null,
    elemInventarioId: null,
    almacenId: null,
    usuarioId: null,
    pedido: null,
    fechaDesde: null,
    fechaHasta: null,
  };
}

const form = ref<FormState>(emptyForm()) as Ref<FormState>;

function buildFilters(): EpisMovimientosFilters {
  const f = form.value;
  return {
    ...(f.sentido ? { sentido: f.sentido } : {}),
    ...(f.tipoId != null ? { tipoId: f.tipoId } : {}),
    ...(f.elemInventarioId != null ? { elemInventarioId: f.elemInventarioId } : {}),
    ...(f.almacenId != null ? { almacenId: f.almacenId } : {}),
    ...(f.usuarioId != null ? { usuarioId: f.usuarioId } : {}),
    ...(f.pedido ? { pedidoId: f.pedido.id } : {}),
    ...(f.fechaDesde ? { fechaDesde: f.fechaDesde } : {}),
    ...(f.fechaHasta ? { fechaHasta: f.fechaHasta } : {}),
  };
}

const appliedFiltersCount = computed(() => Object.keys(buildFilters()).length);

// Visibilidad del formulario (como en SPEC 22): '1' visible; cualquier otro valor, oculto.
const FILTERS_STORAGE_KEY = 'episMovimientos:filtros-visibles';

function readFiltersVisible(): boolean {
  try {
    return localStorage.getItem(FILTERS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

const filtersVisible = ref(readFiltersVisible());

function toggleFilters() {
  filtersVisible.value = !filtersVisible.value;
  try {
    localStorage.setItem(FILTERS_STORAGE_KEY, filtersVisible.value ? '1' : '0');
  } catch {
    // Sin localStorage la preferencia solo vive en memoria.
  }
}

// Id recibido en la URL; lo que no sea un número se ignora.
function queryId(name: string): number | null {
  const value = route.query[name];
  return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : null;
}

// Filtros pedidos desde «Stock de EPIs». El panel se muestra sin cambiar la preferencia guardada.
function applyQueryFilters() {
  const elemInventarioId = queryId('epi');
  const almacenId = queryId('almacen');
  if (elemInventarioId == null && almacenId == null) return;
  form.value = { ...form.value, elemInventarioId, almacenId };
  filtersVisible.value = true;
}

const sentidoOptions = computed(() =>
  (['entrada', 'salida'] as const).map((value) => ({
    value,
    label: t(`episMovimientos.sentido.${value}`),
  })),
);

interface NamedOption {
  id: number;
  nombre: string;
}

function createSelectOptions() {
  const all = ref<NamedOption[]>([]) as Ref<NamedOption[]>;
  const shown = ref<NamedOption[]>([]) as Ref<NamedOption[]>;
  function setAll(options: NamedOption[]) {
    all.value = options;
    shown.value = options;
  }
  function onFilter(val: string, update: (callback: () => void) => void) {
    update(() => {
      const needle = val.trim().toLowerCase();
      shown.value = needle
        ? all.value.filter((o) => o.nombre.toLowerCase().includes(needle))
        : all.value;
    });
  }
  return { shown, setAll, onFilter };
}

const epiSelect = createSelectOptions();
const almacenSelect = createSelectOptions();
const usuarioSelect = createSelectOptions();

// «Entregado a» se muestra salvo que la API niegue la lista de usuarios (403).
const usuarioFilterVisible = ref(true);

type SearchSelectKey = 'elemInventarioId' | 'almacenId' | 'usuarioId';

const searchSelects = computed(() => {
  const selects: {
    key: SearchSelectKey;
    label: string;
    select: ReturnType<typeof createSelectOptions>;
  }[] = [
    { key: 'elemInventarioId', label: t('episMovimientos.filters.epi'), select: epiSelect },
    { key: 'almacenId', label: t('episMovimientos.filters.almacen'), select: almacenSelect },
  ];
  if (usuarioFilterVisible.value) {
    selects.push({
      key: 'usuarioId',
      label: t('episMovimientos.filters.usuario'),
      select: usuarioSelect,
    });
  }
  return selects;
});

function notifyOptionsError() {
  $q.notify({ type: 'warning', message: t('episMovimientos.optionsError') });
}

const tipos = ref<EpiMovimientoTipo[]>([]);

async function loadTipos() {
  try {
    tipos.value = await movimientosStore.fetchTipos();
  } catch {
    notifyOptionsError();
  }
}

async function loadUsuarios() {
  try {
    const users = await usersStore.fetchUsersSelector();
    usuarioSelect.setAll(users.map((u) => ({ id: u.id, nombre: u.name })));
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 403) usuarioFilterVisible.value = false;
    else notifyOptionsError();
  }
}

async function loadSelectOptions() {
  const results = await Promise.allSettled([
    almacenesStore.fetchAllAlmacenes().then(almacenSelect.setAll),
    elemsStore.fetchAllElems(3).then((epis) =>
      epiSelect.setAll(
        epis.map((e) => ({
          id: e.id,
          nombre: e.referencia ? `${e.nombre} (${e.referencia})` : e.nombre,
        })),
      ),
    ),
  ]);
  if (results.some((r) => r.status === 'rejected')) notifyOptionsError();
}

const pedidoOptions = ref<EpiPedido[]>([]) as Ref<EpiPedido[]>;

async function onPedidoFilter(
  val: string,
  update: (callback: () => void) => void,
  abort: () => void,
) {
  try {
    const pedidos = await pedidosStore.searchPedidos(val.trim());
    update(() => {
      pedidoOptions.value = pedidos;
    });
  } catch {
    abort();
    notifyOptionsError();
  }
}

// --- Tabla -------------------------------------------------------------------

// Sin ordenación: se respeta el orden de la API (los más recientes primero).
const columns = computed<QTableColumn<EpiMovimiento>[]>(() => {
  const col = (
    name: string,
    field: (row: EpiMovimiento) => string | number,
    align: 'left' | 'right' = 'left',
  ): QTableColumn<EpiMovimiento> => ({
    name,
    label: t(`episMovimientos.columns.${name}`),
    field,
    align,
  });
  const euros = (value: number | null) =>
    value == null ? EMPTY : formatEuros(value, locale.value);
  const actions: QTableColumn<EpiMovimiento>[] = canDelete.value
    ? [
        {
          name: 'actions',
          label: t('episMovimientos.columns.actions'),
          field: 'id',
          align: 'center',
        },
      ]
    : [];
  return [
    col('fecha', (r) => formatDateTime(r.fecha, locale.value)),
    col('sentido', (r) => t(`episMovimientos.sentido.${sentidoDe(r)}`)),
    col('tipo', (r) => r.tipo.nombre),
    col('epi', (r) => r.epi.nombre),
    col('almacen', (r) => r.almacen.nombre),
    col('pedido', (r) => r.pedido?.codigo ?? EMPTY),
    col('cantidad', (r) => `${esEntrada(r) ? '+' : '−'}${r.cantidad}`, 'right'),
    col('precioUnitario', (r) => euros(r.precioUnitario), 'right'),
    col('importe', (r) => euros(r.importe), 'right'),
    col('usuario', (r) => r.usuario?.name ?? EMPTY),
    col('registradoPor', (r) => r.registradoPor?.name ?? EMPTY),
    col('comentario', (r) => r.comentario ?? EMPTY),
    ...actions,
  ];
});

const pagination = ref({ page: 1, rowsPerPage: 15, rowsNumber: 0 });
const errorMessage = ref<string | null>(null);
const loadingAttrs = useDelayedLoading(() => movimientosStore.loading);

// Una respuesta tardía se descarta si ya se lanzó otra petición.
let requestSeq = 0;

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  // Se refleja ya la página pedida para que «Reintentar» repita la misma.
  pagination.value = { ...pagination.value, page, rowsPerPage: perPage };
  try {
    await movimientosStore.fetchMovimientos(page, perPage, buildFilters());
    if (seq !== requestSeq) return;
    const meta = movimientosStore.meta;
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('episMovimientos.fetchError'));
  }
}

function reload() {
  return load(pagination.value.page, pagination.value.rowsPerPage);
}

function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  return load(requestProps.pagination.page, requestProps.pagination.rowsPerPage);
}

function onFilterChange() {
  return load(1, pagination.value.rowsPerPage);
}

function clearFilters() {
  form.value = emptyForm();
  return onFilterChange();
}

const entradaVisible = ref(false);
const salidaVisible = ref(false);

// El historial va de más reciente a más antiguo: el movimiento nuevo se busca desde la página 1.
function onMovimientoSaved() {
  return load(1, pagination.value.rowsPerPage);
}

// --- Borrado -----------------------------------------------------------------

// Un error (p. ej. 422 por falta de stock) solo avisa: la fila se mantiene.
async function remove(movimiento: EpiMovimiento) {
  try {
    await movimientosStore.deleteMovimiento(movimiento.id);
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t(eliminarKey(movimiento, 'error'))),
    });
    return;
  }
  $q.notify({ type: 'positive', color: 'teal-9', message: t(eliminarKey(movimiento, 'success')) });
  // Si era la única fila de una página posterior a la primera, se retrocede una.
  const { page, rowsPerPage } = pagination.value;
  const wasLastOnPage = movimientosStore.items.length === 1 && page > 1;
  await load(wasLastOnPage ? page - 1 : page, rowsPerPage);
}

function confirmDelete(movimiento: EpiMovimiento) {
  $q.dialog({
    title: t(eliminarKey(movimiento, 'title')),
    message: t(eliminarKey(movimiento, 'message'), {
      cantidad: movimiento.cantidad,
      epi: movimiento.epi.nombre,
      almacen: movimiento.almacen.nombre,
    }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void remove(movimiento);
  });
}

// Los nombres de tipo vienen traducidos de la API: al cambiar de idioma se piden de nuevo.
watch(locale, () => {
  void loadTipos();
  void reload();
});

onMounted(() => {
  movimientosStore.items = [];
  applyQueryFilters();
  void loadTipos();
  void loadSelectOptions();
  void loadUsuarios();
  void reload();
});
</script>

<style scoped>
.movimientos-cabecera {
  gap: 8px;
}

.movimiento-comentario {
  min-width: 160px;
  max-width: 280px;
  white-space: normal;
}
</style>
