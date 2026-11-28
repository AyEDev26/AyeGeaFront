<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 480px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{ t('inventarioRutas.consumo.title') }}
        </div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section>
        <q-banner v-if="bannerMessage" dense rounded class="bg-red-1 text-red-9 q-mb-md">
          {{ bannerMessage }}
        </q-banner>

        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <q-input
            v-model="fecha"
            outlined
            dense
            type="datetime-local"
            stack-label
            class="elegant-input"
            :label="t('inventarioRutas.consumo.fechaLabel')"
            :rules="fechaRules"
            :error="!!serverErrors.fecha"
            :error-message="serverErrors.fecha"
            lazy-rules
            @update:model-value="clearServerError('fecha')"
          />

          <q-input
            v-model.number="kms"
            outlined
            dense
            type="number"
            min="0"
            step="1"
            class="elegant-input"
            :label="
              t(
                esHoras
                  ? 'inventarioRutas.consumo.lecturaHorasLabel'
                  : 'inventarioRutas.consumo.lecturaKmsLabel',
              )
            "
            :suffix="unidad"
            :rules="kmsRules"
            :error="!!serverErrors.kms"
            :error-message="serverErrors.kms"
            lazy-rules
            @update:model-value="clearServerError('kms')"
          />

          <q-input
            v-model.number="litros"
            outlined
            dense
            type="number"
            min="0"
            step="any"
            suffix="L"
            class="elegant-input"
            :label="t('inventarioRutas.consumo.litrosLabel')"
            :rules="litrosRules"
            :error="!!serverErrors.litros"
            :error-message="serverErrors.litros"
            lazy-rules
            @update:model-value="clearServerError('litros')"
          />
        </q-form>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          color="grey-7"
          :label="t('inventarioRutas.consumo.closeButton')"
          v-close-popup
        />
        <q-btn
          unelevated
          no-caps
          color="primary"
          class="elegant-btn px-lg"
          :label="t('inventarioRutas.consumo.saveButton')"
          :loading="saving"
          @click="onSubmit"
        />
      </q-card-actions>
    </GlassCard>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { AxiosError } from 'axios';
import { useQuasar, type QForm } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useUnidadRuta } from '@/composables/useUnidadRuta';
import { consumoToForm, useRutasStore, type RutaConsumo } from '@/stores/rutas';
import { getApiErrorMessage } from '@/utils/api-error';
import { fromDateTimeInput, toDateTimeInput } from '@/utils/date';
import GlassCard from '@/components/common/GlassCard.vue';

const props = defineProps<{
  /** Repostaje a editar (de `RutaResource.consumos`). */
  consumo: RutaConsumo | null;
  /** Tipo de funcionamiento del vehículo (1 km, 2 horas); null o ausente → km. */
  tipoFuncionamientoId?: number | null | undefined;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t } = useI18n();
const rutasStore = useRutasStore();
const { esHoras, unidad } = useUnidadRuta(() => props.tipoFuncionamientoId);

const FIELD_KEYS = new Set(['fecha', 'kms', 'litros']);

const formRef = ref<QForm | null>(null);
const fecha = ref<string | null>(null);
const kms = ref<number | string | null>(null);
const litros = ref<number | string | null>(null);
const saving = ref(false);
const serverErrors = ref<Record<string, string>>({});
const bannerMessage = ref<string | null>(null);

const isEmpty = (val: number | string | null) => val === null || val === '';

const fechaRules = [(val: string | null) => !!val || t('inventarioRutas.consumo.fechaRequired')];
const kmsRules = [
  (val: number | string | null) =>
    !isEmpty(val) ||
    t(
      esHoras.value
        ? 'inventarioRutas.consumo.lecturaHorasRequired'
        : 'inventarioRutas.consumo.lecturaKmsRequired',
    ),
  (val: number | string | null) =>
    isEmpty(val) || Number(val) >= 0 || t('inventarioRutas.consumo.lecturaNegative'),
];
const litrosRules = [
  (val: number | string | null) => !isEmpty(val) || t('inventarioRutas.consumo.litrosRequired'),
  (val: number | string | null) =>
    isEmpty(val) || Number(val) > 0 || t('inventarioRutas.consumo.litrosPositive'),
];

// Precarga el repostaje cada vez que se abre el diálogo.
watch(visible, (isVisible) => {
  if (!isVisible) return;
  const form = props.consumo ? consumoToForm(props.consumo) : null;
  fecha.value = toDateTimeInput(form?.fecha);
  kms.value = form?.kms ?? null;
  litros.value = form?.litros ?? null;
  serverErrors.value = {};
  bannerMessage.value = null;
  formRef.value?.resetValidation();
});

function clearServerError(field: string) {
  if (serverErrors.value[field]) {
    const rest = { ...serverErrors.value };
    delete rest[field];
    serverErrors.value = rest;
  }
}

// Un 422 se muestra bajo el campo reconocido (fecha, kms, litros) o, si no, en el banner.
// Devuelve true si es un 422.
function applyServerErrors(error: unknown): boolean {
  if (!(error instanceof AxiosError) || error.response?.status !== 422) return false;
  const data = error.response.data as
    { message?: string; errors?: Record<string, string[]> | null } | undefined;
  const mapped: Record<string, string> = {};
  const unmapped: string[] = [];
  for (const [key, messages] of Object.entries(data?.errors ?? {})) {
    const message = messages?.[0];
    if (!message) continue;
    if (FIELD_KEYS.has(key)) mapped[key] = message;
    else unmapped.push(message);
  }
  serverErrors.value = mapped;
  if (unmapped.length > 0) bannerMessage.value = unmapped.join(' ');
  else if (Object.keys(mapped).length === 0) {
    bannerMessage.value = data?.message || t('inventarioRutas.consumo.saveError');
  }
  return true;
}

function onHide() {
  saving.value = false;
}

async function onSubmit() {
  if (!props.consumo) return;
  bannerMessage.value = null;
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  saving.value = true;
  serverErrors.value = {};
  try {
    await rutasStore.updateConsumo(props.consumo.id, {
      fecha: fromDateTimeInput(fecha.value ?? ''),
      kms: Number(kms.value),
      litros: Number(litros.value),
    });
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('inventarioRutas.consumo.updated'),
    });
    visible.value = false;
    emit('saved');
  } catch (error) {
    if (!applyServerErrors(error)) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioRutas.consumo.saveError')),
      });
    }
  } finally {
    saving.value = false;
  }
}
</script>
