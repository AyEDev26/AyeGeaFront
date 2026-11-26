<template>
  <div v-if="!canView" class="text-grey-7 text-center q-py-lg">
    <q-icon name="lock" size="sm" class="q-mr-xs" />
    {{ t('inventarioIntervenciones.noAccess') }}
  </div>

  <div v-else-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
    <div class="text-red-9 text-center">{{ errorMessage }}</div>
    <q-btn
      flat
      no-caps
      color="primary"
      icon="refresh"
      :label="t('inventarioIntervenciones.retry')"
      @click="reload"
    />
  </div>

  <div v-else>
    <div class="row q-col-gutter-sm q-mb-md items-start">
      <div class="col-12 col-sm-6 col-md-3">
        <q-select
          v-model="tipoTareaId"
          outlined
          dense
          clearable
          use-input
          emit-value
          map-options
          input-debounce="300"
          class="elegant-input"
          :label="t('inventarioIntervenciones.filters.tipoTarea')"
          :options="tipoOptions"
          :loading="searchingTipos"
          @filter="onFilterTipos"
          @update:model-value="onTipoFilterChange"
        />
      </div>
      <div class="col-6 col-sm-3 col-md-2">
        <q-input
          v-model="fechaDesde"
          outlined
          dense
          clearable
          type="date"
          stack-label
          class="elegant-input"
          :label="t('inventarioIntervenciones.filters.fechaDesde')"
          @update:model-value="onFilterChange"
        />
      </div>
      <div class="col-6 col-sm-3 col-md-2">
        <q-input
          v-model="fechaHasta"
          outlined
          dense
          clearable
          type="date"
          stack-label
          class="elegant-input"
          :label="t('inventarioIntervenciones.filters.fechaHasta')"
          @update:model-value="onFilterChange"
        />
      </div>
      <div v-if="esVehiculo" class="col-12 col-sm-4 col-md-2">
        <q-select
          v-model="resultado"
          outlined
          dense
          emit-value
          map-options
          class="elegant-input"
          :label="t('inventarioIntervenciones.filters.resultado')"
          :options="resultadoOptions"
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
          class="px-md"
          :label="t('inventarioIntervenciones.filters.clear')"
          @click="clearFilters"
        />
      </div>
      <q-space />
      <div v-if="canCreate" class="col-auto">
        <q-btn
          unelevated
          no-caps
          dense
          color="primary"
          icon="add"
          class="elegant-btn px-md"
          :label="t('inventarioIntervenciones.addButton')"
          @click="openCreate"
        />
      </div>
    </div>

    <q-table
      v-model:pagination="pagination"
      flat
      bordered
      dense
      class="elegant-table"
      :rows="store.items"
      :columns="columns"
      row-key="id"
      :rows-per-page-options="[10, 15, 25, 50]"
      :no-data-label="t('inventarioIntervenciones.empty')"
      v-bind="loadingAttrs"
      @request="onRequest"
    >
      <template #body-cell-programacion="cell">
        <q-td :props="cell">
          <q-chip
            v-if="cell.row.programacion"
            square
            dense
            class="q-ma-none"
            :color="origenColor(cell.row.programacion.origen)"
            text-color="white"
          >
            {{ t(`inventarioProgramaciones.origen.${cell.row.programacion.origen}`) }}
          </q-chip>
        </q-td>
      </template>

      <template #body-cell-resultado="cell">
        <q-td :props="cell">
          <q-chip
            v-if="cell.row.resultadoId != null"
            square
            class="q-ma-none text-weight-medium"
            :color="cell.row.resultadoId === INTERVENCION_RESULTADO.FAVORABLE ? 'green-8' : 'red-8'"
            text-color="white"
          >
            {{
              cell.row.resultadoId === INTERVENCION_RESULTADO.FAVORABLE
                ? t('inventarioIntervenciones.resultado.favorable')
                : t('inventarioIntervenciones.resultado.desfavorable')
            }}
          </q-chip>
        </q-td>
      </template>

      <template #body-cell-notas="cell">
        <q-td :props="cell" style="max-width: 240px">
          <div v-if="cell.row.notas" class="ellipsis">
            {{ cell.row.notas }}
            <q-tooltip max-width="360px">{{ cell.row.notas }}</q-tooltip>
          </div>
        </q-td>
      </template>

      <template #body-cell-acciones="cell">
        <q-td :props="cell" class="text-center q-gutter-x-sm">
          <q-btn
            v-if="canEdit"
            flat
            round
            dense
            size="sm"
            color="primary"
            icon="edit"
            @click="openEdit(cell.row)"
          >
            <q-tooltip>{{ t('inventarioIntervenciones.editTooltip') }}</q-tooltip>
          </q-btn>
          <q-btn
            v-if="canDelete"
            flat
            round
            dense
            size="sm"
            color="negative"
            icon="delete"
            @click="onDeleteConfirm(cell.row)"
          >
            <q-tooltip>{{ t('inventarioIntervenciones.deleteTooltip') }}</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <IntervencionFormDialog
      v-model="dialogVisible"
      :elem-inventario-id="props.id"
      :es-vehiculo="esVehiculo"
      :intervencion="editingIntervencion"
      @saved="onSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { useAuthStore } from '@/stores/auth';
