<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 30vh">
      <div class="row items-center q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{
            isEditMode
              ? t('admin.mantenimientoPlanForm.editTitle')
              : t('admin.mantenimientoPlanForm.createTitle')
          }}
        </div>
      </div>

      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner-dots color="primary" size="40px" />
      </div>

      <div v-else-if="loadError" class="column items-center q-gutter-y-md q-pa-lg">
        <div class="text-red-9">{{ loadError }}</div>
        <div class="row q-gutter-x-sm">
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="refresh"
            class="elegant-btn"
            :label="t('admin.categoriaForm.retryButton')"
            @click="loadPlan"
          />
          <q-btn
            flat
            no-caps
            color="grey-8"
            :label="t('admin.categoriaForm.backToListButton')"
            @click="goToList"
          />
        </div>
      </div>

      <template v-else>
        <div class="text-subtitle1 text-weight-bold text-teal-10 font-outfit q-mb-sm">
          {{ t('admin.mantenimientoPlanForm.dataTitle') }}
        </div>
        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <div class="row q-col-gutter-md items-center">
            <div class="col-12 col-md-8">
              <q-input
                v-model="nombre"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoPlanForm.nombreLabel')"
                :disable="readonly"
                :rules="nombreRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-md-4">
              <q-toggle
                v-model="activo"
                color="teal-9"
                :label="t('admin.mantenimientoPlanForm.activoLabel')"
                :disable="readonly"
              />
            </div>
          </div>

          <div class="row justify-end q-gutter-x-sm">
            <q-btn flat no-caps color="grey-7" :label="t('common.cancel')" @click="goToList" />
            <q-btn
              v-if="!readonly"
              unelevated
              no-caps
              color="primary"
              class="elegant-btn px-lg"
              :label="t('common.save')"
              :loading="saving"
              @click="onSubmit"
            />
          </div>
        </q-form>

        <q-separator class="q-my-lg" />

        <div class="row items-center q-mb-sm">
          <div class="text-subtitle1 text-weight-bold text-teal-10 font-outfit">
            {{ t('admin.mantenimientoPlanForm.reglasTitle') }}
          </div>
          <q-space />
          <q-btn
            v-if="plan && auth.hasPermission('catalogos.editar')"
            unelevated
            no-caps
            color="primary"
            icon="add"
            class="elegant-btn"
            :label="t('admin.mantenimientoPlanForm.addRegla')"
            @click="openReglaCreate"
          />
        </div>

        <div v-if="!plan" class="text-grey-7 q-pa-md">
          {{ t('admin.mantenimientoPlanForm.saveFirstHint') }}
        </div>

        <q-table
          v-else
          flat
          bordered
          dense
          class="elegant-table"
          :rows="plan.reglas ?? []"
          :columns="reglaColumns"
          row-key="id"
          hide-pagination
          :rows-per-page-options="[0]"
        >
          <template #no-data>
            <div class="full-width text-center text-grey-7 q-pa-md">
              {{ t('admin.mantenimientoPlanForm.noReglas') }}
            </div>
          </template>
          <template #body-cell-activa="cellProps">
            <q-td :props="cellProps">
              <q-chip
                dense
                square
                :color="cellProps.row.activa ? 'teal-9' : 'grey-5'"
                text-color="white"
              >
                {{
                  cellProps.row.activa
                    ? t('admin.mantenimientoPlanForm.activaChip')
                    : t('admin.mantenimientoPlanForm.inactivaChip')
                }}
              </q-chip>
            </q-td>
          </template>
          <template #body-cell-actions="cellProps">
            <q-td :props="cellProps" class="text-center q-gutter-x-sm">
              <q-btn
                v-if="auth.hasPermission('catalogos.editar')"
                flat
                round
                dense
                size="sm"
                color="primary"
                icon="edit"
                @click="openReglaEdit(cellProps.row)"
              >
                <q-tooltip>{{ t('admin.mantenimientoPlanForm.editReglaTooltip') }}</q-tooltip>
              </q-btn>
              <q-btn
                v-if="auth.hasPermission('catalogos.editar')"
                flat
                round
                dense
                size="sm"
                color="negative"
                icon="delete"
                @click="onReglaDeleteConfirm(cellProps.row)"
              >
                <q-tooltip>{{ t('admin.mantenimientoPlanForm.deleteReglaTooltip') }}</q-tooltip>
              </q-btn>
            </q-td>
          </template>
        </q-table>

        <MantenimientoReglaFormDialog
          v-if="plan"
          v-model="reglaDialogVisible"
          :plan-id="plan.id"
          :regla="editingRegla"
          :used-tipo-tarea-ids="usedTipoTareaIds"
          @saved="onReglaSaved"
        />
      </template>
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar, type QForm, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import {
  useMantenimientoPlanesStore,
  type MantenimientoPlan,
  type MantenimientoRegla,
  type MantenimientoPlanPayload,
} from '@/stores/mantenimientoPlanes';
import { getApiErrorMessage } from '@/utils/api-error';
import MantenimientoReglaFormDialog from '@/components/admin/MantenimientoReglaFormDialog.vue';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';

