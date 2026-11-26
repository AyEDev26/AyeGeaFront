<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ t('admin.mantenimientoTiposTarea.title') }}
        </div>
        <q-btn
          v-if="auth.hasPermission('catalogos.crear')"
          unelevated
          no-caps
          color="primary"
          icon="add"
          :label="t('admin.mantenimientoTiposTarea.newButton')"
          class="elegant-btn"
          @click="openCreateDialog"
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
            :label="t('admin.mantenimientoTiposTarea.filters.buscarLabel')"
            @keyup.enter="onFilterClick"
          />
        </div>
        <div class="col-12 col-md-3">
          <q-input
            v-model="filters.categoria"
            outlined
            dense
            clearable
            class="elegant-input"
            :label="t('admin.mantenimientoTiposTarea.filters.categoriaLabel')"
            @keyup.enter="onFilterClick"
          />
        </div>
        <div class="col-6 col-md-2">
          <q-select
            v-model="filters.esLegal"
            outlined
            dense
            emit-value
            map-options
            class="elegant-input"
            :options="esLegalOptions"
            :label="t('admin.mantenimientoTiposTarea.filters.esLegalLabel')"
          />
        </div>
        <div class="col-6 col-md-2">
          <q-select
            v-model="filters.activo"
            outlined
            dense
            emit-value
            map-options
            class="elegant-input"
            :options="activoOptions"
            :label="t('admin.mantenimientoTiposTarea.filters.activoLabel')"
          />
        </div>
        <div class="col-12 col-md-2 row q-gutter-x-sm items-center">
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="filter_alt"
            class="elegant-btn"
            :label="t('admin.mantenimientoTiposTarea.filters.filterButton')"
            @click="onFilterClick"
          />
          <q-btn
            flat
            no-caps
            color="grey-8"
            :label="t('admin.mantenimientoTiposTarea.filters.clearButton')"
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
        <template #body-cell-esLegal="props">
          <q-td :props="props">
            <q-chip
              dense
              square
              :color="props.row.esLegal ? 'teal-9' : 'grey-5'"
              text-color="white"
              :icon="props.row.esLegal ? 'gavel' : undefined"
            >
              {{
                props.row.esLegal
                  ? t('admin.mantenimientoTiposTarea.legalYes')
                  : t('admin.mantenimientoTiposTarea.legalNo')
              }}
            </q-chip>
          </q-td>
        </template>
        <template #body-cell-activo="props">
          <q-td :props="props">
            <q-chip dense square :color="props.row.activo ? 'teal-9' : 'grey-5'" text-color="white">
              {{
                props.row.activo
                  ? t('admin.mantenimientoTiposTarea.activeChip')
                  : t('admin.mantenimientoTiposTarea.inactiveChip')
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
              @click="openEditDialog(props.row)"
            >
              <q-tooltip>{{ t('admin.mantenimientoTiposTarea.editTooltip') }}</q-tooltip>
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
              <q-tooltip>{{ t('admin.mantenimientoTiposTarea.deleteTooltip') }}</q-tooltip>
            </q-btn>
          </q-td>
        </template>
      </q-table>

      <MantenimientoTipoTareaFormDialog
        v-model="formDialogVisible"
        :tipo-tarea="editingTipoTarea"
        @saved="onSaved"
      />
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import {
  useMantenimientoTiposTareaStore,
  type MantenimientoTipoTarea,
  type MantenimientoTiposTareaFilters,
} from '@/stores/mantenimientoTiposTarea';
import { useAuthStore } from '@/stores/auth';
import { getApiErrorMessage } from '@/utils/api-error';
import MantenimientoTipoTareaFormDialog from '@/components/admin/MantenimientoTipoTareaFormDialog.vue';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';

const $q = useQuasar();
const { t } = useI18n();
const store = useMantenimientoTiposTareaStore();
const auth = useAuthStore();

const columns = computed<QTableColumn<MantenimientoTipoTarea>[]>(() => [
  {
    name: 'codigo',
    label: t('admin.mantenimientoTiposTarea.columns.codigo'),
    field: 'codigo',
    align: 'left',
  },
  {
    name: 'nombre',
    label: t('admin.mantenimientoTiposTarea.columns.nombre'),
    field: 'nombre',
    align: 'left',
  },
  {
    name: 'categoria',
    label: t('admin.mantenimientoTiposTarea.columns.categoria'),
    field: 'categoria',
    align: 'left',
    format: (val: string | null) => val ?? '—',
  },
  {
    name: 'esLegal',
    label: t('admin.mantenimientoTiposTarea.columns.esLegal'),
    field: 'esLegal',
    align: 'left',
  },
  {
    name: 'duracion',
    label: t('admin.mantenimientoTiposTarea.columns.duracion'),
    field: 'duracionEstimadaMin',
    align: 'right',
    format: (val: number | null) => (val === null ? '—' : String(val)),
  },
  {
    name: 'coste',
    label: t('admin.mantenimientoTiposTarea.columns.coste'),
    field: 'costeEstimado',
    align: 'right',
    format: (val: number | null) => (val === null ? '—' : val.toFixed(2)),
  },
  {
    name: 'activo',
    label: t('admin.mantenimientoTiposTarea.columns.activo'),
    field: 'activo',
    align: 'left',
  },
  {
    name: 'actions',
    label: t('admin.mantenimientoTiposTarea.columns.actions'),
    field: 'id',
    align: 'center',
  },
]);

// Tri-estado: null = todos (no se envía el parámetro).
const esLegalOptions = computed(() => [
  { label: t('admin.mantenimientoTiposTarea.filters.all'), value: null },
  { label: t('admin.mantenimientoTiposTarea.filters.yes'), value: true },
  { label: t('admin.mantenimientoTiposTarea.filters.no'), value: false },
]);
const activoOptions = computed(() => [
  { label: t('admin.mantenimientoTiposTarea.filters.all'), value: null },
  { label: t('admin.mantenimientoTiposTarea.filters.active'), value: true },
  { label: t('admin.mantenimientoTiposTarea.filters.inactive'), value: false },
]);

const pagination = ref({
  page: 1,
  rowsPerPage: 15,
  rowsNumber: 0,
});

const filters = ref<{
  buscar: string | null;
  categoria: string | null;
  esLegal: boolean | null;
  activo: boolean | null;
}>({ buscar: '', categoria: '', esLegal: null, activo: null });

// Última combinación aplicada (vía "Filtrar" o "Limpiar"); el cambio de página la conserva.
const appliedFilters = ref<MantenimientoTiposTareaFilters>({});

const formDialogVisible = ref(false);
const editingTipoTarea = ref<MantenimientoTipoTarea | null>(null);

function notifyError(error: unknown, fallback: string) {
  $q.notify({ type: 'negative', color: 'red-9', message: getApiErrorMessage(error, fallback) });
}

// Sincroniza la paginación local ante cualquier refresco (incluidas mutaciones del store).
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

function buildFilters(): MantenimientoTiposTareaFilters {
  return {
    ...(filters.value.buscar ? { buscar: filters.value.buscar } : {}),
    ...(filters.value.categoria ? { categoria: filters.value.categoria } : {}),
    ...(filters.value.esLegal !== null ? { esLegal: filters.value.esLegal } : {}),
    ...(filters.value.activo !== null ? { activo: filters.value.activo } : {}),
  };
}

async function load(page: number, rowsPerPage: number) {
  try {
    await store.fetchTiposTarea(page, rowsPerPage, appliedFilters.value);
  } catch (error) {
    notifyError(error, t('admin.mantenimientoTiposTarea.fetchError'));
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
  filters.value = { buscar: '', categoria: '', esLegal: null, activo: null };
  appliedFilters.value = {};
  await load(1, pagination.value.rowsPerPage);
}

onMounted(() => {
  void onRequest({
    pagination: { page: pagination.value.page, rowsPerPage: pagination.value.rowsPerPage },
  });
});

function onDeleteConfirm(row: MantenimientoTipoTarea) {
  $q.dialog({
    title: t('admin.mantenimientoTiposTarea.deleteDialogTitle'),
    message: t('admin.mantenimientoTiposTarea.deleteDialogMessage', {
      name: `${row.codigo} — ${row.nombre}`,
    }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onDelete(row);
  });
}

async function onDelete(row: MantenimientoTipoTarea) {
  try {
    await store.deleteTipoTarea(row.id);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('admin.mantenimientoTiposTarea.deleteSuccess'),
    });
  } catch (error) {
    notifyError(error, t('admin.mantenimientoTiposTarea.deleteError'));
  }
}

function openCreateDialog() {
  editingTipoTarea.value = null;
  formDialogVisible.value = true;
}

function openEditDialog(row: MantenimientoTipoTarea) {
  editingTipoTarea.value = row;
  formDialogVisible.value = true;
}

function onSaved() {
  formDialogVisible.value = false;
}

const storeLoadingAttrs = useDelayedLoading(() => store.loading);
</script>