import type { TipoElemInventarioId } from '@/stores/elemsInventario';
import {
  INTERVENCION_RESULTADO,
  useMantenimientoIntervencionesStore,
  type Intervencion,
} from '@/stores/mantenimientoIntervenciones';
import {
  TIPO_TAREA_ITV_CODIGO,
  type ProgramacionOrigen,
} from '@/stores/mantenimientoProgramaciones';
import { useMantenimientoTiposTareaStore } from '@/stores/mantenimientoTiposTarea';
import { getApiErrorMessage } from '@/utils/api-error';
import IntervencionFormDialog from '@/components/inventario/IntervencionFormDialog.vue';

const EMPTY = '—';
const TIPO_VEHICULO: TipoElemInventarioId = 1;

type ResultadoFilter = 'all' | 1 | 2;

const props = defineProps<{
  id: number;
  tipoId: TipoElemInventarioId;
  // Se incrementa desde fuera (p. ej. al cambiar una programación) para recargar el listado.
  refreshKey?: number;
}>();

// `changed`: una intervención se creó, cambió o eliminó (la ficha y las programaciones
// deben recargarse).
const emit = defineEmits<{
  changed: [];
}>();

const $q = useQuasar();
const { t, locale } = useI18n();
const auth = useAuthStore();
const store = useMantenimientoIntervencionesStore();
const tiposStore = useMantenimientoTiposTareaStore();

const esVehiculo = computed(() => props.tipoId === TIPO_VEHICULO);

const canView = computed(() => auth.hasPermission('mantenimiento_revisiones.ver'));
const canCreate = computed(() => auth.hasPermission('mantenimiento_revisiones.crear'));
const canEdit = computed(() => auth.hasPermission('mantenimiento_revisiones.editar'));
const canDelete = computed(() => auth.hasPermission('mantenimiento_revisiones.eliminar'));

const dialogVisible = ref(false);
const editingIntervencion = ref<Intervencion | null>(null);

const tipoTareaId = ref<number | null>(null);
const fechaDesde = ref<string | null>(null);
const fechaHasta = ref<string | null>(null);
const resultado = ref<ResultadoFilter>('all');
const errorMessage = ref<string | null>(null);

// Selector remoto del filtro de tipo de tarea.
const tipoOptions = ref<{ label: string; value: number }[]>([]);
const selectedTipo = ref<{ label: string; value: number } | null>(null);
const searchingTipos = ref(false);

const resultadoOptions = computed<{ label: string; value: ResultadoFilter }[]>(() => [
  { label: t('inventarioIntervenciones.filters.todos'), value: 'all' },
  {
    label: t('inventarioIntervenciones.resultado.favorable'),
    value: INTERVENCION_RESULTADO.FAVORABLE,
  },
  {
    label: t('inventarioIntervenciones.resultado.desfavorable'),
    value: INTERVENCION_RESULTADO.DESFAVORABLE,
  },
]);

