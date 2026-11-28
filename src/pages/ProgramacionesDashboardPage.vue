<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md">
        <div>
          <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
            {{ t('programacionesDashboard.title') }}
          </div>
          <div class="text-body2 text-blue-grey-7 q-mt-xs">
            {{ t('programacionesDashboard.subtitle') }}
          </div>
        </div>
        <div class="row items-center q-gutter-x-sm">
          <q-btn-toggle
            v-model="vista"
            no-caps
            unelevated
            dense
            toggle-color="primary"
            color="white"
            text-color="primary"
            class="vista-toggle"
            :aria-label="t('programacionesDashboard.aria.vista')"
            :options="vistaOptions"
            @update:model-value="onVistaChange"
          />
          <q-btn
            flat
            no-caps
            color="primary"
            icon="refresh"
            :disable="store.loading"
            :label="t('programacionesDashboard.refresh')"
            @click="reload"
          />
        </div>
      </div>

      <div ref="topRef">
        <div class="row q-col-gutter-md q-mb-md">
          <div v-for="kpi in kpiCards" :key="kpi.key" class="col-12 col-sm-4">
            <q-card
              flat
              bordered
              v-ripple
              class="kpi-card cursor-pointer"
              :class="{ 'kpi-card--active': isKpiActive(kpi.estadoId) }"
              :style="{ '--kpi-color': kpi.accent }"
              role="button"
              tabindex="0"
              :aria-pressed="isKpiActive(kpi.estadoId)"
              @click="onKpiClick(kpi.estadoId)"
              @keyup.enter="onKpiClick(kpi.estadoId)"
              @keyup.space.prevent="onKpiClick(kpi.estadoId)"
            >
              <q-card-section class="row items-center no-wrap q-gutter-x-md">
                <q-icon :name="kpi.icon" size="md" :color="kpi.color" />
                <div>
                  <div class="text-caption text-blue-grey-7">{{ kpi.label }}</div>
                  <div class="text-h5 text-weight-bolder font-outfit">
                    <q-skeleton v-if="kpiLoading" type="text" width="40px" />
                    <template v-else>{{ kpi.value ?? EMPTY }}</template>
                  </div>
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>

        <div class="row q-col-gutter-sm q-mb-md items-start">
          <div class="col-12 col-sm-6 col-md-3">
            <q-select
              v-model="filters.estadoIds"
              outlined
              dense
              multiple
              use-chips
              emit-value
              map-options
              class="elegant-input"
              :label="t('programacionesDashboard.filters.estado')"
              :options="estadoOptions"
              @update:model-value="onEstadoChange"
            />
          </div>
          <div class="col-6 col-sm-3 col-md-2">
            <q-select
              v-model="filters.origen"
              outlined
              dense
              emit-value
              map-options
              class="elegant-input"
              :label="t('programacionesDashboard.filters.origen')"
              :options="origenOptions"
              @update:model-value="onFilterChange"
            />
          </div>
          <div class="col-6 col-sm-3 col-md-2">
            <q-select
              v-model="filters.activa"
              outlined
              dense
              emit-value
              map-options
              class="elegant-input"
              :label="t('programacionesDashboard.filters.activa')"
              :options="activaOptions"
              @update:model-value="onFilterChange"
            />
          </div>
          <div class="col-12 col-sm-6 col-md-2">
            <q-select
              v-model="filters.delegacionId"
              outlined
              dense
              clearable
              emit-value
              map-options
              class="elegant-input"
              :label="t('programacionesDashboard.filters.delegacion')"
              :options="delegacionOptions"
              :loading="loadingDelegaciones"
              @update:model-value="onFilterChange"
            />
          </div>
          <div class="col-12 col-sm-6 col-md-3">
            <q-input
              v-model="search"
              outlined
              dense
              clearable
              class="elegant-input"
              :label="t('programacionesDashboard.filters.search')"
              :hint="
                vista === 'lista' ? t('programacionesDashboard.filters.searchHint') : undefined
              "
            >
              <template #prepend><q-icon name="search" /></template>
            </q-input>
          </div>
          <div v-if="hasFilters" class="col-auto">
            <q-btn
              flat
              no-caps
              dense
              color="primary"
              icon="filter_alt_off"
              class="px-md"
              :label="t('programacionesDashboard.filters.clear')"
              @click="clearFilters"
            />
          </div>
        </div>

        <div v-if="vista === 'agrupada' && visibleGroups.length" class="row q-gutter-x-sm q-mb-sm">
          <q-btn
            flat
            no-caps
            dense
            color="primary"
            icon="unfold_more"
            class="px-md"
            :label="t('programacionesDashboard.agrupada.expandAll')"
            @click="agrupadasRef?.expandAll()"
          />
          <q-btn
            flat
            no-caps
            dense
            color="primary"
            icon="unfold_less"
            class="px-md"
            :label="t('programacionesDashboard.agrupada.collapseAll')"
            @click="agrupadasRef?.collapseAll()"
          />
        </div>
      </div>

      <template v-if="vista === 'lista'">
        <div v-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
          <div class="text-red-9 text-center">{{ errorMessage }}</div>
          <q-btn
            flat
            no-caps
            color="primary"
            icon="refresh"
            :label="t('programacionesDashboard.retry')"
            @click="reload"
          />
        </div>

        <q-table
          v-else
          ref="tableRef"
          v-model:pagination="pagination"
          flat
          bordered
          dense
          class="elegant-table sticky-header-table"
          :style="tableStyle"
          :rows="visibleRows"
          :columns="columns"
          row-key="id"
          :grid="$q.screen.lt.sm"
          :hide-header="$q.screen.lt.sm"
          :rows-per-page-options="[15, 25, 50, 100]"
          :no-data-label="t('programacionesDashboard.empty')"
          v-bind="loadingAttrs"
          @request="onRequest"
        >
          <template #body-cell-elemento="cell">
            <q-td :props="cell">
              <q-icon :name="tipoIcon(cell.row)" size="xs" color="blue-grey-6" class="q-mr-xs" />
              <router-link
                v-if="fichaLink(cell.row)"
                :to="fichaLink(cell.row)!"
                class="text-weight-medium text-teal-9 elemento-link"
              >
                {{ cell.row.elemInventario?.nombre }}
              </router-link>
              <span v-else class="text-weight-medium">
                {{ cell.row.elemInventario?.nombre ?? EMPTY }}
              </span>
            </q-td>
          </template>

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
              <template v-if="restante(cell.row)">
                <span
                  class="text-caption"
                  :class="restante(cell.row)!.negative ? 'text-red-9' : 'text-grey-7'"
                >
                  {{ restante(cell.row)!.text }}
                </span>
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
                :icon="estadoIcon(cell.row.estadoId)"
              >
                {{ estadoLabel(cell.row.estadoId) }}
              </q-chip>
            </q-td>
          </template>

          <template #item="cell">
            <div class="col-12 q-pa-xs">
              <q-card flat bordered class="elegant-card">
                <q-card-section class="q-pb-sm">
                  <div class="row items-center no-wrap justify-between q-gutter-x-sm">
                    <div class="ellipsis">
                      <q-icon
                        :name="tipoIcon(cell.row)"
                        size="xs"
                        color="blue-grey-6"
                        class="q-mr-xs"
                      />
                      <router-link
                        v-if="fichaLink(cell.row)"
                        :to="fichaLink(cell.row)!"
                        class="text-weight-bold text-teal-9 elemento-link"
                      >
                        {{ cell.row.elemInventario?.nombre }}
                      </router-link>
                      <span v-else class="text-weight-bold">
                        {{ cell.row.elemInventario?.nombre ?? EMPTY }}
                      </span>
                    </div>
                    <q-chip
                      square
                      dense
                      class="q-ma-none text-weight-medium"
                      :color="estadoColor(cell.row.estadoId)"
                      text-color="white"
                      :icon="estadoIcon(cell.row.estadoId)"
                    >
                      {{ estadoLabel(cell.row.estadoId) }}
                    </q-chip>
                  </div>
                  <div class="q-mt-sm text-weight-medium">
                    {{ cell.row.tipoTarea?.nombre ?? EMPTY }}
                  </div>
                  <div v-if="cell.row.descripcion" class="text-caption text-grey-7">
                    {{ cell.row.descripcion }}
                  </div>
                  <div class="row items-center q-gutter-x-sm q-mt-sm">
                    <q-chip
                      square
                      dense
                      class="q-ma-none"
                      :color="origenColor(cell.row.origen)"
                      text-color="white"
                    >
                      {{ t(`inventarioProgramaciones.origen.${cell.row.origen}`) }}
                    </q-chip>
                    <span class="text-caption">
                      {{ t('programacionesDashboard.columns.proxima') }}:
                      {{ formatDate(cell.row.proximaFecha) }}
                      <template v-if="formatMedida(cell.row.proximoKm, cell.row.proximasHoras)">
                        · {{ formatMedida(cell.row.proximoKm, cell.row.proximasHoras) }}
                      </template>
                    </span>
                  </div>
                  <div v-if="restante(cell.row)" class="q-mt-xs">
                    <span
                      class="text-caption"
                      :class="restante(cell.row)!.negative ? 'text-red-9' : 'text-grey-7'"
                    >
                      {{ t('programacionesDashboard.columns.restante') }}:
                      {{ restante(cell.row)!.text }}
                    </span>
                  </div>
                </q-card-section>
              </q-card>
            </div>
          </template>
        </q-table>
      </template>

      <div v-else ref="listRef" class="grupos-scroll" :style="tableStyle">
        <div v-if="groupError" class="column items-center q-gutter-y-sm q-py-md">
          <div class="text-red-9 text-center">{{ groupError }}</div>
          <q-btn
            flat
            no-caps
            color="primary"
            icon="refresh"
            :label="t('programacionesDashboard.retry')"
            @click="loadAll"
          />
        </div>
        <div v-else-if="groupLoading" class="column q-gutter-y-sm">
          <q-skeleton v-for="n in 5" :key="n" type="rect" height="56px" />
        </div>
        <div v-else-if="visibleGroups.length === 0" class="text-center text-grey-7 q-py-lg">
          {{ t('programacionesDashboard.agrupada.empty') }}
        </div>
        <ProgramacionesAgrupadas
          v-else
          ref="agrupadasRef"
          :groups="visibleGroups"
          :can-open-ficha="canOpenFicha"
        />
      </div>
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';
import ProgramacionesAgrupadas from '@/components/inventario/ProgramacionesAgrupadas.vue';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { useDelegacionesStore } from '@/stores/delegaciones';
import {
  PROGRAMACION_ESTADO,
  useMantenimientoProgramacionesStore,
  type Programacion,
  type ProgramacionEstadoId,
  type ProgramacionOrigen,
} from '@/stores/mantenimientoProgramaciones';
import { useAuthStore } from '@/stores/auth';
import { getApiErrorMessage } from '@/utils/api-error';
import { groupProgramaciones } from '@/utils/programaciones-agrupadas';
import {
  EMPTY,
  estadoColor,
  estadoIcon,
  estadoLabel as estadoLabelBase,
  fichaLink as fichaLinkBase,
  formatDate as formatDateBase,
  formatMedida as formatMedidaBase,
  origenColor,
  restante as restanteBase,
  tipoIcon,
} from '@/utils/programaciones-presentacion';

