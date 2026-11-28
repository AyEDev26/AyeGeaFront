<template>
  <div v-if="!canView" class="text-grey-7 text-center q-py-lg">
    <q-icon name="lock" size="sm" class="q-mr-xs" />
    {{ t('inventarioRutas.noAccess') }}
  </div>

  <div v-else-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
    <div class="text-red-9 text-center">{{ errorMessage }}</div>
    <q-btn
      flat
      no-caps
      color="primary"
      icon="refresh"
      :label="t('inventarioRutas.retry')"
      @click="reload"
    />
  </div>

  <div v-else>
    <div class="row q-col-gutter-sm q-mb-md items-start">
      <div class="col-12 col-sm-4 col-md-3">
        <q-select
          v-model="estado"
          outlined
          dense
          emit-value
          map-options
          class="elegant-input"
          :label="t('inventarioRutas.filters.estado')"
          :options="estadoOptions"
          @update:model-value="onFilterChange"
        />
      </div>
      <div class="col-6 col-sm-4 col-md-3">
        <q-input
          v-model="fechaDesde"
          outlined
          dense
          clearable
          type="date"
          stack-label
          class="elegant-input"
          :label="t('inventarioRutas.filters.fechaDesde')"
          @update:model-value="onFilterChange"
        />
      </div>
      <div class="col-6 col-sm-4 col-md-3">
        <q-input
          v-model="fechaHasta"
          outlined
          dense
          clearable
          type="date"
          stack-label
          class="elegant-input"
          :label="t('inventarioRutas.filters.fechaHasta')"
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
          :label="t('inventarioRutas.filters.clear')"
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
          :label="t('inventarioRutas.addButton')"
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
      :rows="rutasStore.items"
      :columns="columns"
      row-key="id"
      :rows-per-page-options="[10, 15, 25, 50]"
      :no-data-label="t('inventarioRutas.empty')"
      v-bind="loadingAttrs"
      @request="onRequest"
    >
      <template #body-cell-estado="cell">
        <q-td :props="cell">
          <q-chip
            square
            class="q-ma-none text-weight-medium"
            :color="cell.row.terminada ? 'green-8' : 'orange-8'"
            text-color="white"
          >
            {{
              cell.row.terminada
                ? t('inventarioRutas.estado.terminada')
                : t('inventarioRutas.estado.enCurso')
            }}
          </q-chip>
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
            <q-tooltip>{{ t('inventarioRutas.editTooltip') }}</q-tooltip>
          </q-btn>
          <q-btn
            v-if="canEdit && !cell.row.terminada"
            flat
            round
            dense
            size="sm"
            color="positive"
            icon="flag"
            :loading="loadingTerminarId === cell.row.id"
            @click="openTerminar(cell.row)"
          >
            <q-tooltip>{{ t('inventarioRutas.terminarTooltip') }}</q-tooltip>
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
            <q-tooltip>{{ t('inventarioRutas.deleteTooltip') }}</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <RutaTerminarDialog
      v-model="terminarVisible"
      :ruta="terminarRuta"
      :tipo-funcionamiento-id="props.tipoFuncionamientoId"
      @saved="onSaved"
    />

    <RutaFormDialog
      v-model="dialogVisible"
      :elem-inventario-id="props.id"
      :ruta="editingRuta"
      :tipo-funcionamiento-id="props.tipoFuncionamientoId"
      @saved="onSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { useUnidadRuta } from '@/composables/useUnidadRuta';
import { useAuthStore } from '@/stores/auth';
import { useRutasStore, type Ruta, type RutasOrden } from '@/stores/rutas';
import { getApiErrorMessage } from '@/utils/api-error';
import RutaTerminarDialog from '@/components/inventario/RutaTerminarDialog.vue';
import RutaFormDialog from '@/components/inventario/RutaFormDialog.vue';

const EMPTY = '—';

type EstadoFilter = 'all' | 'enCurso' | 'terminadas';

const props = defineProps<{
  id: number;
  /** Tipo de funcionamiento del vehículo (1 km, 2 horas); null o ausente → km. */
  tipoFuncionamientoId?: number | null | undefined;
}>();

// `changed` avisa de que una ruta se creó, cambió o eliminó: la ficha debe recargarse.
const emit = defineEmits<{
  changed: [];
}>();

const $q = useQuasar();
const { t, locale } = useI18n();
const auth = useAuthStore();
const rutasStore = useRutasStore();
const { esHoras, unidad } = useUnidadRuta(() => props.tipoFuncionamientoId);

