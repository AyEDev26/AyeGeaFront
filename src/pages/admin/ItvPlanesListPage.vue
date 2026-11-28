<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ t('admin.itvPlanes.title') }}
        </div>
        <q-btn
          v-if="auth.hasPermission('catalogos.crear')"
          unelevated
          no-caps
          color="primary"
          icon="add"
          :label="t('admin.itvPlanes.newButton')"
          class="elegant-btn"
          @click="router.push('/admin/planes-itv/nuevo')"
        />
      </div>

      <div class="row q-col-gutter-sm q-mb-md items-start">
        <div class="col-12 col-md-3">
          <q-input
            v-model="filters.buscar"
            outlined
            dense
            clearable
            class="elegant-input"
            :label="t('admin.itvPlanes.filters.buscarLabel')"
            @keyup.enter="onFilterClick"
          />
        </div>
        <div class="col-12 col-md-2">
          <q-select
            v-model="filters.activo"
            outlined
            dense
            emit-value
            map-options
            class="elegant-input"
            :options="activoOptions"
            :label="t('admin.itvPlanes.filters.activoLabel')"
          />
        </div>
        <div class="col-12 col-md-2">
          <q-input
            v-model="filters.vigenteEn"
            outlined
            dense
            clearable
            type="date"
            stack-label
            class="elegant-input"
            :label="t('admin.itvPlanes.filters.vigenteEnLabel')"
            @keyup.enter="onFilterClick"
          />
        </div>
        <div class="col-12 col-md-3 row q-gutter-x-sm items-center">
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="filter_alt"
            class="elegant-btn"
            :label="t('admin.itvPlanes.filters.filterButton')"
            @click="onFilterClick"
          />
          <q-btn
            flat
            no-caps
            color="grey-8"
            :label="t('admin.itvPlanes.filters.clearButton')"
            @click="onClearClick"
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
        v-bind="storeLoadingAttrs"
        @request="onRequest"
      >
        <template #body-cell-activo="props">
          <q-td :props="props">
            <q-chip dense square :color="props.row.activo ? 'teal-9' : 'grey-5'" text-color="white">
              {{
                props.row.activo
                  ? t('admin.itvPlanes.activeChip')
                  : t('admin.itvPlanes.inactiveChip')
              }}
            </q-chip>
          </q-td>
        </template>
        <template #body-cell-actions="props">
          <q-td :props="props" class="text-center q-gutter-x-sm">
            <q-btn
              v-if="auth.hasPermission('catalogos.editar')"
              flat
              round
              dense
              size="sm"
              color="primary"
              icon="edit"
              @click="router.push(`/admin/planes-itv/${props.row.id}`)"
            >
              <q-tooltip>{{ t('admin.itvPlanes.editTooltip') }}</q-tooltip>
            </q-btn>
            <q-btn
              v-if="auth.hasPermission('catalogos.eliminar')"
              flat
              round
              dense
              size="sm"
              color="negative"
              icon="delete"
              @click="onDeleteConfirm(props.row)"
            >
              <q-tooltip>{{ t('admin.itvPlanes.deleteTooltip') }}</q-tooltip>
            </q-btn>
          </q-td>
        </template>
      </q-table>
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useItvPlanesStore, type ItvPlan, type ItvPlanesFilters } from '@/stores/itvPlanes';
import { useAuthStore } from '@/stores/auth';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDate } from '@/utils/date';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';

const $q = useQuasar();
const router = useRouter();
const { t, locale } = useI18n();
const store = useItvPlanesStore();
const auth = useAuthStore();

function formatVigencia(_value: unknown, row: ItvPlan) {
  const desde = formatDate(row.vigenteDesde, locale.value);
  const hasta = formatDate(row.vigenteHasta, locale.value);
  if (row.vigenteDesde && row.vigenteHasta) return `${desde} → ${hasta}`;
  if (row.vigenteDesde) return t('admin.itvPlanes.vigenciaFrom', { fecha: desde });
  if (row.vigenteHasta) return t('admin.itvPlanes.vigenciaUntil', { fecha: hasta });
  return '—';
}

