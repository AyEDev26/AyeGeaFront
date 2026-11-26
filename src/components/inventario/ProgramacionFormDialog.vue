<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 640px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{
            isEditMode
              ? t('inventarioProgramaciones.form.editTitle')
              : t('inventarioProgramaciones.form.createTitle')
          }}
        </div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section>
        <q-banner v-if="bannerMessage" dense rounded class="bg-red-1 text-red-9 q-mb-md">
          {{ bannerMessage }}
        </q-banner>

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
            :label="t('inventarioProgramaciones.form.tipoTareaLabel')"
            :options="tipoOptions"
            :loading="searchingTipos"
            :error="!!serverErrors.tipoTareaId"
            :error-message="serverErrors.tipoTareaId"
            @filter="onFilterTipos"
            @update:model-value="onTipoChange"
          />

          <q-input
            v-model="descripcion"
            outlined
            dense
            autogrow
            class="elegant-input"
            :label="t('inventarioProgramaciones.form.descripcionLabel')"
            :error="!!serverErrors.descripcion"
            :error-message="serverErrors.descripcion"
            @update:model-value="clearServerError('descripcion')"
          />

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-4">
              <q-input
                v-model="proximaFecha"
                outlined
                dense
                clearable
                type="date"
                stack-label
                class="elegant-input"
                :label="t('inventarioProgramaciones.form.proximaFechaLabel')"
                :error="!!serverErrors.proximaFecha"
                :error-message="serverErrors.proximaFecha"
                @update:model-value="clearServerError('proximaFecha')"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="proximoKm"
                outlined
                dense
                clearable
                type="number"
                min="0"
                class="elegant-input"
                :label="t('inventarioProgramaciones.form.proximoKmLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.proximoKm"
                :error-message="serverErrors.proximoKm"
                lazy-rules
                @update:model-value="clearServerError('proximoKm')"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="proximasHoras"
                outlined
                dense
                clearable
                type="number"
                min="0"
                step="any"
                class="elegant-input"
                :label="t('inventarioProgramaciones.form.proximasHorasLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.proximasHoras"
                :error-message="serverErrors.proximasHoras"
                lazy-rules
                @update:model-value="clearServerError('proximasHoras')"
              />
            </div>
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="avisoDias"
                outlined
                dense
                clearable
                type="number"
                min="0"
                class="elegant-input"
                :label="t('inventarioProgramaciones.form.avisoDiasLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.avisoDias"
                :error-message="serverErrors.avisoDias"
                lazy-rules
                @update:model-value="clearServerError('avisoDias')"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="avisoKm"
                outlined
                dense
                clearable
                type="number"
                min="0"
                class="elegant-input"
                :label="t('inventarioProgramaciones.form.avisoKmLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.avisoKm"
                :error-message="serverErrors.avisoKm"
                lazy-rules
                @update:model-value="clearServerError('avisoKm')"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="avisoHoras"
                outlined
                dense
                clearable
                type="number"
                min="0"
                step="any"
                class="elegant-input"
                :label="t('inventarioProgramaciones.form.avisoHorasLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.avisoHoras"
                :error-message="serverErrors.avisoHoras"
                lazy-rules
                @update:model-value="clearServerError('avisoHoras')"
              />
            </div>
          </div>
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
import { AxiosError } from 'axios';
import { useQuasar, type QForm } from 'quasar';
import { useI18n } from 'vue-i18n';
import {
  TIPO_TAREA_ITV_CODIGO,
  useMantenimientoProgramacionesStore,
  type Programacion,
  type ProgramacionForm,
} from '@/stores/mantenimientoProgramaciones';
import { useMantenimientoTiposTareaStore } from '@/stores/mantenimientoTiposTarea';
import { getApiErrorMessage } from '@/utils/api-error';
import GlassCard from '@/components/common/GlassCard.vue';

interface TipoOption {
  label: string;
  value: number;
}

const props = defineProps<{
  elemInventarioId: number;
  programacion: Programacion | null;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t } = useI18n();
const programacionesStore = useMantenimientoProgramacionesStore();
const tiposStore = useMantenimientoTiposTareaStore();

const isEditMode = computed(() => props.programacion !== null);

const FIELD_KEYS = new Set([
  'tipoTareaId',
  'descripcion',
  'proximaFecha',
  'proximoKm',
  'proximasHoras',
  'avisoDias',
  'avisoKm',
  'avisoHoras',
]);

const formRef = ref<QForm | null>(null);
const tipoTareaId = ref<number | null>(null);
const descripcion = ref('');
const proximaFecha = ref<string | null>(null);
const proximoKm = ref<number | string | null>(null);
const proximasHoras = ref<number | string | null>(null);
const avisoDias = ref<number | string | null>(null);
const avisoKm = ref<number | string | null>(null);
const avisoHoras = ref<number | string | null>(null);
const saving = ref(false);
const serverErrors = ref<Record<string, string>>({});
const bannerMessage = ref<string | null>(null);

