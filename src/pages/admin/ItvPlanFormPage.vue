<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 30vh">
      <div class="row items-center q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ isEditMode ? t('admin.itvPlanForm.editTitle') : t('admin.itvPlanForm.createTitle') }}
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
          {{ t('admin.itvPlanForm.dataTitle') }}
        </div>
        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <div class="row q-col-gutter-md items-start">
            <div class="col-12 col-md-6">
              <q-input
                v-model="nombre"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.itvPlanForm.nombreLabel')"
                :disable="readonly"
                :rules="nombreRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-md-3">
              <q-input
                v-model="categoriaItv"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.itvPlanForm.categoriaItvLabel')"
                :disable="readonly"
                :rules="categoriaItvRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-md-3">
              <q-input
                v-model="norma"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.itvPlanForm.normaLabel')"
                :disable="readonly"
              />
            </div>
            <div class="col-12 col-md-3">
              <q-input
                v-model="vigenteDesde"
                outlined
                dense
                clearable
                type="date"
                stack-label
                class="elegant-input"
                :label="t('admin.itvPlanForm.vigenteDesdeLabel')"
                :disable="readonly"
              />
            </div>
            <div class="col-12 col-md-3">
              <q-input
                v-model="vigenteHasta"
                outlined
                dense
                clearable
                type="date"
                stack-label
                class="elegant-input"
                :label="t('admin.itvPlanForm.vigenteHastaLabel')"
                :disable="readonly"
                :rules="vigenteHastaRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-md-3">
              <q-input
                v-model="avisoAntelacionDias"
                outlined
                dense
                type="number"
                class="elegant-input"
                :label="t('admin.itvPlanForm.avisoAntelacionLabel')"
                :disable="readonly"
                :rules="avisoRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-md-3">
              <q-toggle
                v-model="activo"
                color="teal-9"
                :label="t('admin.itvPlanForm.activoLabel')"
                :disable="readonly"
              />
            </div>
          </div>

          <q-banner
            v-if="isEditMode && vehiculosAsignados > 0"
            rounded
            dense
            class="bg-blue-1 text-blue-10"
          >
            <template #avatar>
              <q-icon name="info" color="blue-8" />
            </template>
            {{ t('admin.itvPlanForm.vehiculosWarning', { count: vehiculosAsignados }) }}
          </q-banner>

          <q-separator class="q-my-md" />

          <div class="row items-center q-mb-xs">
            <div class="text-subtitle1 text-weight-bold text-teal-10 font-outfit">
              {{ t('admin.itvPlanForm.tramosTitle') }}
            </div>
            <q-space />
            <q-btn
              v-if="!readonly"
              unelevated
              no-caps
              color="primary"
              icon="add"
              class="elegant-btn"
              :label="t('admin.itvPlanForm.addTramo')"
              @click="addTramo"
            />
          </div>
          <div class="text-caption text-grey-7 q-mb-sm">
            {{ t('admin.itvPlanForm.tramosHint') }}
          </div>

          <q-table
            flat
            bordered
            dense
            class="elegant-table"
            :rows="tramos"
            :columns="tramoColumns"
            row-key="key"
            hide-pagination
            :rows-per-page-options="[0]"
          >
            <template #body-cell-desde="cellProps">
              <q-td :props="cellProps">
                <q-input
                  :model-value="desdeAt(cellProps.rowIndex)"
                  outlined
                  dense
                  readonly
                  class="elegant-input"
                />
              </q-td>
            </template>
            <template #body-cell-hasta="cellProps">
              <q-td :props="cellProps">
                <q-input
                  v-model="cellProps.row.hasta"
                  outlined
                  dense
                  type="number"
                  class="elegant-input"
                  :placeholder="
                    isLastTramo(cellProps.rowIndex) ? t('admin.itvPlanForm.enAdelante') : ''
                  "
                  :disable="readonly"
                  :rules="hastaRules(cellProps.rowIndex)"
                  lazy-rules
                />
              </q-td>
            </template>
            <template #body-cell-frecuencia="cellProps">
              <q-td :props="cellProps">
                <q-input
                  v-model="cellProps.row.frecuencia"
                  outlined
                  dense
                  type="number"
                  class="elegant-input"
                  :disable="readonly"
                  :rules="frecuenciaRules"
                  lazy-rules
                />
              </q-td>
            </template>
            <template #body-cell-actions="cellProps">
              <q-td :props="cellProps" class="text-center">
                <q-btn
                  v-if="!readonly"
                  flat
                  round
                  dense
                  size="sm"
                  color="negative"
                  icon="delete"
                  :disable="tramos.length <= 1"
                  @click="removeTramo(cellProps.rowIndex)"
                >
                  <q-tooltip>{{ t('admin.itvPlanForm.removeTramoTooltip') }}</q-tooltip>
                </q-btn>
              </q-td>
            </template>
          </q-table>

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
import { useItvPlanesStore, type ItvPlan, type ItvPlanPayload } from '@/stores/itvPlanes';
import { getApiErrorMessage } from '@/utils/api-error';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';