const LIST_PATH = '/admin/planes-mantenimiento';

const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const store = useMantenimientoPlanesStore();

// Modo deducido de la ruta: sin parámetro `id` → alta; con `id` → edición.
const planId = computed(() => {
  const raw = route.params.id;
  return typeof raw === 'string' ? Number(raw) : null;
});
const isEditMode = computed(() => planId.value !== null);
const readonly = computed(() => isEditMode.value && !auth.hasPermission('catalogos.editar'));

const formRef = ref<QForm | null>(null);
const plan = ref<MantenimientoPlan | null>(null);
const loading = ref(false);
const loadError = ref<string | null>(null);
const saving = ref(false);

const nombre = ref('');
const activo = ref(true);

const nombreRules = [
  (val: string) => !!val?.trim() || t('admin.mantenimientoPlanForm.nombreRequired'),
  (val: string) => val.trim().length <= 150 || t('admin.mantenimientoPlanForm.nombreTooLong'),
];

function goToList() {
  void router.push(LIST_PATH);
}

function fillForm(source: MantenimientoPlan | null) {
  nombre.value = source?.nombre ?? '';
  activo.value = source?.activo ?? true;
  formRef.value?.resetValidation();
}

// Contador de petición: ignora respuestas tardías de otro plan.
let loadRequest = 0;

async function loadPlan() {
  const id = planId.value;
  const request = ++loadRequest;
  loadError.value = null;

  if (id === null) {
    plan.value = null;
    loading.value = false;
    fillForm(null);
    return;
  }
  if (!Number.isInteger(id) || id <= 0) {
    void router.replace(LIST_PATH);
    return;
  }

  loading.value = true;
  try {
    const loaded = await store.fetchPlan(id);
    if (request !== loadRequest) return;
    plan.value = loaded;
    fillForm(loaded);
  } catch (error) {
    if (request !== loadRequest) return;
    plan.value = null;
    loadError.value = getApiErrorMessage(error, t('admin.mantenimientoPlanForm.loadError'));
  } finally {
    if (request === loadRequest) loading.value = false;
  }
}

// Al pasar de /nuevo a /:id tras crear, el componente se reutiliza: se recarga.
watch(planId, () => {
  void loadPlan();
});

onMounted(() => {
  void loadPlan();
});

// ------------------------------------------------------------------
// Reglas del plan
// ------------------------------------------------------------------

function formatInterval(valor: number | null, aviso: number | null) {
  if (valor === null) return '—';
  return aviso === null
    ? String(valor)
    : `${valor} (${t('admin.mantenimientoPlanForm.avisoShort', { valor: aviso })})`;
}