type OrigenFilter = 'all' | ProgramacionOrigen;

const $q = useQuasar();
const { t, locale } = useI18n();
const store = useMantenimientoProgramacionesStore();
const delegacionesStore = useDelegacionesStore();
const auth = useAuthStore();
const canOpenFicha = computed(() => auth.hasPermission('elementos_inventario.editar'));

// Por defecto, lo accionable: Vencido + Próximo, solo activas.
const DEFAULT_ESTADOS: number[] = [PROGRAMACION_ESTADO.VENCIDO, PROGRAMACION_ESTADO.PROXIMO];

const filters = reactive<{
  estadoIds: number[];
  origen: OrigenFilter;
  delegacionId: number | null;
  activa: boolean;
}>({
  estadoIds: [...DEFAULT_ESTADOS],
  origen: 'all',
  delegacionId: null,
  activa: true,
});
type KpiKey = 'vencidas' | 'proximas' | 'alDia';
const KPI_ESTADO: Record<KpiKey, number> = {
  vencidas: PROGRAMACION_ESTADO.VENCIDO,
  proximas: PROGRAMACION_ESTADO.PROXIMO,
  alDia: PROGRAMACION_ESTADO.AL_DIA,
};
// null = cargando o error (se muestra «—» cuando no está cargando).
const kpis = ref<Record<KpiKey, number | null>>({ vencidas: null, proximas: null, alDia: null });
const kpiLoading = ref(false);
let kpiSeq = 0;