const hasFilters = computed(
  () =>
    tipoTareaId.value != null ||
    !!fechaDesde.value ||
    !!fechaHasta.value ||
    resultado.value !== 'all',
);

// El orden lo fija el backend (más reciente primero): sin ordenación por cabecera.
const pagination = ref<{
  page: number;
  rowsPerPage: number;
  rowsNumber: number;
}>({
  page: 1,
  rowsPerPage: 15,
  rowsNumber: 0,
});

const loadingAttrs = useDelayedLoading(() => store.loading);

// Una respuesta tardía se descarta si ya se lanzó otra petición o cambió el elemento.
let requestSeq = 0;

function formatDateTime(value: string | null): string {
  if (!value) return EMPTY;
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'short' });
}

function formatDate(value: string | null): string {
  if (!value) return EMPTY;
  const date = new Date(value.length === 10 ? `${value}T00:00` : value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(locale.value, { dateStyle: 'short' });
}

// Km y/u horas, según lo que venga relleno.
function formatMedida(row: Intervencion): string {
  const nf = new Intl.NumberFormat(locale.value);
  const parts: string[] = [];
  if (row.km != null) parts.push(`${nf.format(row.km)} ${t('inventarioIntervenciones.units.km')}`);
  if (row.horas != null && row.horas !== '') {
    parts.push(`${nf.format(Number(row.horas))} ${t('inventarioIntervenciones.units.horas')}`);
  }
  return parts.length > 0 ? parts.join(' / ') : EMPTY;
}

function formatCoste(value: string | null): string {
  return value == null || value === ''
    ? EMPTY
    : new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'EUR' }).format(
        Number(value),
      );
}

function origenColor(value: ProgramacionOrigen): string {
  if (value === 'PLAN') return 'teal-8';
  if (value === 'ITV') return 'indigo-7';
  return 'blue-grey-7';
}

const columns = computed<QTableColumn<Intervencion>[]>(() => {
  const base: QTableColumn<Intervencion>[] = [
    {
      name: 'fecha',
      label: t('inventarioIntervenciones.columns.fecha'),
      field: (row) => formatDateTime(row.fecha),
      align: 'left',
    },
    {
      name: 'tarea',
      label: t('inventarioIntervenciones.columns.tarea'),
      field: (row) => row.tipoTarea.nombre,
      align: 'left',
    },
    {
      name: 'programacion',
      label: t('inventarioIntervenciones.columns.programacion'),
      field: 'programacionId',
      align: 'left',
    },
    {
      name: 'medida',
      label: t('inventarioIntervenciones.columns.medida'),
      field: (row) => formatMedida(row),
      align: 'right',
    },
    {
      name: 'coste',
      label: t('inventarioIntervenciones.columns.coste'),
      field: (row) => formatCoste(row.coste),
      align: 'right',
    },
    {
      name: 'resultado',
      label: t('inventarioIntervenciones.columns.resultado'),
      field: 'resultadoId',
      align: 'left',
    },
    {
      name: 'validaHasta',
      label: t('inventarioIntervenciones.columns.validaHasta'),
      field: (row) => formatDate(row.validaHasta),
      align: 'left',
    },
    {
      name: 'notas',
      label: t('inventarioIntervenciones.columns.notas'),
      field: 'notas',
      align: 'left',
    },
  ];
  return canEdit.value || canDelete.value
    ? [
        ...base,
        {
          name: 'acciones',
          label: t('inventarioIntervenciones.columns.actions'),
          field: 'id',
          align: 'center',
        },
      ]
    : base;
});

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  try {
    await store.fetchIntervenciones({
      elemInventarioId: props.id,
      page,
      perPage,
      ...(tipoTareaId.value != null ? { tipoTareaId: tipoTareaId.value } : {}),
      ...(fechaDesde.value ? { fechaDesde: fechaDesde.value } : {}),
      ...(fechaHasta.value ? { fechaHasta: fechaHasta.value } : {}),
      ...(esVehiculo.value && resultado.value !== 'all' ? { resultadoId: resultado.value } : {}),
    });
    if (seq !== requestSeq) return;
    const meta = store.meta;
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('inventarioIntervenciones.fetchError'));
  }
}

