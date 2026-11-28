<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 480px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{ t('inventarioRutas.terminar.title') }}
        </div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section v-if="ruta" class="q-pb-none">
        <q-chip dense outline color="teal-10" icon="flag" style="max-width: 100%">
          <span class="ellipsis">
            {{
              t('inventarioRutas.terminar.context', {
                fecha: formatDateTime(ruta.fechaInicio),
                kms: formatNumber(ruta.kmsHorasInicio),
                unidad,
              })
            }}
          </span>
        </q-chip>
      </q-card-section>

      <q-card-section>
        <q-banner v-if="bannerMessage" dense rounded class="bg-red-1 text-red-9 q-mb-md">
          {{ bannerMessage }}
        </q-banner>

        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <q-input
            v-model="fechaFinal"
            outlined
            dense
            type="datetime-local"
            stack-label
            class="elegant-input"
            :label="t('inventarioRutas.terminar.fechaFinalLabel')"
            :rules="fechaFinalRules"
            :error="!!serverErrors.fechaFinal"
            :error-message="serverErrors.fechaFinal"
            lazy-rules
            @update:model-value="clearServerError('fechaFinal')"
          />

          <q-input
            v-model.number="kmsHorasFinal"
            outlined
            dense
            type="number"
            min="0"
            class="elegant-input"
            :label="
              t(
                esHoras
                  ? 'inventarioRutas.terminar.horasFinalLabel'
                  : 'inventarioRutas.terminar.kmsFinalLabel',
              )
            "
            :suffix="unidad"
            :rules="kmsHorasFinalRules"
            :error="!!serverErrors.kmsHorasFinal"
            :error-message="serverErrors.kmsHorasFinal"
            lazy-rules
            @update:model-value="clearServerError('kmsHorasFinal')"
          />
        </q-form>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          color="grey-7"
          :label="t('inventarioRutas.terminar.closeButton')"
          v-close-popup
        />
        <q-btn
          unelevated
          no-caps
          color="primary"
          class="elegant-btn px-lg"
          :label="t('inventarioRutas.terminar.confirmButton')"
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
import { useRutasStore, type Ruta } from '@/stores/rutas';
import { getApiErrorMessage } from '@/utils/api-error';
import { fromDateTimeInput, nowLocalDateTime } from '@/utils/date';
import GlassCard from '@/components/common/GlassCard.vue';

const props = defineProps<{
  // Ruta en curso, recién cargada del servidor por quien abre el diálogo.
  ruta: Ruta | null;
  /** Tipo de funcionamiento del vehículo (1 km, 2 horas); null o ausente → km. */
  tipoFuncionamientoId?: number | null | undefined;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t, locale } = useI18n();
const rutasStore = useRutasStore();
const { esHoras, unidad } = useUnidadRuta(() => props.tipoFuncionamientoId);

const FIELD_KEYS = new Set(['fechaFinal', 'kmsHorasFinal']);

const formRef = ref<QForm | null>(null);
const fechaFinal = ref<string | null>(null);
const kmsHorasFinal = ref<number | string | null>(null);
const saving = ref(false);
const serverErrors = ref<Record<string, string>>({});
const bannerMessage = ref<string | null>(null);

const fechaFinalRules = [
  (val: string | null) => !!val || t('inventarioRutas.terminar.fechaFinalRequired'),
];
const kmsHorasFinalRules = [
  (val: number | string | null) =>
    (val !== null && val !== '') ||
    t(
      esHoras.value
        ? 'inventarioRutas.terminar.horasFinalRequired'
        : 'inventarioRutas.terminar.kmsFinalRequired',
    ),
  (val: number | string | null) =>
    val === null ||
    val === '' ||
    !props.ruta ||
    Number(val) >= props.ruta.kmsHorasInicio ||
    t(
      esHoras.value
        ? 'inventarioRutas.terminar.horasFinalLower'
        : 'inventarioRutas.terminar.kmsFinalLower',
      { kms: props.ruta.kmsHorasInicio },
    ),
];

function formatDateTime(value: string): string {
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'short' });
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat(locale.value).format(value);
}

watch(visible, (isVisible) => {
  if (!isVisible) return;
  fechaFinal.value = nowLocalDateTime();
  kmsHorasFinal.value = null;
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

function snakeToCamel(text: string) {
  return text.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
}

// Un 422 se muestra bajo el campo reconocido o, si no, en el banner. Devuelve true si es un 422.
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
    bannerMessage.value = data?.message || t('inventarioRutas.terminar.error');
  }
  return true;
}

function onHide() {
  saving.value = false;
}

async function onSubmit() {
  if (!props.ruta) return;
  bannerMessage.value = null;
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  saving.value = true;
  serverErrors.value = {};
  try {
    await rutasStore.terminarRuta(props.ruta, {
      fechaFinal: fromDateTimeInput(fechaFinal.value ?? ''),
      kmsHorasFinal: Number(kmsHorasFinal.value),
    });
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('inventarioRutas.terminar.success'),
    });
    visible.value = false;
    emit('saved');
  } catch (error) {
    if (!applyServerErrors(error)) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioRutas.terminar.error')),
      });
    }
  } finally {
    saving.value = false;
  }
}
</script>