const LIST_PATH = '/admin/planes-itv';
const DEFAULT_AVISO_DIAS = 30;

const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const store = useItvPlanesStore();

// Modo deducido de la ruta: sin parámetro `id` → alta; con `id` → edición.
const planId = computed(() => {
  const raw = route.params.id;
  return typeof raw === 'string' ? Number(raw) : null;
});
const isEditMode = computed(() => planId.value !== null);
const readonly = computed(() => isEditMode.value && !auth.hasPermission('catalogos.editar'));

const formRef = ref<QForm | null>(null);
const loading = ref(false);
const loadError = ref<string | null>(null);
const saving = ref(false);

const nombre = ref('');
const categoriaItv = ref<string | null>('');
const norma = ref<string | null>('');
const vigenteDesde = ref<string | null>(null);
const vigenteHasta = ref<string | null>(null);
const avisoAntelacionDias = ref<number | string | null>(DEFAULT_AVISO_DIAS);
const activo = ref(true);
const vehiculosAsignados = ref(0);

// Tramos de periodicidad. Solo se editan «hasta» y «frecuencia»; el «desde» se deriva
// (0 el primero, el «hasta» del anterior los demás), así que no hay huecos ni solapes.
interface TramoRow {
  key: number;
  hasta: number | string | null; // null/'' = «en adelante» (solo válido en el último)
  frecuencia: number | string | null;
}

let tramoKeySeq = 0;
function newTramoRow(hasta: number | null = null, frecuencia: number | null = null): TramoRow {
  return { key: ++tramoKeySeq, hasta, frecuencia };
}

// El alta nace con un tramo inicial `0 → en adelante`.
function defaultTramos(): TramoRow[] {
  return [newTramoRow()];
}
const tramos = ref<TramoRow[]>(defaultTramos());

function isBlank(value: number | string | null): boolean {
  return value === null || value === '';
}

function desdeAt(index: number): number | null {
  if (index === 0) return 0;
  const prev = tramos.value[index - 1]?.hasta ?? null;
  return isBlank(prev) ? null : Number(prev);
}

function isLastTramo(index: number): boolean {
  return index === tramos.value.length - 1;
}

const tramoColumns = computed<QTableColumn<TramoRow>[]>(() => [
  { name: 'desde', label: t('admin.itvPlanForm.columns.desde'), field: 'key', align: 'left' },
  { name: 'hasta', label: t('admin.itvPlanForm.columns.hasta'), field: 'hasta', align: 'left' },
  {
    name: 'frecuencia',
    label: t('admin.itvPlanForm.columns.frecuencia'),
    field: 'frecuencia',
    align: 'left',
  },
  { name: 'actions', label: t('admin.itvPlanForm.columns.actions'), field: 'key', align: 'center' },
]);

function hastaRules(index: number) {
  return [
    (val: number | string | null) => {
      if (isBlank(val)) {
        // Solo el último tramo puede quedar «en adelante».
        return isLastTramo(index) || t('admin.itvPlanForm.hastaRequired');
      }
      const n = Number(val);
      const desde = desdeAt(index);
      return (
        (Number.isInteger(n) && (desde === null || n > desde)) ||
        t('admin.itvPlanForm.hastaInvalid')
      );
    },
  ];
}

const frecuenciaRules = [
  (val: number | string | null) => {
    if (isBlank(val)) return t('admin.itvPlanForm.frecuenciaInvalid');
    const n = Number(val);
    return (Number.isInteger(n) && n >= 1) || t('admin.itvPlanForm.frecuenciaInvalid');
  },
];

