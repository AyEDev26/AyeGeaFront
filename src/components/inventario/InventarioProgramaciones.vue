<template>
  <div v-if="!canView" class="text-grey-7 text-center q-py-lg">
    <q-icon name="lock" size="sm" class="q-mr-xs" />
    {{ t('inventarioProgramaciones.noAccess') }}
  </div>

  <div v-else-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
    <div class="text-red-9 text-center">{{ errorMessage }}</div>
    <q-btn
      flat
      no-caps
      color="primary"
      icon="refresh"
      :label="t('inventarioProgramaciones.retry')"
      @click="reload"
    />
  </div>

  <div v-else>
    <div class="row q-col-gutter-sm q-mb-md items-start">
      <div class="col-12 col-sm-4 col-md-3">
        <q-select
          v-model="estadoIds"
          outlined
          dense
          multiple
          use-chips
          emit-value
          map-options
          class="elegant-input"
          :label="t('inventarioProgramaciones.filters.estado')"
          :options="estadoOptions"
          @update:model-value="onFilterChange"
        />
      </div>
      <div class="col-6 col-sm-4 col-md-3">
        <q-select
          v-model="origen"
          outlined
          dense
          emit-value
          map-options
          class="elegant-input"
          :label="t('inventarioProgramaciones.filters.origen')"
          :options="origenOptions"
          @update:model-value="onFilterChange"
        />
      </div>
      <div class="col-6 col-sm-4 col-md-3">
        <q-select
          v-model="activa"
          outlined
          dense
          emit-value
          map-options
          class="elegant-input"
          :label="t('inventarioProgramaciones.filters.activa')"
          :options="activaOptions"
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
          :label="t('inventarioProgramaciones.filters.clear')"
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
          :label="t('inventarioProgramaciones.addButton')"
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
      :no-data-label="t('inventarioProgramaciones.empty')"
      v-bind="loadingAttrs"
      @request="onRequest"
    >
      <template #body-cell-tarea="cell">
        <q-td :props="cell">
          <div class="text-weight-medium">{{ cell.row.tipoTarea?.nombre ?? EMPTY }}</div>
          <div v-if="cell.row.descripcion" class="text-caption text-grey-7">
            {{ cell.row.descripcion }}
          </div>
        </q-td>
      </template>

      <template #body-cell-origen="cell">
        <q-td :props="cell">
          <q-chip
            square
            dense
            class="q-ma-none"
            :color="origenColor(cell.row.origen)"
            text-color="white"
          >
            {{ t(`inventarioProgramaciones.origen.${cell.row.origen}`) }}
          </q-chip>
        </q-td>
      </template>

      <template #body-cell-ultima="cell">
        <q-td :props="cell">
          <div>{{ formatDate(cell.row.ultimaFecha) }}</div>
          <div class="text-caption text-grey-7">
            {{ formatMedida(cell.row.ultimoKm, cell.row.ultimasHoras) }}
          </div>
        </q-td>
      </template>

      <template #body-cell-proxima="cell">
        <q-td :props="cell">
          <div>{{ formatDate(cell.row.proximaFecha) }}</div>
          <div class="text-caption text-grey-7">
            {{ formatMedida(cell.row.proximoKm, cell.row.proximasHoras) }}
          </div>
        </q-td>
      </template>

      <template #body-cell-restante="cell">
        <q-td :props="cell">
          <template v-if="restanteLines(cell.row).length > 0">
            <div
              v-for="line in restanteLines(cell.row)"
              :key="line.key"
              class="text-caption"
              :class="line.negative ? 'text-red-9' : 'text-grey-7'"
            >
              {{ line.text }}
            </div>
          </template>
          <span v-else class="text-grey-6">{{ EMPTY }}</span>
        </q-td>
      </template>

      <template #body-cell-estado="cell">
        <q-td :props="cell">
          <q-chip
            square
            class="q-ma-none text-weight-medium"
            :color="estadoColor(cell.row.estadoId)"
            text-color="white"
          >
            {{ estadoLabel(cell.row) }}
          </q-chip>
        </q-td>
      </template>

      <template #body-cell-acciones="cell">
        <q-td :props="cell" class="text-center q-gutter-x-sm">
          <q-btn
            v-if="canRegistrar(cell.row)"
            flat
            round
            dense
            size="sm"
            color="positive"
            icon="build_circle"
            @click="emit('registrar', cell.row)"
          >
            <q-tooltip>{{ t('inventarioProgramaciones.registrarTooltip') }}</q-tooltip>
          </q-btn>
          <template v-if="cell.row.origen === PROGRAMACION_ORIGEN.MANUAL">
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
              <q-tooltip>{{ t('inventarioProgramaciones.editTooltip') }}</q-tooltip>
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
              <q-tooltip>{{ t('inventarioProgramaciones.deleteTooltip') }}</q-tooltip>
            </q-btn>
          </template>
          <q-icon v-else name="lock" size="xs" color="grey-6">
            <q-tooltip>{{ t('inventarioProgramaciones.readOnlyTooltip') }}</q-tooltip>
          </q-icon>
        </q-td>
      </template>
    </q-table>

    <ProgramacionFormDialog
      v-model="dialogVisible"
      :elem-inventario-id="props.id"
      :programacion="editingProgramacion"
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
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import {
  PROGRAMACION_ESTADO,
  PROGRAMACION_ORIGEN,
  useMantenimientoProgramacionesStore,
  type Programacion,
  type ProgramacionEstadoId,
  type ProgramacionOrigen,
} from '@/stores/mantenimientoProgramaciones';
import { getApiErrorMessage } from '@/utils/api-error';
import { diasRestantes, medidaRestante } from '@/utils/programaciones-restantes';
import ProgramacionFormDialog from '@/components/inventario/ProgramacionFormDialog.vue';