const columns = computed<QTableColumn<ItvPlan>[]>(() => [
  {
    name: 'nombre',
    label: t('admin.itvPlanes.columns.nombre'),
    field: 'nombre',
    align: 'left',
  },
  {
    name: 'categoriaItv',
    label: t('admin.itvPlanes.columns.categoriaItv'),
    field: 'categoriaItv',
    align: 'left',
    format: (value: string | null) => value || '—',
  },
  {
    name: 'norma',
    label: t('admin.itvPlanes.columns.norma'),
    field: 'norma',
    align: 'left',
    format: (value: string | null) => value || '—',
  },
  {
    name: 'vigencia',
    label: t('admin.itvPlanes.columns.vigencia'),
    field: (row) => row,
    align: 'left',
    format: formatVigencia,
  },
  {
    name: 'tramos',
    label: t('admin.itvPlanes.columns.tramos'),
    field: 'tramosCount',
    align: 'left',
    format: (value: number) => t('admin.itvPlanes.tramosCount', { count: value }, value),
  },
  {
    name: 'vehiculos',
    label: t('admin.itvPlanes.columns.vehiculos'),
    field: 'elemsInventarioCount',
    align: 'right',
  },
  {
    name: 'activo',
    label: t('admin.itvPlanes.columns.activo'),
    field: 'activo',
    align: 'left',
  },
  {
    name: 'actions',
    label: t('admin.itvPlanes.columns.actions'),
    field: 'id',
    align: 'center',
  },
]);

// Tri-estado: null = todos (no se envía el parámetro).
const activoOptions = computed(() => [
  { label: t('admin.itvPlanes.filters.all'), value: null },
  { label: t('admin.itvPlanes.filters.active'), value: true },
  { label: t('admin.itvPlanes.filters.inactive'), value: false },
]);

const pagination = ref({
  page: 1,
  rowsPerPage: 15,
  rowsNumber: 0,
});

const filters = ref<{ buscar: string | null; activo: boolean | null; vigenteEn: string | null }>({
  buscar: '',
  activo: null,
  vigenteEn: null,
});

// Última combinación aplicada (vía "Filtrar" o "Limpiar"); el cambio de página la conserva.
const appliedFilters = ref<ItvPlanesFilters>({});

function notifyError(error: unknown, fallback: string) {
  $q.notify({ type: 'negative', color: 'red-9', message: getApiErrorMessage(error, fallback) });
}

// Sincroniza la paginación local ante cualquier refresco (incluido el borrado).
watch(
  () => store.meta,
  (meta) => {
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
    };
  },
  { deep: true },
);

function buildFilters(): ItvPlanesFilters {
  return {
    ...(filters.value.buscar ? { buscar: filters.value.buscar } : {}),
    ...(filters.value.activo !== null ? { activo: filters.value.activo } : {}),
    ...(filters.value.vigenteEn ? { vigenteEn: filters.value.vigenteEn } : {}),
  };
}

async function load(page: number, rowsPerPage: number) {
  try {
    await store.fetchPlanes(page, rowsPerPage, appliedFilters.value);
  } catch (error) {
    notifyError(error, t('admin.itvPlanes.fetchError'));
  }
}

async function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  const { page, rowsPerPage } = requestProps.pagination;
  pagination.value = { ...pagination.value, page, rowsPerPage };
  await load(page, rowsPerPage);
}

async function onFilterClick() {
  appliedFilters.value = buildFilters();
  await load(1, pagination.value.rowsPerPage);
}

async function onClearClick() {
  filters.value = { buscar: '', activo: null, vigenteEn: null };
  appliedFilters.value = {};
  await load(1, pagination.value.rowsPerPage);
}

onMounted(() => {
  void onRequest({
    pagination: { page: pagination.value.page, rowsPerPage: pagination.value.rowsPerPage },
  });
});

function onDeleteConfirm(row: ItvPlan) {
  $q.dialog({
    title: t('admin.itvPlanes.deleteDialogTitle'),
    message: t('admin.itvPlanes.deleteDialogMessage', { name: row.nombre }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onDelete(row);
  });
}

async function onDelete(row: ItvPlan) {
  try {
    await store.deletePlan(row.id);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('admin.itvPlanes.deleteSuccess'),
    });
  } catch (error) {
    notifyError(error, t('admin.itvPlanes.deleteError'));
  }
}

const storeLoadingAttrs = useDelayedLoading(() => store.loading);
</script>
