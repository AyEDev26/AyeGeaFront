<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md stock-cabecera">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ t('episStock.title') }}
        </div>
        <div class="row q-gutter-sm">
          <q-btn
            no-caps
            color="primary"
            icon="filter_alt"
            class="elegant-btn"
            :unelevated="filtersVisible"
            :outline="!filtersVisible"
            :label="t('episStock.filters.toggle')"
            :aria-pressed="filtersVisible"
            @click="toggleFilters"
          >
            <q-badge v-if="appliedFiltersCount > 0" color="orange-8" floating rounded>
              {{ appliedFiltersCount }}
            </q-badge>
          </q-btn>
          <q-btn
            unelevated
            no-caps
            color="teal-9"
            icon="download"
            class="elegant-btn"
            :label="t('inventario.export.button')"
            :loading="exporting"
            :disable="stockStore.loading || !!errorMessage || pagination.rowsNumber === 0"
          >
            <q-menu auto-close>
              <q-list dense style="min-width: 150px">
                <q-item clickable @click="exportStock('excel')">
                  <q-item-section avatar>
                    <q-icon name="table_view" color="teal-9" />
                  </q-item-section>
                  <q-item-section>{{ t('inventario.export.excel') }}</q-item-section>
                </q-item>
                <q-item clickable @click="exportStock('pdf')">
                  <q-item-section avatar>
                    <q-icon name="picture_as_pdf" color="teal-9" />
                  </q-item-section>
                  <q-item-section>{{ t('inventario.export.pdf') }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </div>

      <q-slide-transition>
        <div v-show="filtersVisible">
          <div class="row q-col-gutter-sm q-mb-md items-center">
            <div class="col-12 col-sm-4 col-md-3">
              <q-input
                v-model="form.buscar"
                outlined
                dense
                clearable
                debounce="300"
                class="elegant-input"
                :label="t('episStock.filters.buscar')"
                @update:model-value="onFilterChange"
              >
                <template #prepend>
                  <q-icon name="search" />
                </template>
              </q-input>
            </div>
            <div v-for="sel in searchSelects" :key="sel.key" class="col-6 col-sm-4 col-md-2">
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
            <div class="col-auto">
              <q-toggle
                v-model="form.bajoMinimo"
                :label="t('episStock.filters.bajoMinimo')"
                @update:model-value="onFilterChange"
              />
            </div>
            <div class="col-auto">
              <q-toggle
                v-model="form.conStock"
                :label="t('episStock.filters.conStock')"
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
                :label="t('episStock.filters.clear')"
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
          :label="t('episStock.retry')"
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
        :rows="stockStore.items"
        :columns="columns"
        :row-key="epiStockKey"
        :rows-per-page-options="[10, 15, 25, 50]"
        :no-data-label="t('episStock.empty')"
        v-bind="loadingAttrs"
        @request="onRequest"
      >
        <template #body-cell-actions="cell">
          <q-td :props="cell">
            <q-btn
              flat
              round
              dense
              size="sm"
              color="primary"
              icon="swap_vert"
              :to="movimientosRoute(cell.row)"
              :aria-label="t('episStock.actions.verMovimientos')"
            >
              <q-tooltip>{{ t('episStock.actions.verMovimientos') }}</q-tooltip>
            </q-btn>
            <q-btn
              v-if="canCreateMovimiento"
              flat
              round
              dense
              size="sm"
              color="primary"
              icon="add"
              :aria-label="t('episStock.actions.registrarEntrada')"
              @click="openEntrada(cell.row)"
            >
              <q-tooltip>{{ t('episStock.actions.registrarEntrada') }}</q-tooltip>
            </q-btn>
            <q-btn
              v-if="canCreateMovimiento"
              flat
              round
              dense
              size="sm"
              color="primary"
              icon="north_east"
              :disable="cell.row.stock <= 0"
              :aria-label="t('episStock.actions.registrarSalida')"
              @click="openSalida(cell.row)"
            >
              <q-tooltip>{{ t('episStock.actions.registrarSalida') }}</q-tooltip>
            </q-btn>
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
        <template #body-cell-stock="cell">
          <q-td
            :props="cell"
            class="text-weight-bold"
            :class="{ 'text-negative': cell.row.bajoMinimo }"
          >
            {{ cell.value }}
          </q-td>
        </template>
        <template #body-cell-estado="cell">
          <q-td :props="cell">
            <q-chip
              v-if="cell.row.bajoMinimo"
              dense
              square
              class="q-ma-none text-weight-medium"
              color="negative"
              text-color="white"
              icon="warning"
            >
              {{ cell.value }}
            </q-chip>
            <template v-else>{{ cell.value }}</template>
          </q-td>
        </template>
      </q-table>

      <EpiEntradaDialog
        v-model="entradaVisible"
        :epi-id="entradaRow?.epi.id"
        :almacen-id="entradaRow?.almacen.id"
        @saved="onMovimientoSaved"
      />
      <EpiSalidaDialog
        v-model="salidaVisible"
        :epi-id="salidaRow?.epi.id"
        :almacen-id="salidaRow?.almacen.id"
        @saved="onMovimientoSaved"
      />
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type Ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { useEpiStockExport } from '@/composables/useEpiStockExport';
import {
  epiStockKey,
  useEpisStockStore,
  type EpiStock,
  type EpisStockFilters,
} from '@/stores/episStock';
import { useAlmacenesStore } from '@/stores/almacenes';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { useAuthStore } from '@/stores/auth';
import { getApiErrorMessage } from '@/utils/api-error';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';
import EpiEntradaDialog from '@/components/movimientos/EpiEntradaDialog.vue';
import EpiSalidaDialog from '@/components/movimientos/EpiSalidaDialog.vue';

const EMPTY = '—';

const $q = useQuasar();
const { t } = useI18n();
const auth = useAuthStore();
const stockStore = useEpisStockStore();
const almacenesStore = useAlmacenesStore();
const elemsStore = useElemsInventarioStore();

// --- Filtros -----------------------------------------------------------------

interface FormState {
  buscar: string | null;
  elemInventarioId: number | null;
  almacenId: number | null;
  bajoMinimo: boolean;
  conStock: boolean;
}

function emptyForm(): FormState {
  return {
    buscar: null,
    elemInventarioId: null,
    almacenId: null,
    bajoMinimo: false,
    conStock: false,
  };
}

const form = ref<FormState>(emptyForm()) as Ref<FormState>;

function buildFilters(): EpisStockFilters {
  const f = form.value;
  const buscar = f.buscar?.trim();
  return {
    ...(buscar ? { buscar } : {}),
    ...(f.elemInventarioId != null ? { elemInventarioId: f.elemInventarioId } : {}),
    ...(f.almacenId != null ? { almacenId: f.almacenId } : {}),
    ...(f.bajoMinimo ? { bajoMinimo: true } : {}),
    ...(f.conStock ? { conStock: true } : {}),
  };
}

const appliedFiltersCount = computed(() => Object.keys(buildFilters()).length);

// Visibilidad del formulario (como en SPEC 22): '1' visible; cualquier otro valor, oculto.
const FILTERS_STORAGE_KEY = 'epiStock:filtros-visibles';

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
  function nameOf(id: number) {
    return all.value.find((o) => o.id === id)?.nombre;
  }
  return { shown, setAll, onFilter, nameOf };
}