const canView = computed(() => auth.hasPermission('mantenimiento_revisiones.ver'));
const canCreate = computed(() => auth.hasPermission('mantenimiento_revisiones.crear'));
const canEdit = computed(() => auth.hasPermission('mantenimiento_revisiones.editar'));
const canDelete = computed(() => auth.hasPermission('mantenimiento_revisiones.eliminar'));

const terminarVisible = ref(false);
const terminarRuta = ref<Ruta | null>(null);
const loadingTerminarId = ref<number | null>(null);

const dialogVisible = ref(false);
const editingRuta = ref<Ruta | null>(null);

const estado = ref<EstadoFilter>('all');
const fechaDesde = ref<string | null>(null);
const fechaHasta = ref<string | null>(null);
const errorMessage = ref<string | null>(null);

const estadoOptions = computed<{ label: string; value: EstadoFilter }[]>(() => [
  { label: t('inventarioRutas.filters.todas'), value: 'all' },
  { label: t('inventarioRutas.filters.enCurso'), value: 'enCurso' },
  { label: t('inventarioRutas.filters.terminadas'), value: 'terminadas' },
]);

const hasFilters = computed(
  () => estado.value !== 'all' || !!fechaDesde.value || !!fechaHasta.value,
);

// Orden por defecto: inicio descendente.
const pagination = ref<{
  page: number;
  rowsPerPage: number;
  rowsNumber: number;
  sortBy: string | null;
  descending: boolean;
}>({
  page: 1,
  rowsPerPage: 15,
  rowsNumber: 0,
  sortBy: 'fecha_inicio',
  descending: true,
});

const loadingAttrs = useDelayedLoading(() => rutasStore.loading);

// Una respuesta tardía se descarta si ya se lanzó otra petición o cambió el elemento.
let requestSeq = 0;

const SORTABLE: RutasOrden[] = [
  'fecha_inicio',
  'fecha_final',
  'kms_horas_inicio',
  'kms_horas_final',
];

function formatDateTime(value: string | null): string {
  if (!value) return EMPTY;
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'short' });
}

function formatNumber(value: number | null): string {
  return value == null ? EMPTY : new Intl.NumberFormat(locale.value).format(value);
}

// Lectura con sufijo de unidad («km» u «h»).
function formatLectura(value: number | null): string {
  return value == null ? EMPTY : `${formatNumber(value)} ${unidad.value}`;
}

function formatLitros(value: string | null): string {
  return value == null || value === ''
    ? EMPTY
    : new Intl.NumberFormat(locale.value).format(Number(value));
}

function formatTrayecto(row: Ruta): string {
  if (!row.lugarInicio && !row.lugarFinal) return EMPTY;
  return `${row.lugarInicio ?? EMPTY} → ${row.lugarFinal ?? EMPTY}`;
}

// Las columnas ordenables usan como `name` el parámetro `orden` de la API.
const columns = computed<QTableColumn<Ruta>[]>(() => {
  const base: QTableColumn<Ruta>[] = [
    {
      name: 'fecha_inicio',
      label: t('inventarioRutas.columns.fechaInicio'),
      field: (row) => formatDateTime(row.fechaInicio),
      align: 'left',
      sortable: true,
    },
    {
      name: 'fecha_final',
      label: t('inventarioRutas.columns.fechaFinal'),
      field: (row) => formatDateTime(row.fechaFinal),
      align: 'left',
      sortable: true,
    },
    {
      name: 'trayecto',
      label: t('inventarioRutas.columns.trayecto'),
      field: (row) => formatTrayecto(row),
      align: 'left',
    },
    {
      name: 'kms_horas_inicio',
      label: t(
        esHoras.value ? 'inventarioRutas.columns.horasInicio' : 'inventarioRutas.columns.kmsInicio',
      ),
      field: (row) => formatLectura(row.kmsHorasInicio),
      align: 'right',
      sortable: true,
    },
    {
      name: 'kms_horas_final',
      label: t(
        esHoras.value ? 'inventarioRutas.columns.horasFinal' : 'inventarioRutas.columns.kmsFinal',
      ),
      field: (row) => formatLectura(row.kmsHorasFinal),
      align: 'right',
      sortable: true,
    },
    {
      name: 'kmsHorasRecorridos',
      label: t(
        esHoras.value
          ? 'inventarioRutas.columns.horasRecorridas'
          : 'inventarioRutas.columns.kmsRecorridos',
      ),
      field: (row) => formatLectura(row.kmsHorasRecorridos),
      align: 'right',
    },
    {
      name: 'litrosTotal',
      label: t('inventarioRutas.columns.litrosTotal'),
      field: (row) => formatLitros(row.litrosTotal),
      align: 'right',
    },
    {
      name: 'conductor',
      label: t('inventarioRutas.columns.conductor'),
      field: (row) => row.conductor?.name ?? EMPTY,
      align: 'left',
    },
    {
      name: 'estado',
      label: t('inventarioRutas.columns.estado'),
      field: 'terminada',
      align: 'left',
    },
  ];
  return canEdit.value || canDelete.value
    ? [
        ...base,
        {
          name: 'acciones',
          label: t('inventarioRutas.columns.actions'),
          field: 'id',
          align: 'center',
        },
      ]
    : base;
});