// Selector remoto de tipo de tarea (sin el tipo ITV).
const tipoOptions = ref<TipoOption[]>([]);
const selectedTipo = ref<TipoOption | null>(null);
const searchingTipos = ref(false);

const nonNegativeRules = [
  (val: number | string | null) =>
    val === null ||
    val === '' ||
    Number(val) >= 0 ||
    t('inventarioProgramaciones.form.nonNegative'),
];

// `clearable` deja el campo en null o en '' según el navegador.
function toNumberOrNull(value: number | string | null): number | null {
  return value === null || value === '' ? null : Number(value);
}

function resetForm() {
  const p = props.programacion;
  tipoTareaId.value = p?.tipoTareaId ?? null;
  descripcion.value = p?.descripcion ?? '';
  proximaFecha.value = p?.proximaFecha ?? null;
  proximoKm.value = p?.proximoKm ?? null;
  proximasHoras.value = p?.proximasHoras != null ? Number(p.proximasHoras) : null;
  avisoDias.value = p?.avisoDias ?? null;
  avisoKm.value = p?.avisoKm ?? null;
  avisoHoras.value = p?.avisoHoras != null ? Number(p.avisoHoras) : null;
  serverErrors.value = {};
  bannerMessage.value = null;
  selectedTipo.value = p?.tipoTarea ? { label: p.tipoTarea.nombre, value: p.tipoTarea.id } : null;
  tipoOptions.value = selectedTipo.value ? [selectedTipo.value] : [];
  formRef.value?.resetValidation();
}

watch(visible, (isVisible) => {
  if (!isVisible) return;
  resetForm();
});

function onFilterTipos(val: string, update: (fn: () => void) => void, abort: () => void) {
  searchingTipos.value = true;
  tiposStore
    .searchTiposTareaActivos(val)
    .then((results) => {
      update(() => {
        const found = results
          .filter((r) => r.codigo.toUpperCase() !== TIPO_TAREA_ITV_CODIGO)
          .map((r) => ({ label: r.nombre, value: r.id }));
        const selected = selectedTipo.value;
        tipoOptions.value =
          selected && !found.some((o) => o.value === selected.value) ? [selected, ...found] : found;
      });
    })
    .catch((error: unknown) => {
      abort();
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioProgramaciones.form.tiposError')),
      });
    })
    .finally(() => {
      searchingTipos.value = false;
    });
}

// Recuerda la opción elegida para que siga disponible tras una nueva búsqueda.
function onTipoChange(id: number | null) {
  selectedTipo.value = tipoOptions.value.find((o) => o.value === id) ?? null;
  clearServerError('tipoTareaId');
}

function clearServerError(field: string) {
  if (serverErrors.value[field]) {
    const rest = { ...serverErrors.value };
    delete rest[field];
    serverErrors.value = rest;
  }
}

function snakeToCamel(text: string) {
  return text.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
}

// Un 422 se muestra bajo el campo reconocido o, si no, en el banner del diálogo.
// Devuelve true si se gestionó como 422.
function applyServerErrors(error: unknown): boolean {
  if (!(error instanceof AxiosError) || error.response?.status !== 422) return false;
  const data = error.response.data as
    { message?: string; errors?: Record<string, string[]> | null } | undefined;
  const mapped: Record<string, string> = {};
  const unmapped: string[] = [];
  for (const [key, messages] of Object.entries(data?.errors ?? {})) {
    const message = messages?.[0];
    if (!message) continue;
    const field = snakeToCamel(key);
    if (FIELD_KEYS.has(field)) mapped[field] = message;
    else unmapped.push(message);
  }
  serverErrors.value = mapped;
  if (unmapped.length > 0) bannerMessage.value = unmapped.join(' ');
  else if (Object.keys(mapped).length === 0) {
    bannerMessage.value = data?.message || t('inventarioProgramaciones.form.saveError');
  }
  return true;
}

function onHide() {
  saving.value = false;
}

async function onSubmit() {
  bannerMessage.value = null;
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  const form: ProgramacionForm = {
    tipoTareaId: tipoTareaId.value,
    descripcion: descripcion.value,
    proximaFecha: proximaFecha.value || null,
    proximoKm: toNumberOrNull(proximoKm.value),
    proximasHoras: toNumberOrNull(proximasHoras.value),
    avisoDias: toNumberOrNull(avisoDias.value),
    avisoKm: toNumberOrNull(avisoKm.value),
    avisoHoras: toNumberOrNull(avisoHoras.value),
  };

  saving.value = true;
  serverErrors.value = {};
  try {
    if (props.programacion) {
      await programacionesStore.updateProgramacion(props.programacion.id, form);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('inventarioProgramaciones.form.updated'),
      });
    } else {
      await programacionesStore.createProgramacion(props.elemInventarioId, form);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('inventarioProgramaciones.form.created'),
      });
    }
    visible.value = false;
    emit('saved');
  } catch (error) {
    // Un 422 deja el diálogo abierto y conserva lo escrito.
    if (!applyServerErrors(error)) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioProgramaciones.form.saveError')),
      });
    }
  } finally {
    saving.value = false;
  }
}
</script>
