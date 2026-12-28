<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ t('episPedidos.title') }}
        </div>
        <q-btn
          v-if="auth.hasPermission('epis_pedidos.crear')"
          unelevated
          no-caps
          color="primary"
          icon="add"
          class="elegant-btn"
          :label="t('episPedidos.addButton')"
          to="/pedidos-epis/nuevo"
        />
      </div>

      <div class="row q-col-gutter-sm q-mb-md items-start">
        <div class="col-12 col-sm-6 col-md-3">
          <q-input
            v-model="form.buscar"
            outlined
            dense
            clearable
            debounce="400"
            class="elegant-input"
            :label="t('episPedidos.filters.buscar')"
            @update:model-value="onFilterChange"
          >
            <template #prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <q-select
            v-model="form.estadoId"
            outlined
            dense
            clearable
            emit-value
            map-options
            option-value="id"
            option-label="nombre"
            class="elegant-input"
            :options="estados"
            :label="t('episPedidos.filters.estado')"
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
        <div class="col-6 col-sm-3 col-md-2">
          <q-input
            v-model="form.fechaDesde"
            outlined
            dense
            clearable
            stack-label
            type="date"
            class="elegant-input"
            :label="t('episPedidos.filters.fechaDesde')"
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
            :label="t('episPedidos.filters.fechaHasta')"
            @update:model-value="onFilterChange"
          />
        </div>
        <div v-if="hasFilters" class="col-auto">
          <q-btn
            flat
            no-caps
            dense
            color="primary"
            icon="filter_alt_off"
            class="q-px-sm"
            :label="t('episPedidos.filters.clear')"
            @click="clearFilters"
          />
        </div>
      </div>

      <div v-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
        <div class="text-red-9 text-center">{{ errorMessage }}</div>
        <q-btn
          flat
          no-caps
          color="primary"
          icon="refresh"
          :label="t('episPedidos.retry')"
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
        :rows="pedidosStore.items"
        :columns="columns"
        row-key="id"
        :rows-per-page-options="[10, 15, 25, 50]"
        :no-data-label="t('episPedidos.empty')"
        v-bind="loadingAttrs"
        @request="onRequest"
      >
        <template #body-cell-actions="cell">
          <q-td :props="cell">
            <!-- Cada acción tiene su hueco fijo, se muestre o no, para que queden alineadas. -->
            <div class="row no-wrap justify-center q-gutter-x-sm">
              <span class="pedido-accion">
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  color="primary"
                  icon="visibility"
                  :to="`/pedidos-epis/${cell.row.id}`"
                  :aria-label="t('episPedidos.actions.view')"
                >
                  <q-tooltip>{{ t('episPedidos.actions.view') }}</q-tooltip>
                </q-btn>
              </span>
              <span v-if="canCancel" class="pedido-accion">
                <q-btn
                  v-if="pedidoAnulable(cell.row)"
                  flat
                  round
                  dense
                  size="sm"
                  color="orange-9"
                  icon="block"
                  :aria-label="t('episPedidos.actions.cancel')"
                  @click="openCancel(cell.row)"
                >
                  <q-tooltip>{{ t('episPedidos.actions.cancel') }}</q-tooltip>
                </q-btn>
              </span>
              <span v-if="canDelete" class="pedido-accion">
                <q-btn
                  v-if="pedidoAnulable(cell.row)"
                  flat
                  round
                  dense
                  size="sm"
                  color="negative"
                  icon="delete"
                  :aria-label="t('episPedidos.actions.delete')"
                  @click="confirmDelete(cell.row)"
                >
                  <q-tooltip>{{ t('episPedidos.actions.delete') }}</q-tooltip>
                </q-btn>
              </span>
            </div>
          </q-td>
        </template>
        <template #body-cell-codigo="cell">
          <q-td :props="cell">
            <router-link
              :to="`/pedidos-epis/${cell.row.id}`"
              class="text-primary text-weight-medium"
            >
              {{ cell.row.codigo }}
            </router-link>
          </q-td>
        </template>
        <template #body-cell-estado="cell">
          <q-td :props="cell">
            <q-chip
              dense
              square
              class="q-ma-none text-weight-medium"
              :color="estadoPedidoColor(cell.row.estado.id)"
              text-color="white"
            >
              {{ cell.row.estado.nombre }}
            </q-chip>
          </q-td>
        </template>
      </q-table>

      <EpiPedidoCancelarDialog v-model="cancelVisible" :pedido="cancelTarget" @cancelled="reload" />
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type Ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import {
  useEpisPedidosStore,
  type CodigoNombre,
  type EpiPedido,
  type EpisPedidosFilters,
} from '@/stores/episPedidos';
import { useProveedoresStore } from '@/stores/proveedores';
import { useAlmacenesStore } from '@/stores/almacenes';
import { useAuthStore } from '@/stores/auth';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDate } from '@/utils/date';
import { estadoPedidoColor, formatEuros, pedidoAnulable } from '@/utils/epi-pedido-presentacion';
import { useEpiPedidoEliminar } from '@/composables/useEpiPedidoEliminar';
import EpiPedidoCancelarDialog from '@/components/pedidos/EpiPedidoCancelarDialog.vue';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';

const EMPTY = '—';

const $q = useQuasar();
const { t, locale } = useI18n();
const auth = useAuthStore();
const pedidosStore = useEpisPedidosStore();
const proveedoresStore = useProveedoresStore();
const almacenesStore = useAlmacenesStore();
const elemsStore = useElemsInventarioStore();

// --- Filtros -----------------------------------------------------------------

type SearchSelectKey = 'proveedorId' | 'almacenId' | 'elemInventarioId';