const search = ref(''); // solo cliente: en Lista, sobre la página cargada; en Agrupada, sobre todos

// Vista Lista | Agrupada, recordada en la sesión del navegador (SPEC 67).
type Vista = 'lista' | 'agrupada';
const VISTA_KEY = 'programaciones-dashboard:vista';

function readVista(): Vista {
  try {
    return sessionStorage.getItem(VISTA_KEY) === 'agrupada' ? 'agrupada' : 'lista';
  } catch {
    return 'lista';
  }
}

const vista = ref<Vista>(readVista());
const vistaOptions = computed(() => [
  { label: t('programacionesDashboard.vista.lista'), value: 'lista' },
  { label: t('programacionesDashboard.vista.agrupada'), value: 'agrupada' },
]);

// Vista agrupada: todas las filas en cliente, sin tocar la tabla ni los KPIs.
const allRows = ref<Programacion[]>([]);
const groupLoading = ref(false);
const groupError = ref<string | null>(null);
let groupSeq = 0;
// La Lista no se recarga al volver a ella, salvo que los filtros hayan cambiado mientras tanto.
let listaStale = false;
const agrupadasRef = ref<InstanceType<typeof ProgramacionesAgrupadas> | null>(null);

// El dashboard guarda sus propios datos: no toca items/meta del store (pestaña del elemento).
const rows = ref<Programacion[]>([]);
const errorMessage = ref<string | null>(null);
const loading = ref(false);
let requestSeq = 0;