function reload() {
  return load(pagination.value.page, pagination.value.rowsPerPage);
}

function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  const { page, rowsPerPage } = requestProps.pagination;
  return load(page, rowsPerPage);
}

function onFilterTipos(val: string, update: (fn: () => void) => void, abort: () => void) {
  searchingTipos.value = true;
  tiposStore
    .searchTiposTareaActivos(val)
    .then((results) => {
      update(() => {
        const found = results
          .filter((r) => esVehiculo.value || r.codigo.toUpperCase() !== TIPO_TAREA_ITV_CODIGO)
          .map((r) => ({ label: r.nombre, value: r.id }));
        const selected = selectedTipo.value;
        tipoOptions.value =
          selected && !found.some((o) => o.value === selected.value) ? [selected, ...found] : found;
      });
    })
    .catch(() => abort())
    .finally(() => {
      searchingTipos.value = false;
    });
}

// Recuerda la opción elegida para que siga disponible tras una nueva búsqueda.
function onTipoFilterChange(id: number | null) {
  selectedTipo.value = tipoOptions.value.find((o) => o.value === id) ?? null;
  return onFilterChange();
}

function openCreate() {
  editingIntervencion.value = null;
  dialogVisible.value = true;
}

function openEdit(row: Intervencion) {
  editingIntervencion.value = row;
  dialogVisible.value = true;
}

function onDeleteConfirm(row: Intervencion) {
  $q.dialog({
    title: t('inventarioIntervenciones.deleteDialogTitle'),
    message: t('inventarioIntervenciones.deleteDialogMessage', {
      tarea: row.tipoTarea.nombre,
      fecha: formatDateTime(row.fecha),
    }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onDelete(row);
  });
}

async function onDelete(row: Intervencion) {
  try {
    await store.deleteIntervencion(row.id);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('inventarioIntervenciones.deleteSuccess'),
    });
    // Si era la única fila de una página posterior a la primera, se retrocede una página.
    const { page, rowsPerPage } = pagination.value;
    const wasLastOnPage = store.items.length === 1 && page > 1;
    emit('changed');
    await load(wasLastOnPage ? page - 1 : page, rowsPerPage);
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('inventarioIntervenciones.deleteError')),
    });
  }
}

// Tras guardar se recarga la página actual.
function onSaved() {
  emit('changed');
  void reload();
}

function onFilterChange() {
  return load(1, pagination.value.rowsPerPage);
}

function clearFilters() {
  tipoTareaId.value = null;
  selectedTipo.value = null;
  fechaDesde.value = null;
  fechaHasta.value = null;
  resultado.value = 'all';
  return load(1, pagination.value.rowsPerPage);
}

// El componente se monta al activar la carpeta y keep-alive evita repetir la petición.
// Sin permiso no se hace ninguna petición.
watch(
  () => [props.id, canView.value] as const,
  ([, allowed]) => {
    requestSeq++;
    errorMessage.value = null;
    tipoTareaId.value = null;
    selectedTipo.value = null;
    tipoOptions.value = [];
    fechaDesde.value = null;
    fechaHasta.value = null;
    resultado.value = 'all';
    store.items = [];
    pagination.value = { page: 1, rowsPerPage: pagination.value.rowsPerPage, rowsNumber: 0 };
    if (!allowed) return;
    void load(1, pagination.value.rowsPerPage);
  },
  { immediate: true },
);

// Otra pestaña (Programaciones) cambió datos que afectan a este listado.
watch(
  () => props.refreshKey,
  () => {
    if (canView.value) void reload();
  },
);
</script>