interface FormState {
  buscar: string | null;
  estadoId: number | null;
  proveedorId: number | null;
  almacenId: number | null;
  elemInventarioId: number | null;
  fechaDesde: string | null;
  fechaHasta: string | null;
}

function emptyForm(): FormState {
  return {
    buscar: '',
    estadoId: null,
    proveedorId: null,
    almacenId: null,
    elemInventarioId: null,
    fechaDesde: null,
    fechaHasta: null,
  };
}

const form = ref<FormState>(emptyForm());

function buildFilters(): EpisPedidosFilters {
  const f = form.value;
  const buscar = f.buscar?.trim();
  return {
    ...(buscar ? { buscar } : {}),
    ...(f.estadoId != null ? { estadoId: f.estadoId } : {}),
    ...(f.proveedorId != null ? { proveedorId: f.proveedorId } : {}),
    ...(f.almacenId != null ? { almacenId: f.almacenId } : {}),
    ...(f.elemInventarioId != null ? { elemInventarioId: f.elemInventarioId } : {}),
    ...(f.fechaDesde ? { fechaDesde: f.fechaDesde } : {}),
    ...(f.fechaHasta ? { fechaHasta: f.fechaHasta } : {}),
  };
}

const hasFilters = computed(() => Object.keys(buildFilters()).length > 0);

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

const proveedorSelect = createSelectOptions();
const almacenSelect = createSelectOptions();
const epiSelect = createSelectOptions();

const searchSelects = computed<
  { key: SearchSelectKey; label: string; select: ReturnType<typeof createSelectOptions> }[]
>(() => [
  { key: 'proveedorId', label: t('episPedidos.filters.proveedor'), select: proveedorSelect },
  { key: 'almacenId', label: t('episPedidos.filters.almacen'), select: almacenSelect },
  { key: 'elemInventarioId', label: t('episPedidos.filters.epi'), select: epiSelect },
]);

const estados = ref<CodigoNombre[]>([]);

function notifyOptionsError() {
  $q.notify({ type: 'warning', message: t('episPedidos.optionsError') });
}

async function loadEstados() {
  try {
    estados.value = await pedidosStore.fetchEstados();
  } catch {
    notifyOptionsError();
  }
}

// Un fallo de carga de un select (p. ej. 403 por permisos) deja su lista vacía con un aviso.
async function loadSelectOptions() {
  const results = await Promise.allSettled([
    proveedoresStore.fetchAllProveedores().then(proveedorSelect.setAll),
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

// --- Tabla -------------------------------------------------------------------

// Sin ordenación: se respeta el orden de la API (los más recientes primero).
const columns = computed<QTableColumn<EpiPedido>[]>(() => {
  const col = (
    name: string,
    field: (row: EpiPedido) => string | number,
    align: 'left' | 'right' = 'left',
  ): QTableColumn<EpiPedido> => ({
    name,
    label: t(`episPedidos.columns.${name}`),
    field,
    align,
  });
  return [
    { name: 'actions', label: t('episPedidos.columns.actions'), field: 'id', align: 'center' },
    col('codigo', (r) => r.codigo),
    col('referenciaProveedor', (r) => r.referenciaProveedor ?? EMPTY),
    col('fecha', (r) => formatDate(r.fecha, locale.value)),
    col('fechaPrevista', (r) => formatDate(r.fechaPrevista, locale.value)),
    col('proveedor', (r) => r.proveedor.nombre),
    col('almacen', (r) => r.almacen.nombre),
    col('estado', (r) => r.estado.nombre),
    col('numLineas', (r) => r.numLineas, 'right'),
    col('total', (r) => formatEuros(r.total, locale.value), 'right'),
  ];
});

const pagination = ref({ page: 1, rowsPerPage: 15, rowsNumber: 0 });
const errorMessage = ref<string | null>(null);
const loadingAttrs = useDelayedLoading(() => pedidosStore.loading);

// Una respuesta tardía se descarta si ya se lanzó otra petición.
let requestSeq = 0;

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  // Se refleja ya la página pedida para que «Reintentar» repita la misma.
  pagination.value = { ...pagination.value, page, rowsPerPage: perPage };
  try {
    await pedidosStore.fetchPedidos(page, perPage, buildFilters());
    if (seq !== requestSeq) return;
    const meta = pedidosStore.meta;
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('episPedidos.fetchError'));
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

// --- Cancelar y eliminar -----------------------------------------------------

const canCancel = computed(() => auth.hasPermission('epis_pedidos.editar'));
const canDelete = computed(() => auth.hasPermission('epis_pedidos.eliminar'));

const cancelVisible = ref(false);
const cancelTarget = ref<EpiPedido | null>(null);

function openCancel(pedido: EpiPedido) {
  cancelTarget.value = pedido;
  cancelVisible.value = true;
}

const confirmDelete = useEpiPedidoEliminar(() => {
  // Si era la única fila de una página posterior a la primera, se retrocede una.
  const { page, rowsPerPage } = pagination.value;
  const wasLastOnPage = pedidosStore.items.length === 1 && page > 1;
  void load(wasLastOnPage ? page - 1 : page, rowsPerPage);
});

// Los nombres de estado vienen traducidos de la API: al cambiar de idioma se piden de nuevo.
watch(locale, () => {
  void loadEstados();
  void reload();
});

onMounted(() => {
  pedidosStore.items = [];
  void loadEstados();
  void loadSelectOptions();
  void reload();
});
</script>

<style scoped>
.pedido-accion {
  display: inline-flex;
  justify-content: center;
  width: 28px;
}
</style>
