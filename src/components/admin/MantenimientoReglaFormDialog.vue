<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 600px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{
            isEditMode
              ? t('admin.mantenimientoReglaForm.editTitle')
              : t('admin.mantenimientoReglaForm.createTitle')
          }}
        </div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section>
        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <q-select
            v-model="tipoTareaId"
            outlined
            dense
            use-input
            emit-value
            map-options
            input-debounce="300"
            class="elegant-input"
            :label="t('admin.mantenimientoReglaForm.tipoTareaLabel')"
            :options="tipoTareaOptions"
            :loading="tiposLoading"
            :rules="tipoTareaRules"
            lazy-rules
            @filter="onFilterTipos"
          >
            <template #no-option>
              <q-item>
                <q-item-section class="text-grey">
                  {{ t('admin.mantenimientoReglaForm.tipoTareaNoResults') }}
                </q-item-section>
              </q-item>
            </template>
          </q-select>

          <q-select
            v-model="tipoPeriodicidadId"
            outlined
            dense
            emit-value
            map-options
            class="elegant-input"
            :label="t('admin.mantenimientoReglaForm.tipoPeriodicidadLabel')"
            :options="periodicidadOptions"
            :rules="tipoPeriodicidadRules"
            lazy-rules
            @update:model-value="onTipoPeriodicidadChange"
          />

          <div v-if="showDias" class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="intervaloDias"
                type="number"
                min="1"
                step="1"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoReglaForm.intervaloDiasLabel')"
                :rules="intervaloDiasRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="avisoDias"
                type="number"
                min="0"
                step="1"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoReglaForm.avisoDiasLabel')"
                :rules="avisoDiasRules"
                lazy-rules
              />
            </div>
          </div>

          <div v-if="showKm" class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="intervaloKm"
                type="number"
                min="1"
                step="1"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoReglaForm.intervaloKmLabel')"
                :rules="intervaloKmRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="avisoKm"
                type="number"
                min="0"
                step="1"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoReglaForm.avisoKmLabel')"
                :rules="avisoKmRules"
                lazy-rules
              />
            </div>
          </div>

          <div v-if="showHoras" class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="intervaloHoras"
                type="number"
                min="0.01"
                step="any"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoReglaForm.intervaloHorasLabel')"
                :rules="intervaloHorasRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="avisoHoras"
                type="number"
                min="0"
                step="any"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoReglaForm.avisoHorasLabel')"
                :rules="avisoHorasRules"
                lazy-rules
              />
            </div>
          </div>

          <div v-if="minIntervalosError" class="text-negative text-caption">
            {{ t('admin.mantenimientoReglaForm.minDosIntervalos') }}
          </div>

          <q-toggle
            v-model="activa"
            color="teal-9"
            :label="t('admin.mantenimientoReglaForm.activaLabel')"
          />
        </q-form>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat no-caps color="grey-7" :label="t('common.cancel')" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          class="elegant-btn px-lg"
          :label="t('common.save')"
          :loading="saving"
          @click="onSubmit"
        />
      </q-card-actions>
    </GlassCard>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar, type QForm } from 'quasar';
import { useI18n } from 'vue-i18n';
import {
  useMantenimientoPlanesStore,
  type MantenimientoRegla,
  type MantenimientoReglaPayload,
  type TipoPeriodicidadRegla,
} from '@/stores/mantenimientoPlanes';
import { useMantenimientoTiposTareaStore } from '@/stores/mantenimientoTiposTarea';
import { getApiErrorMessage } from '@/utils/api-error';
import GlassCard from '@/components/common/GlassCard.vue';