const EMPTY = '—';

type OrigenFilter = 'all' | ProgramacionOrigen;

const props = defineProps<{
  id: number;
  tipoId?: number;
  // Se incrementa desde fuera (p. ej. al registrar una intervención) para recargar el listado.
  refreshKey?: number;
  // Sube cuando cambian los km/horas actuales del elemento (p. ej. al registrar una ruta);
  // solo relee la ficha, sin recargar el listado.
  lecturaKey?: number;
}>();

// `changed`: una programación se creó, cambió o eliminó (la ficha debe recargarse).
// `registrar`: el usuario pide registrar una intervención sobre esa programación.
const emit = defineEmits<{
  changed: [];
  registrar: [programacion: Programacion];
}>();

const $q = useQuasar();
const { t, locale } = useI18n();
const auth = useAuthStore();
const store = useMantenimientoProgramacionesStore();
const elemsStore = useElemsInventarioStore();

const canView = computed(() => auth.hasPermission('mantenimiento_revisiones.ver'));
const canCreate = computed(() => auth.hasPermission('mantenimiento_revisiones.crear'));
const canEdit = computed(() => auth.hasPermission('mantenimiento_revisiones.editar'));
const canDelete = computed(() => auth.hasPermission('mantenimiento_revisiones.eliminar'));

const dialogVisible = ref(false);
const editingProgramacion = ref<Programacion | null>(null);

const estadoIds = ref<number[]>([]);
const origen = ref<OrigenFilter>('all');
const activa = ref<boolean>(true); // por defecto activas, igual que el backend
const errorMessage = ref<string | null>(null);

const estadoOptions = computed<{ label: string; value: number }[]>(() => [
  { label: t('inventarioProgramaciones.estado.alDia'), value: PROGRAMACION_ESTADO.AL_DIA },
  { label: t('inventarioProgramaciones.estado.proximo'), value: PROGRAMACION_ESTADO.PROXIMO },
  { label: t('inventarioProgramaciones.estado.vencido'), value: PROGRAMACION_ESTADO.VENCIDO },
  {
    label: t('inventarioProgramaciones.estado.completada'),
    value: PROGRAMACION_ESTADO.COMPLETADA,
  },
  {
    label: t('inventarioProgramaciones.estado.suspendida'),
    value: PROGRAMACION_ESTADO.SUSPENDIDA,
  },
]);

const origenOptions = computed<{ label: string; value: OrigenFilter }[]>(() => [
  { label: t('inventarioProgramaciones.filters.todos'), value: 'all' },
  { label: t('inventarioProgramaciones.origen.PLAN'), value: 'PLAN' },
  { label: t('inventarioProgramaciones.origen.ITV'), value: 'ITV' },
  { label: t('inventarioProgramaciones.origen.MANUAL'), value: 'MANUAL' },
]);

const activaOptions = computed<{ label: string; value: boolean }[]>(() => [
  { label: t('inventarioProgramaciones.filters.activas'), value: true },
  { label: t('inventarioProgramaciones.filters.suspendidas'), value: false },
]);

const hasFilters = computed(
  () => estadoIds.value.length > 0 || origen.value !== 'all' || !activa.value,
);