async function load(
  page: number,
  perPage: number,
  sortBy: string | null = pagination.value.sortBy,
  descending: boolean = pagination.value.descending,
) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  const orden = SORTABLE.find((key) => key === sortBy);
  try {
    await rutasStore.fetchRutas({
      elemInventarioId: props.id,
      page,
      perPage,
      ...(estado.value !== 'all' ? { terminada: estado.value === 'terminadas' } : {}),
      ...(fechaDesde.value ? { fechaDesde: fechaDesde.value } : {}),
      ...(fechaHasta.value ? { fechaHasta: fechaHasta.value } : {}),
      ...(orden ? { orden, direccion: descending ? ('desc' as const) : ('asc' as const) } : {}),
    });
    if (seq !== requestSeq) return;
    const meta = rutasStore.meta;
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
      sortBy: orden ?? null,
      descending,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('inventarioRutas.fetchError'));
  }
}

function reload() {
  return load(pagination.value.page, pagination.value.rowsPerPage);
}

function onRequest(requestProps: {
  pagination: { page: number; rowsPerPage: number; sortBy: string | null; descending: boolean };
}) {
  const { page, rowsPerPage, sortBy, descending } = requestProps.pagination;
  return load(page, rowsPerPage, sortBy, descending);
}

function openCreate() {
  editingRuta.value = null;
  dialogVisible.value = true;
}

function openEdit(row: Ruta) {
  editingRuta.value = row;
  dialogVisible.value = true;
}

// Se recarga la ruta antes de terminarla para no reenviar datos obsoletos.
async function openTerminar(row: Ruta) {
  loadingTerminarId.value = row.id;
  try {
    const fresh = await rutasStore.fetchRuta(row.id);
    if (fresh.terminada) {
      // Otro proceso la terminó mientras tanto: se refresca el listado.
      await reload();
      return;
    }
    terminarRuta.value = fresh;
    terminarVisible.value = true;
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('inventarioRutas.terminar.error')),
    });
  } finally {
    loadingTerminarId.value = null;
  }
}

function onDeleteConfirm(row: Ruta) {
  $q.dialog({
    title: t('inventarioRutas.deleteDialogTitle'),
    message: t('inventarioRutas.deleteDialogMessage', { fecha: formatDateTime(row.fechaInicio) }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onDelete(row);
  });
}

async function onDelete(row: Ruta) {
  try {
    await rutasStore.deleteRuta(row.id);
    $q.notify({ type: 'positive', color: 'teal-9', message: t('inventarioRutas.deleteSuccess') });
    // Si era la única fila de una página posterior a la primera, se retrocede una página.
    const { page, rowsPerPage } = pagination.value;
    const wasLastOnPage = rutasStore.items.length === 1 && page > 1;
    emit('changed');
    await load(wasLastOnPage ? page - 1 : page, rowsPerPage);
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('inventarioRutas.deleteError')),
    });
  }
}

// Tras guardar se recarga la página actual (una nueva cae donde lo ordene el servidor).
function onSaved() {
  emit('changed');
  void reload();
}

function onFilterChange() {
  return load(1, pagination.value.rowsPerPage);
}

function clearFilters() {
  estado.value = 'all';
  fechaDesde.value = null;
  fechaHasta.value = null;
  return load(1, pagination.value.rowsPerPage);
}

// El componente se monta al activar la carpeta y keep-alive evita repetir la petición.
// Sin permiso no se hace ninguna petición.
watch(
  () => [props.id, canView.value] as const,
  ([, allowed]) => {
    requestSeq++;
    errorMessage.value = null;
    estado.value = 'all';
    fechaDesde.value = null;
    fechaHasta.value = null;
    rutasStore.items = [];
    pagination.value = {
      page: 1,
      rowsPerPage: pagination.value.rowsPerPage,
      rowsNumber: 0,
      sortBy: 'fecha_inicio',
      descending: true,
    };
    if (!allowed) return;
    void load(1, pagination.value.rowsPerPage);
  },
  { immediate: true },
);
</script>