const props = defineProps<{
  planId: number;
  regla: MantenimientoRegla | null;
  /** Tipos de tarea ya usados en otras reglas del plan (se excluyen de las opciones). */
  usedTipoTareaIds: number[];
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

type NumField = string | number | null;
interface TipoOption {
  label: string;
  value: number;
}

const $q = useQuasar();
const { t } = useI18n();
const planesStore = useMantenimientoPlanesStore();
const tiposStore = useMantenimientoTiposTareaStore();

const isEditMode = computed(() => props.regla !== null);

const formRef = ref<QForm | null>(null);
const saving = ref(false);

const tipoTareaId = ref<number | null>(null);
const tipoPeriodicidadId = ref<TipoPeriodicidadRegla | null>(null);
const intervaloDias = ref<NumField>(null);
const intervaloKm = ref<NumField>(null);
const intervaloHoras = ref<NumField>(null);
const avisoDias = ref<NumField>(null);
const avisoKm = ref<NumField>(null);
const avisoHoras = ref<NumField>(null);
const activa = ref(true);
const minIntervalosError = ref(false);

// ------------------------------------------------------------------
// Tipo de tarea: búsqueda remota sobre tipos activos
// ------------------------------------------------------------------

const tipoTareaOptions = ref<TipoOption[]>([]);
const tiposLoading = ref(false);
let tiposRequest = 0;

function optionLabel(codigo: string, nombre: string) {
  return `${codigo} — ${nombre}`;
}

// En edición se conserva siempre el tipo actual, aunque esté inactivo.
function currentOption(): TipoOption | null {
  const tipo = props.regla?.tipoTarea;
  return tipo ? { value: tipo.id, label: optionLabel(tipo.codigo, tipo.nombre) } : null;
}

async function loadTipos(buscar: string) {
  const request = ++tiposRequest;
  tiposLoading.value = true;
  try {
    const found = await tiposStore.searchTiposTareaActivos(buscar);
    if (request !== tiposRequest) return;
    const ownId = props.regla?.tipoTareaId;
    const options = found
      .filter((tipo) => !props.usedTipoTareaIds.includes(tipo.id) || tipo.id === ownId)
      .map((tipo) => ({ value: tipo.id, label: optionLabel(tipo.codigo, tipo.nombre) }));
    const current = currentOption();
    if (current && !options.some((o) => o.value === current.value)) {
      options.unshift(current);
    }
    tipoTareaOptions.value = options;
  } catch (error) {
    if (request !== tiposRequest) return;
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.mantenimientoReglaForm.saveError')),
    });
  } finally {
    if (request === tiposRequest) tiposLoading.value = false;
  }
}

function onFilterTipos(val: string, update: (fn: () => void) => void) {
  update(() => {
    void loadTipos(val);
  });
}

// ------------------------------------------------------------------
// Tipo de periodicidad (lista fija) y campos dinámicos
// ------------------------------------------------------------------

const periodicidadOptions = computed(() =>
  ([1, 2, 3, 4] as const).map((id) => ({
    value: id,
    label: t(`admin.mantenimientoReglaForm.periodicidad.${id}`),
  })),
);

const showDias = computed(() => tipoPeriodicidadId.value === 1 || tipoPeriodicidadId.value === 4);
const showKm = computed(() => tipoPeriodicidadId.value === 2 || tipoPeriodicidadId.value === 4);
const showHoras = computed(() => tipoPeriodicidadId.value === 3 || tipoPeriodicidadId.value === 4);

// Al cambiar el tipo se vacían los campos que dejan de aplicar.
function onTipoPeriodicidadChange() {
  if (!showDias.value) {
    intervaloDias.value = null;
    avisoDias.value = null;
  }
  if (!showKm.value) {
    intervaloKm.value = null;
    avisoKm.value = null;
  }
  if (!showHoras.value) {
    intervaloHoras.value = null;
    avisoHoras.value = null;
  }
  minIntervalosError.value = false;
}

// ------------------------------------------------------------------
// Validaciones
// ------------------------------------------------------------------

function isEmpty(val: NumField | undefined) {
  return val === null || val === undefined || String(val).trim() === '';
}

// En los tipos 1–3 el único intervalo mostrado es obligatorio; en el 4 basta con dos de tres.
const intervaloObligatorio = computed(() => tipoPeriodicidadId.value !== 4);

function intervaloEnteroRules(msgInvalid: string) {
  return [
    (val: NumField) =>
      !intervaloObligatorio.value ||
      !isEmpty(val) ||
      t('admin.mantenimientoReglaForm.intervaloRequired'),
    (val: NumField) =>
      isEmpty(val) || (/^\d+$/.test(String(val).trim()) && Number(val) >= 1) || msgInvalid,
  ];
}

const intervaloDiasRules = intervaloEnteroRules(
  t('admin.mantenimientoReglaForm.intervaloEnteroInvalid'),
);
const intervaloKmRules = intervaloEnteroRules(
  t('admin.mantenimientoReglaForm.intervaloEnteroInvalid'),
);
const intervaloHorasRules = [
  (val: NumField) =>
    !intervaloObligatorio.value ||
    !isEmpty(val) ||
    t('admin.mantenimientoReglaForm.intervaloRequired'),
  (val: NumField) =>
    isEmpty(val) ||
    (!Number.isNaN(Number(val)) && Number(val) >= 0.01) ||
    t('admin.mantenimientoReglaForm.intervaloHorasInvalid'),
];