const reglaColumns = computed<QTableColumn<MantenimientoRegla>[]>(() => [
  {
    name: 'tipoTarea',
    label: t('admin.mantenimientoPlanForm.columns.tipoTarea'),
    field: (row) => `${row.tipoTarea.codigo} — ${row.tipoTarea.nombre}`,
    align: 'left',
  },
  {
    name: 'periodicidad',
    label: t('admin.mantenimientoPlanForm.columns.periodicidad'),
    field: (row) => t(`admin.mantenimientoReglaForm.periodicidad.${row.tipoPeriodicidadId}`),
    align: 'left',
  },
  {
    name: 'dias',
    label: t('admin.mantenimientoPlanForm.columns.dias'),
    field: (row) => formatInterval(row.intervaloDias, row.avisoAntelacionDias),
    align: 'right',
  },
  {
    name: 'km',
    label: t('admin.mantenimientoPlanForm.columns.km'),
    field: (row) => formatInterval(row.intervaloKm, row.avisoAntelacionKm),
    align: 'right',
  },
  {
    name: 'horas',
    label: t('admin.mantenimientoPlanForm.columns.horas'),
    field: (row) => formatInterval(row.intervaloHoras, row.avisoAntelacionHoras),
    align: 'right',
  },
  {
    name: 'activa',
    label: t('admin.mantenimientoPlanForm.columns.activa'),
    field: 'activa',
    align: 'left',
  },
  {
    name: 'actions',
    label: t('admin.mantenimientoPlanForm.columns.actions'),
    field: 'id',
    align: 'center',
  },
]);

const reglaDialogVisible = ref(false);
const editingRegla = ref<MantenimientoRegla | null>(null);

// Un tipo de tarea no se repite dentro del plan.
const usedTipoTareaIds = computed(() => (plan.value?.reglas ?? []).map((r) => r.tipoTareaId));

function openReglaCreate() {
  editingRegla.value = null;
  reglaDialogVisible.value = true;
}

function openReglaEdit(regla: MantenimientoRegla) {
  editingRegla.value = regla;
  reglaDialogVisible.value = true;
}

// Recarga el detalle del plan sin tocar el formulario (puede tener cambios sin guardar).
async function reloadPlanReglas() {
  if (planId.value === null) return;
  try {
    plan.value = await store.fetchPlan(planId.value);
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.mantenimientoPlanForm.loadError')),
    });
  }
}

async function onReglaSaved() {
  reglaDialogVisible.value = false;
  await reloadPlanReglas();
}

function onReglaDeleteConfirm(regla: MantenimientoRegla) {
  $q.dialog({
    title: t('admin.mantenimientoPlanForm.deleteReglaTitle'),
    message: t('admin.mantenimientoPlanForm.deleteReglaMessage', {
      name: `${regla.tipoTarea.codigo} — ${regla.tipoTarea.nombre}`,
    }),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onReglaDelete(regla);
  });
}

async function onReglaDelete(regla: MantenimientoRegla) {
  try {
    await store.deleteRegla(regla.id);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('admin.mantenimientoPlanForm.reglaDeleteSuccess'),
    });
    await reloadPlanReglas();
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.mantenimientoPlanForm.reglaDeleteError')),
    });
  }
}

function buildPayload(): MantenimientoPlanPayload {
  return { nombre: nombre.value.trim(), activo: activo.value };
}

async function onSubmit() {
  const isValid = await formRef.value?.validate();
  if (!isValid) {
    return;
  }

  saving.value = true;
  try {
    const payload = buildPayload();
    if (isEditMode.value && planId.value !== null) {
      await store.updatePlan(planId.value, payload);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('admin.mantenimientoPlanForm.updated'),
      });
      await loadPlan();
    } else {
      const created = await store.createPlan(payload);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('admin.mantenimientoPlanForm.created'),
      });
      // Habilita la gestión de reglas navegando al detalle del plan.
      await router.replace(`${LIST_PATH}/${created.id}`);
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.mantenimientoPlanForm.saveError')),
    });
  } finally {
    saving.value = false;
  }
}
</script>