// Sin ordenación por cabecera: el backend ordena por estado y próxima fecha.
const pagination = ref({ page: 1, rowsPerPage: 15, rowsNumber: 0 });
const loadingAttrs = useDelayedLoading(() => loading.value);

const delegacionOptions = ref<{ label: string; value: number }[]>([]);
const loadingDelegaciones = ref(false);

const estadoOptions = computed(() => [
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

const activaOptions = computed(() => [
  { label: t('inventarioProgramaciones.filters.activas'), value: true },
  { label: t('inventarioProgramaciones.filters.suspendidas'), value: false },
]);

// Color + icono + texto, igual que los chips de estado de la pestaña del elemento.
const kpiCards = computed(() => [
  {
    key: 'vencidas' as const,
    estadoId: KPI_ESTADO.vencidas,
    label: t('programacionesDashboard.kpis.vencidas'),
    icon: 'error',
    color: 'red-8',
    accent: '#c62828',
    value: kpis.value.vencidas,
  },
  {
    key: 'proximas' as const,
    estadoId: KPI_ESTADO.proximas,
    label: t('programacionesDashboard.kpis.proximas'),
    icon: 'schedule',
    color: 'orange-8',
    accent: '#ef6c00',
    value: kpis.value.proximas,
  },
  {
    key: 'alDia' as const,
    estadoId: KPI_ESTADO.alDia,
    label: t('programacionesDashboard.kpis.alDia'),
    icon: 'check_circle',
    color: 'green-8',
    accent: '#2e7d32',
    value: kpis.value.alDia,
  },
]);

const hasFilters = computed(
  () =>
    filters.estadoIds.length !== DEFAULT_ESTADOS.length ||
    !DEFAULT_ESTADOS.every((id) => filters.estadoIds.includes(id)) ||
    filters.origen !== 'all' ||
    filters.delegacionId != null ||
    !filters.activa,
);

// Buscador por nombre del elemento: solo sobre las filas de la página cargada.
const visibleRows = computed(() => {
  const term = (search.value ?? '').trim().toLocaleLowerCase(locale.value);
  if (!term) return rows.value;
  return rows.value.filter((row) =>
    (row.elemInventario?.nombre ?? '').toLocaleLowerCase(locale.value).includes(term),
  );
});

// Buscador en la vista agrupada: sobre todos los grupos cargados, sin peticiones.
const visibleGroups = computed(() => {
  const groups = groupProgramaciones(allRows.value, locale.value);
  const term = (search.value ?? '').trim().toLocaleLowerCase(locale.value);
  if (!term) return groups;
  return groups.filter((g) => g.nombre.toLocaleLowerCase(locale.value).includes(term));
});

const columns = computed<QTableColumn<Programacion>[]>(() => [
  {
    name: 'elemento',
    label: t('programacionesDashboard.columns.elemento'),
    field: (row) => row.elemInventario?.nombre ?? EMPTY,
    align: 'left',
  },
  {
    name: 'tarea',
    label: t('programacionesDashboard.columns.tarea'),
    field: (row) => row.tipoTarea?.nombre ?? EMPTY,
    align: 'left',
  },
  {
    name: 'origen',
    label: t('programacionesDashboard.columns.origen'),
    field: (row) => t(`inventarioProgramaciones.origen.${row.origen}`),
    align: 'left',
  },
  {
    name: 'proxima',
    label: t('programacionesDashboard.columns.proxima'),
    field: 'proximaFecha',
    align: 'left',
  },
  {
    name: 'restante',
    label: t('programacionesDashboard.columns.restante'),
    field: 'proximaFecha',
    align: 'left',
  },
  {
    name: 'estado',
    label: t('programacionesDashboard.columns.estado'),
    field: (row) => row.estado?.nombre ?? EMPTY,
    align: 'left',
  },
]);

// Helpers de presentación compartidos con las tarjetas agrupadas (SPEC 67); aquí solo
// se enlazan con el idioma activo y el permiso de ficha.
const formatDate = (value: string | null) => formatDateBase(value, locale.value);
const formatMedida = (km: number | null, horas: string | null) =>
  formatMedidaBase(km, horas, locale.value, t);
const fichaLink = (row: Programacion) => fichaLinkBase(row, canOpenFicha.value);
const estadoLabel = (id: ProgramacionEstadoId) => estadoLabelBase(id, t);
const restante = (row: Programacion) => restanteBase(row, t);

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  listaStale = false;
  loading.value = true;
  errorMessage.value = null;
  try {
    const result = await store.listProgramaciones({
      page,
      perPage,
      activa: filters.activa,
      ...(filters.estadoIds.length > 0 ? { estadoIds: filters.estadoIds } : {}),
      ...(filters.origen !== 'all' ? { origen: filters.origen } : {}),
      ...(filters.delegacionId != null ? { delegacionId: filters.delegacionId } : {}),
    });
    if (seq !== requestSeq) return;
    rows.value = result.items;
    pagination.value = {
      page: result.meta.currentPage,
      rowsPerPage: result.meta.perPage,
      rowsNumber: result.meta.total,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('programacionesDashboard.fetchError'));
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

async function loadAll() {
  const seq = ++groupSeq;
  groupLoading.value = true;
  groupError.value = null;
  try {
    const result = await store.listAllProgramaciones({
      activa: filters.activa,
      ...(filters.estadoIds.length > 0 ? { estadoIds: filters.estadoIds } : {}),
      ...(filters.origen !== 'all' ? { origen: filters.origen } : {}),
      ...(filters.delegacionId != null ? { delegacionId: filters.delegacionId } : {}),
    });
    if (seq !== groupSeq) return;
    allRows.value = result;
  } catch (error) {
    if (seq !== groupSeq) return;
    allRows.value = [];
    groupError.value = getApiErrorMessage(error, t('programacionesDashboard.fetchError'));
  } finally {
    if (seq === groupSeq) groupLoading.value = false;
  }
}

// Recarga la vista activa; la otra se marca como desactualizada si hace falta.
function loadActive(page = 1) {
  if (vista.value === 'agrupada') {
    listaStale = true;
    return loadAll();
  }
  return load(page, pagination.value.rowsPerPage);
}

function onVistaChange() {
  try {
    sessionStorage.setItem(VISTA_KEY, vista.value);
  } catch {
    // sessionStorage no disponible: la elección solo dura mientras la página siga abierta.
  }
  void nextTick(updateTableHeight);
  if (vista.value === 'agrupada') return loadAll();
  if (listaStale) return load(1, pagination.value.rowsPerPage);
}

// Contadores por estado: `meta.total` de una petición per_page=1 por estado. Respetan origen,
// delegación y situación, pero no el filtro de estado ni el buscador. Fallan de forma independiente.
async function loadKpis() {
  const seq = ++kpiSeq;
  kpiLoading.value = true;
  const keys = Object.keys(KPI_ESTADO) as KpiKey[];
  await Promise.all(
    keys.map(async (key) => {
      try {
        const result = await store.listProgramaciones({
          page: 1,
          perPage: 1,
          activa: filters.activa,
          estadoIds: [KPI_ESTADO[key]],
          ...(filters.origen !== 'all' ? { origen: filters.origen } : {}),
          ...(filters.delegacionId != null ? { delegacionId: filters.delegacionId } : {}),
        });
        if (seq === kpiSeq) kpis.value[key] = result.meta.total;
      } catch {
        if (seq === kpiSeq) kpis.value[key] = null;
      }
    }),
  );
  if (seq === kpiSeq) kpiLoading.value = false;
}

function reload() {
  void loadKpis();
  return loadActive(pagination.value.page);
}

function isKpiActive(estadoId: number): boolean {
  return filters.estadoIds.length === 1 && filters.estadoIds[0] === estadoId;
}

// Pulsar una tarjeta deja solo ese estado; pulsarla de nuevo restaura el valor por defecto.
function onKpiClick(estadoId: number) {
  filters.estadoIds = isKpiActive(estadoId) ? [...DEFAULT_ESTADOS] : [estadoId];
  return onEstadoChange();
}

function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  const { page, rowsPerPage } = requestProps.pagination;
  return load(page, rowsPerPage);
}

// Cambiar cualquier filtro vuelve a la página 1. El estado no afecta a los KPIs.
function onEstadoChange() {
  return loadActive();
}

function onFilterChange() {
  void loadKpis();
  return loadActive();
}

function clearFilters() {
  filters.estadoIds = [...DEFAULT_ESTADOS];
  filters.origen = 'all';
  filters.delegacionId = null;
  filters.activa = true;
  search.value = '';
  void loadKpis();
  return loadActive();
}

async function loadDelegaciones() {
  loadingDelegaciones.value = true;
  try {
    const all = await delegacionesStore.fetchDelegacionesSelector();
    delegacionOptions.value = all.map((d) => ({ label: d.nombre, value: d.id }));
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('programacionesDashboard.delegacionesError')),
    });
  } finally {
    loadingDelegaciones.value = false;
  }
}

