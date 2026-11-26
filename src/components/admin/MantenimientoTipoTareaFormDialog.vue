<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 560px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{
            isEditMode
              ? t('admin.mantenimientoTipoTareaForm.editTitle')
              : t('admin.mantenimientoTipoTareaForm.createTitle')
          }}
        </div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section>
        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-4">
              <q-input
                v-model="codigo"
                outlined
                dense
                class="elegant-input"
                input-class="text-uppercase"
                :label="t('admin.mantenimientoTipoTareaForm.codigoLabel')"
                :rules="codigoRules"
                lazy-rules
                @update:model-value="onCodigoUpdate"
              />
            </div>
            <div class="col-12 col-sm-8">
              <q-input
                v-model="nombre"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoTipoTareaForm.nombreLabel')"
                :rules="nombreRules"
                lazy-rules
              />
            </div>
          </div>
          <q-input
            v-model="categoria"
            outlined
            dense
            class="elegant-input"
            :label="t('admin.mantenimientoTipoTareaForm.categoriaLabel')"
            :rules="categoriaRules"
            lazy-rules
          />
          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="duracion"
                type="number"
                min="0"
                step="1"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoTipoTareaForm.duracionLabel')"
                :rules="duracionRules"
                lazy-rules
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="coste"
                type="number"
                min="0"
                step="0.01"
                outlined
                dense
                class="elegant-input"
                :label="t('admin.mantenimientoTipoTareaForm.costeLabel')"
                :rules="costeRules"
                lazy-rules
              />
            </div>
          </div>
          <div class="row q-gutter-x-lg">
            <q-toggle
              v-model="esLegal"
              color="teal-9"
              :label="t('admin.mantenimientoTipoTareaForm.esLegalLabel')"
            />
            <q-toggle
              v-model="activo"
              color="teal-9"
              :label="t('admin.mantenimientoTipoTareaForm.activoLabel')"
            />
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
import { useQuasar, type QForm } from 'quasar';
import { useI18n } from 'vue-i18n';
import {
  useMantenimientoTiposTareaStore,
  type MantenimientoTipoTarea,
  type MantenimientoTipoTareaPayload,
} from '@/stores/mantenimientoTiposTarea';
import { getApiErrorMessage } from '@/utils/api-error';
import GlassCard from '@/components/common/GlassCard.vue';

const props = defineProps<{
  tipoTarea: MantenimientoTipoTarea | null;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t } = useI18n();
const store = useMantenimientoTiposTareaStore();

const isEditMode = computed(() => props.tipoTarea !== null);

const formRef = ref<QForm | null>(null);
const codigo = ref('');
const nombre = ref('');
const categoria = ref('');
// q-input type="number" puede devolver string o null al vaciarse.
const duracion = ref<string | number | null>(null);
const coste = ref<string | number | null>(null);
const esLegal = ref(false);
const activo = ref(true);
const saving = ref(false);

function isEmpty(val: string | number | null | undefined) {
  return val === null || val === undefined || String(val).trim() === '';
}

const codigoRules = [
  (val: string) => !!val?.trim() || t('admin.mantenimientoTipoTareaForm.codigoRequired'),
  (val: string) => val.trim().length <= 30 || t('admin.mantenimientoTipoTareaForm.codigoTooLong'),
];
const nombreRules = [
  (val: string) => !!val?.trim() || t('admin.mantenimientoTipoTareaForm.nombreRequired'),
  (val: string) => val.trim().length <= 150 || t('admin.mantenimientoTipoTareaForm.nombreTooLong'),
];
const categoriaRules = [
  (val: string) =>
    (val ?? '').trim().length <= 100 || t('admin.mantenimientoTipoTareaForm.categoriaTooLong'),
];
const duracionRules = [
  (val: string | number | null) =>
    isEmpty(val) ||
    /^\d+$/.test(String(val).trim()) ||
    t('admin.mantenimientoTipoTareaForm.duracionInvalid'),
];
const costeRules = [
  (val: string | number | null) =>
    isEmpty(val) ||
    (!Number.isNaN(Number(val)) && Number(val) >= 0) ||
    t('admin.mantenimientoTipoTareaForm.costeInvalid'),
];

// El código se muestra y envía en mayúsculas.
function onCodigoUpdate(val: string | number | null) {
  codigo.value = String(val ?? '').toUpperCase();
}

function resetForm() {
  codigo.value = props.tipoTarea?.codigo ?? '';
  nombre.value = props.tipoTarea?.nombre ?? '';
  categoria.value = props.tipoTarea?.categoria ?? '';
  duracion.value = props.tipoTarea?.duracionEstimadaMin ?? null;
  coste.value = props.tipoTarea?.costeEstimado ?? null;
  esLegal.value = props.tipoTarea?.esLegal ?? false;
  activo.value = props.tipoTarea?.activo ?? true;
  formRef.value?.resetValidation();
}

watch(visible, (isVisible) => {
  if (isVisible) {
    resetForm();
  }
});

function onHide() {
  saving.value = false;
}

function buildPayload(): MantenimientoTipoTareaPayload {
  return {
    codigo: codigo.value.trim().toUpperCase(),
    nombre: nombre.value.trim(),
    categoria: categoria.value.trim() === '' ? null : categoria.value.trim(),
    es_legal: esLegal.value,
    duracion_estimada_min: isEmpty(duracion.value) ? null : parseInt(String(duracion.value), 10),
    coste_estimado: isEmpty(coste.value) ? null : Number(coste.value),
    activo: activo.value,
  };
}

async function onSubmit() {
  const isValid = await formRef.value?.validate();
  if (!isValid) {
    return;
  }

  saving.value = true;
  try {
    const payload = buildPayload();
    if (isEditMode.value && props.tipoTarea) {
      await store.updateTipoTarea(props.tipoTarea.id, payload);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('admin.mantenimientoTipoTareaForm.updated'),
      });
    } else {
      await store.createTipoTarea(payload);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('admin.mantenimientoTipoTareaForm.created'),
      });
    }
    emit('saved');
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('admin.mantenimientoTipoTareaForm.saveError')),
    });
  } finally {
    saving.value = false;
  }
}
</script>