// Sin ordenación por cabecera: el backend ordena por estado y próxima fecha.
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

// Km y horas actuales del elemento (no vienen en la programación). Se usan para los «restantes».
const lecturaActual = ref<{ kms: number | null; horas: number | null } | null>(null);
let lecturaSeq = 0;

// Un fallo al pedir la ficha no bloquea la tabla: simplemente no hay lectura actual.
async function loadLectura() {
  const seq = ++lecturaSeq;
  try {
    const detail = await elemsStore.fetchElem(props.id);
    if (seq !== lecturaSeq) return;
    const source = props.tipoId === 2 ? detail.form.maquinaria : detail.form.vehiculo;
    lecturaActual.value = source ? { kms: source.kmsActuales, horas: source.horasActuales } : null;
  } catch {
    if (seq !== lecturaSeq) return;
    lecturaActual.value = null;
  }
}

function formatDate(value: string | null): string {
  if (!value) return EMPTY;
  const date = new Date(value.length === 10 ? `${value}T00:00` : value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(locale.value, { dateStyle: 'short' });
}

// Se muestra km u horas según cuál venga relleno (el otro es null).
function formatMedida(km: number | null, horas: string | null): string {
  const nf = new Intl.NumberFormat(locale.value);
  if (km != null) return `${nf.format(km)} ${t('inventarioProgramaciones.units.km')}`;
  if (horas != null && horas !== '') {
    return `${nf.format(Number(horas))} ${t('inventarioProgramaciones.units.horas')}`;
  }
  return EMPTY;
}

interface RestanteLine {
  key: string;
  text: string;
  negative: boolean;
}

function diasText(dias: number): string {
  if (dias === 0) return t('inventarioProgramaciones.restante.today');
  if (dias === 1) return t('inventarioProgramaciones.restante.tomorrow');
  if (dias > 1) return t('inventarioProgramaciones.restante.inDays', { count: dias }, dias);
  return t('inventarioProgramaciones.restante.daysAgo', { count: -dias }, -dias);
}

function medidaText(restante: number, unit: 'km' | 'horas'): string {
  const value = new Intl.NumberFormat(locale.value).format(Math.abs(restante));
  const key = restante < 0 ? 'exceeded' : 'remaining';
  return t(`inventarioProgramaciones.restante.${key}`, {
    value,
    unit: t(`inventarioProgramaciones.units.${unit}`),
  });
}

// Líneas informativas bajo «Próxima»; solo para programaciones activas Al día / Próximo / Vencido.
// El estado del chip sigue siendo el de la API: aquí no se recalcula.
function restanteLines(row: Programacion): RestanteLine[] {
  const showable =
    row.activa &&
    (row.estadoId === PROGRAMACION_ESTADO.AL_DIA ||
      row.estadoId === PROGRAMACION_ESTADO.PROXIMO ||
      row.estadoId === PROGRAMACION_ESTADO.VENCIDO);
  if (!showable) return [];

  const lines: RestanteLine[] = [];
  const dias = diasRestantes(row.proximaFecha);
  if (dias !== null) {
    lines.push({ key: 'dias', text: diasText(dias), negative: dias < 0 });
  }
  const km = medidaRestante(row.proximoKm, lecturaActual.value?.kms ?? null);
  if (km !== null) {
    lines.push({ key: 'km', text: medidaText(km, 'km'), negative: km < 0 });
  }
  const horas = medidaRestante(row.proximasHoras, lecturaActual.value?.horas ?? null);
  if (horas !== null) {
    lines.push({ key: 'horas', text: medidaText(horas, 'horas'), negative: horas < 0 });
  }
  return lines;
}

function estadoColor(id: ProgramacionEstadoId): string {
  switch (id) {
    case PROGRAMACION_ESTADO.AL_DIA:
      return 'green-8';
    case PROGRAMACION_ESTADO.PROXIMO:
      return 'orange-8';
    case PROGRAMACION_ESTADO.VENCIDO:
      return 'red-8';
    case PROGRAMACION_ESTADO.COMPLETADA:
      return 'blue-grey-6';
    default:
      return 'grey-6';
  }
}

const ESTADO_KEYS: Record<ProgramacionEstadoId, string> = {
  1: 'alDia',
  2: 'proximo',
  3: 'vencido',
  4: 'completada',
  5: 'suspendida',
};

function estadoLabel(row: Programacion): string {
  return t(`inventarioProgramaciones.estado.${ESTADO_KEYS[row.estadoId] ?? 'alDia'}`);
}

function origenColor(value: ProgramacionOrigen): string {
  if (value === PROGRAMACION_ORIGEN.PLAN) return 'teal-8';
  if (value === PROGRAMACION_ORIGEN.ITV) return 'indigo-7';
  return 'blue-grey-7';
}

// Solo programaciones activas que no estén completadas admiten registrar una intervención.
function canRegistrar(row: Programacion): boolean {
  return canCreate.value && row.activa && row.estadoId !== PROGRAMACION_ESTADO.COMPLETADA;
}

const columns = computed<QTableColumn<Programacion>[]>(() => [
  {
    name: 'tarea',
    label: t('inventarioProgramaciones.columns.tarea'),
    field: (row) => row.tipoTarea?.nombre ?? EMPTY,
    align: 'left',
  },
  {
    name: 'origen',
    label: t('inventarioProgramaciones.columns.origen'),
    field: 'origen',
    align: 'left',
  },
  {
    name: 'ultima',
    label: t('inventarioProgramaciones.columns.ultima'),
    field: 'ultimaFecha',
    align: 'left',
  },
  {
    name: 'proxima',
    label: t('inventarioProgramaciones.columns.proxima'),
    field: 'proximaFecha',
    align: 'left',
  },
  {
    name: 'restante',
    label: t('inventarioProgramaciones.columns.restante'),
    field: 'proximaFecha',
    align: 'left',
  },
  {
    name: 'estado',
    label: t('inventarioProgramaciones.columns.estado'),
    field: 'estadoId',
    align: 'left',
  },
  {
    name: 'acciones',
    label: t('inventarioProgramaciones.columns.actions'),
    field: 'id',
    align: 'center',
  },
]);

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  try {
    await store.fetchProgramaciones({
      elemInventarioId: props.id,
      page,
      perPage,
      activa: activa.value,
      ...(estadoIds.value.length > 0 ? { estadoIds: estadoIds.value } : {}),
      ...(origen.value !== 'all' ? { origen: origen.value } : {}),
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
    errorMessage.value = getApiErrorMessage(error, t('inventarioProgramaciones.fetchError'));
  }
}

function reload() {
  return load(pagination.value.page, pagination.value.rowsPerPage);
}

function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  const { page, rowsPerPage } = requestProps.pagination;
  return load(page, rowsPerPage);
}

function openCreate() {
  editingProgramacion.value = null;
  dialogVisible.value = true;
}

function openEdit(row: Programacion) {
  editingProgramacion.value = row;
  dialogVisible.value = true;
}

function onDeleteConfirm(row: Programacion) {
  $q.dialog({
    title: t('inventarioProgramaciones.deleteDialogTitle'),
    message: t('inventarioProgramaciones.deleteDialogMessage', {
      tarea: row.tipoTarea?.nombre ?? row.descripcion ?? `#${row.id}`,
    }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onDelete(row);
  });
}

async function onDelete(row: Programacion) {
  try {
    await store.deleteProgramacion(row.id);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('inventarioProgramaciones.deleteSuccess'),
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
      message: getApiErrorMessage(error, t('inventarioProgramaciones.deleteError')),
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
  estadoIds.value = [];
  origen.value = 'all';
  activa.value = true;
  return load(1, pagination.value.rowsPerPage);
}

// El componente se monta al activar la carpeta y keep-alive evita repetir la petición.
// Sin permiso no se hace ninguna petición.
watch(
  () => [props.id, canView.value] as const,
  ([, allowed]) => {
    requestSeq++;
    errorMessage.value = null;
    estadoIds.value = [];
    origen.value = 'all';
    activa.value = true;
    store.items = [];
    pagination.value = { page: 1, rowsPerPage: pagination.value.rowsPerPage, rowsNumber: 0 };
    if (!allowed) return;
    void load(1, pagination.value.rowsPerPage);
  },
  { immediate: true },
);

// Lectura actual del elemento: al montar y al cambiar elemento, tipo o refresco.
watch(
  () => [props.id, props.tipoId, props.refreshKey, props.lecturaKey, canView.value] as const,
  ([, , , , allowed]) => {
    if (!allowed) {
      lecturaSeq++;
      lecturaActual.value = null;
      return;
    }
    void loadLectura();
  },
  { immediate: true },
);

// Otra pestaña (Intervenciones) cambió datos que recalculan las programaciones.
watch(
  () => props.refreshKey,
  () => {
    if (canView.value) void reload();
  },
);
</script>