// Alto máximo: la tabla ocupa el resto de la ventana y hace scroll interno (cabecera fija).
// En móvil (grid) no se fija: la página hace scroll con normalidad.
const TABLE_MIN_HEIGHT = 320;
const TABLE_BOTTOM_GAP = 48; // padding de la tarjeta + margen inferior de la página
const topRef = ref<HTMLElement | null>(null);
const tableRef = ref<{ $el: HTMLElement } | null>(null);
const listRef = ref<HTMLElement | null>(null);
const tableHeight = ref<number | null>(null);
let resizeObserver: ResizeObserver | undefined;

const tableStyle = computed(() =>
  $q.screen.lt.sm || tableHeight.value === null ? undefined : { height: `${tableHeight.value}px` },
);

function updateTableHeight() {
  const el =
    vista.value === 'agrupada'
      ? listRef.value
      : (tableRef.value?.$el ?? topRef.value?.nextElementSibling);
  if (!(el instanceof HTMLElement)) return;
  // Posición absoluta de la tabla, independiente del scroll actual y de su propio alto.
  const top = el.getBoundingClientRect().top + window.scrollY;
  tableHeight.value = Math.max(
    TABLE_MIN_HEIGHT,
    Math.floor(window.innerHeight - top - TABLE_BOTTOM_GAP),
  );
}