function addTramo() {
  const last = tramos.value[tramos.value.length - 1];
  const index = tramos.value.length - 1;
  // Tras un tramo abierto («en adelante») hay que rellenar antes su «hasta».
  const lastHasta = last?.hasta ?? null;
  const desde = desdeAt(index);
  const lastHastaOk =
    !isBlank(lastHasta) &&
    Number.isInteger(Number(lastHasta)) &&
    (desde === null || Number(lastHasta) > desde);
  if (!lastHastaOk) {
    $q.notify({
      type: 'warning',
      color: 'orange-9',
      message: t('admin.itvPlanForm.addTramoBlocked'),
    });
    return;
  }
  tramos.value.push(newTramoRow());
}

function removeTramo(index: number) {
  if (tramos.value.length <= 1) return;
  tramos.value.splice(index, 1);
}

const nombreRules = [
  (val: string) => !!val?.trim() || t('admin.itvPlanForm.nombreRequired'),
  (val: string) => val.trim().length <= 150 || t('admin.itvPlanForm.nombreTooLong'),
];

const categoriaItvRules = [
  (val: string | null) =>
    (val ?? '').trim().length <= 50 || t('admin.itvPlanForm.categoriaItvTooLong'),
];

const vigenteHastaRules = [
  (val: string | null) =>
    !val ||
    !vigenteDesde.value ||
    val >= vigenteDesde.value ||
    t('admin.itvPlanForm.vigenteHastaInvalid'),
];

const avisoRules = [
  (val: number | string | null) => {
    if (val === null || val === '') return true;
    const n = Number(val);
    return (Number.isInteger(n) && n >= 0 && n <= 365) || t('admin.itvPlanForm.avisoInvalid');
  },
];

function goToList() {
  void router.push(LIST_PATH);
}

function fillForm(source: ItvPlan | null) {
  nombre.value = source?.nombre ?? '';
  categoriaItv.value = source?.categoriaItv ?? '';
  norma.value = source?.norma ?? '';
  vigenteDesde.value = source?.vigenteDesde ?? null;
  vigenteHasta.value = source?.vigenteHasta ?? null;
  avisoAntelacionDias.value = source ? source.avisoAntelacionDias : DEFAULT_AVISO_DIAS;
  activo.value = source?.activo ?? true;
  vehiculosAsignados.value = source?.elemsInventarioCount ?? 0;
  tramos.value =
    source && source.periodicidades.length > 0
      ? source.periodicidades.map((p) => newTramoRow(p.antiguedadHastaMeses, p.frecuenciaMeses))
      : defaultTramos();
  formRef.value?.resetValidation();
}

// Contador de petición: ignora respuestas tardías de otro plan.
let loadRequest = 0;

async function loadPlan() {
  const id = planId.value;
  const request = ++loadRequest;
  loadError.value = null;

  if (id === null) {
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
    fillForm(loaded);
  } catch (error) {
    if (request !== loadRequest) return;
    loadError.value = getApiErrorMessage(error, t('admin.itvPlanForm.loadError'));
  } finally {
    if (request === loadRequest) loading.value = false;
  }
}

watch(planId, () => {
  void loadPlan();
});

onMounted(() => {
  void loadPlan();
});

// Los opcionales vacíos se envían como null; los numéricos, como número.
function emptyToNull(value: string | null): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}

function buildPayload(): ItvPlanPayload {
  const aviso = avisoAntelacionDias.value;
  return {
    nombre: nombre.value.trim(),
    categoria_itv: emptyToNull(categoriaItv.value),
    norma: emptyToNull(norma.value),
    vigente_desde: vigenteDesde.value || null,
    vigente_hasta: vigenteHasta.value || null,
    aviso_antelacion_dias: aviso === null || aviso === '' ? null : Number(aviso),
    activo: activo.value,
    // Sin `id`: la API reemplaza todos los tramos.
    periodicidades: tramos.value.map((tramo, index) => ({
      antiguedad_desde_meses: desdeAt(index) ?? 0,
      antiguedad_hasta_meses: isBlank(tramo.hasta) ? null : Number(tramo.hasta),
      frecuencia_meses: Number(tramo.frecuencia),
    })),
  };
}

async function onSubmit() {
  if (readonly.value || saving.value) return;
  const valid = await formRef.value?.validate();
  if (!valid) return;

  saving.value = true;
  try {
    const payload = buildPayload();
    if (planId.value === null) {
      await store.createPlan(payload);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('admin.itvPlanForm.created') });
    } else {
      await store.updatePlan(planId.value, payload);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('admin.itvPlanForm.updated') });
    }
    goToList();
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.itvPlanForm.saveError')),
    });
  } finally {
    saving.value = false;
  }
}
</script>