function avisoRules(interval: () => NumField) {
  return [
    (val: NumField) =>
      isEmpty(val) ||
      (!Number.isNaN(Number(val)) && Number(val) >= 0) ||
      t('admin.mantenimientoReglaForm.avisoInvalid'),
    (val: NumField) =>
      isEmpty(val) ||
      isEmpty(interval()) ||
      Number(val) <= Number(interval()) ||
      t('admin.mantenimientoReglaForm.avisoTooHigh'),
  ];
}

const avisoDiasRules = avisoRules(() => intervaloDias.value);
const avisoKmRules = avisoRules(() => intervaloKm.value);
const avisoHorasRules = avisoRules(() => intervaloHoras.value);

const tipoTareaRules = [
  (val: number | null) => val !== null || t('admin.mantenimientoReglaForm.tipoTareaRequired'),
];
const tipoPeriodicidadRules = [
  (val: number | null) =>
    val !== null || t('admin.mantenimientoReglaForm.tipoPeriodicidadRequired'),
];

// ------------------------------------------------------------------
// Formulario
// ------------------------------------------------------------------

function toField(val: number | null | undefined): NumField {
  return val ?? null;
}

function resetForm() {
  const r = props.regla;
  tipoTareaId.value = r?.tipoTareaId ?? null;
  tipoPeriodicidadId.value = r?.tipoPeriodicidadId ?? null;
  intervaloDias.value = toField(r?.intervaloDias);
  intervaloKm.value = toField(r?.intervaloKm);
  intervaloHoras.value = toField(r?.intervaloHoras);
  avisoDias.value = toField(r?.avisoAntelacionDias);
  avisoKm.value = toField(r?.avisoAntelacionKm);
  avisoHoras.value = toField(r?.avisoAntelacionHoras);
  activa.value = r?.activa ?? true;
  minIntervalosError.value = false;
  const current = currentOption();
  tipoTareaOptions.value = current ? [current] : [];
  formRef.value?.resetValidation();
  void loadTipos('');
}

watch(visible, (isVisible) => {
  if (isVisible) {
    resetForm();
  }
});

function onHide() {
  saving.value = false;
}

function num(val: NumField, applies: boolean): number | null {
  return applies && !isEmpty(val) ? Number(val) : null;
}

// Los campos no aplicables (y los avisos sin su intervalo) se envían como null.
function buildPayload(): MantenimientoReglaPayload {
  const dias = num(intervaloDias.value, showDias.value);
  const km = num(intervaloKm.value, showKm.value);
  const horas = num(intervaloHoras.value, showHoras.value);
  return {
    ...(isEditMode.value ? {} : { plan_id: props.planId }),
    tipo_tarea_id: tipoTareaId.value as number,
    tipo_periodicidad_id: tipoPeriodicidadId.value as TipoPeriodicidadRegla,
    intervalo_dias: dias,
    intervalo_km: km,
    intervalo_horas: horas,
    aviso_antelacion_dias: dias === null ? null : num(avisoDias.value, true),
    aviso_antelacion_km: km === null ? null : num(avisoKm.value, true),
    aviso_antelacion_horas: horas === null ? null : num(avisoHoras.value, true),
    activa: activa.value,
  };
}

async function onSubmit() {
  const isValid = await formRef.value?.validate();
  if (!isValid) {
    return;
  }

  const payload = buildPayload();
  if (tipoPeriodicidadId.value === 4) {
    const filled = [payload.intervalo_dias, payload.intervalo_km, payload.intervalo_horas].filter(
      (v) => v !== null,
    ).length;
    minIntervalosError.value = filled < 2;
    if (filled < 2) {
      return;
    }
  }

  saving.value = true;
  try {
    if (isEditMode.value && props.regla) {
      await planesStore.updateRegla(props.regla.id, payload);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('admin.mantenimientoReglaForm.updated'),
      });
    } else {
      await planesStore.createRegla(payload);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('admin.mantenimientoReglaForm.created'),
      });
    }
    emit('saved');
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.mantenimientoReglaForm.saveError')),
    });
  } finally {
    saving.value = false;
  }
}
</script>