onMounted(() => {
  void nextTick(updateTableHeight);
  window.addEventListener('resize', updateTableHeight);
  if (topRef.value && typeof ResizeObserver !== 'undefined') {
    // Filtros que se reorganizan o chips que añaden líneas desplazan la tabla hacia abajo.
    resizeObserver = new ResizeObserver(updateTableHeight);
    resizeObserver.observe(topRef.value);
  }
  void loadDelegaciones();
  void loadKpis();
  if (vista.value === 'agrupada') {
    listaStale = true;
    void loadAll();
  } else {
    void load(1, pagination.value.rowsPerPage);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateTableHeight);
  resizeObserver?.disconnect();
});
</script>

<style scoped>
/* Cabecera fija mientras el cuerpo de la tabla hace scroll (las cabeceras ya son opacas). */
.sticky-header-table :deep(thead tr th) {
  position: sticky;
  z-index: 1;
  top: 0;
}

.grupos-scroll {
  overflow-y: auto;
}

.elemento-link {
  text-decoration: none;
}

.elemento-link:hover {
  text-decoration: underline;
}

.kpi-card {
  border-left: 4px solid var(--kpi-color);
  transition:
    box-shadow 0.2s,
    background-color 0.2s;
}

.kpi-card:hover,
.kpi-card:focus-visible {
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}

.kpi-card--active {
  background-color: color-mix(in srgb, var(--kpi-color) 12%, transparent);
  box-shadow: 0 0 0 2px var(--kpi-color);
}
</style>