const epiSelect = createSelectOptions();
const almacenSelect = createSelectOptions();

const searchSelects = computed(() => [
  { key: 'elemInventarioId' as const, label: t('episStock.filters.epi'), select: epiSelect },
  { key: 'almacenId' as const, label: t('episStock.filters.almacen'), select: almacenSelect },
]);

// Si una lista no está disponible se avisa; «Buscar» sigue funcionando.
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
  if (results.some((r) => r.status === 'rejected')) {
    $q.notify({ type: 'warning', message: t('episStock.optionsError') });
  }
}

// --- Tabla -------------------------------------------------------------------

function estado(row: EpiStock) {
  if (row.bajoMinimo) return t('episStock.estado.bajoMinimo');
  return row.stockMinimo == null ? EMPTY : t('episStock.estado.correcto');
}

function movimientosRoute(row: EpiStock) {
  return {
    path: '/movimientos-epis',
    query: { epi: row.epi.id, almacen: row.almacen.id, desde: 'stock' },
  };
}

// Sin ordenación: se respeta el orden de la API (EPI y almacén).
const columns = computed<QTableColumn<EpiStock>[]>(() => {
  const col = (
    name: string,
    field: (row: EpiStock) => string | number,
    align: 'left' | 'right' = 'left',
  ): QTableColumn<EpiStock> => ({
    name,
    label: t(`episStock.columns.${name}`),
    field,
    align,
  });
  return [
    { name: 'actions', label: t('episStock.columns.actions'), field: () => '', align: 'center' },
    col('epi', (r) => r.epi.nombre),
    col('almacen', (r) => r.almacen.nombre),
    col('stock', (r) => r.stock, 'right'),
    col('stockMinimo', (r) => r.stockMinimo ?? EMPTY, 'right'),
    col('estado', estado),
  ];
});

const pagination = ref({ page: 1, rowsPerPage: 15, rowsNumber: 0 });
const errorMessage = ref<string | null>(null);
const loadingAttrs = useDelayedLoading(() => stockStore.loading);

// Una respuesta tardía se descarta si ya se lanzó otra petición.
let requestSeq = 0;

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  // Se refleja ya la página pedida para que «Reintentar» repita la misma.
  pagination.value = { ...pagination.value, page, rowsPerPage: perPage };
  try {
    await stockStore.fetchStock(page, perPage, buildFilters());
    if (seq !== requestSeq) return;
    const meta = stockStore.meta;
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('episStock.fetchError'));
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

// --- Exportación -------------------------------------------------------------

const { exporting, exportStock } = useEpiStockExport({
  filters: buildFilters,
  epiName: epiSelect.nameOf,
  almacenName: almacenSelect.nameOf,
  estado,
});

// --- Entradas y salidas ------------------------------------------------------

const canCreateMovimiento = computed(() => auth.hasPermission('epis_movimientos.crear'));
const entradaVisible = ref(false);
const entradaRow = ref<EpiStock | null>(null);

function openEntrada(row: EpiStock) {
  entradaRow.value = row;
  entradaVisible.value = true;
}

const salidaVisible = ref(false);
const salidaRow = ref<EpiStock | null>(null);

function openSalida(row: EpiStock) {
  salidaRow.value = row;
  salidaVisible.value = true;
}

async function onMovimientoSaved() {
  await reload();
  // Con «Solo bajo mínimo» la fila puede salir del resultado y dejar la página vacía.
  const { page, rowsPerPage } = pagination.value;
  if (!errorMessage.value && page > 1 && stockStore.items.length === 0) {
    await load(page - 1, rowsPerPage);
  }
}

onMounted(() => {
  stockStore.items = [];
  void loadSelectOptions();
  void reload();
});
</script>

<style scoped>
.stock-cabecera {
  gap: 8px;
}
</style>
