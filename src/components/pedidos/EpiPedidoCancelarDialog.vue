<template>
  <q-dialog v-model="visible" persistent @before-show="reset">
    <q-card style="width: 480px; max-width: 95vw">
      <q-card-section class="text-h6 font-outfit">
        {{ t('episPedidos.cancelar.title', { codigo: pedido?.codigo ?? '' }) }}
      </q-card-section>

      <q-card-section class="q-pt-none q-gutter-y-md">
        <q-banner rounded dense class="bg-orange-1 text-orange-10">
          <template #avatar>
            <q-icon name="warning" color="orange-9" />
          </template>
          {{ t('episPedidos.cancelar.warning') }}
        </q-banner>
        <q-banner v-if="errorMessage" rounded dense class="bg-red-1 text-red-9" role="alert">
          {{ errorMessage }}
        </q-banner>
        <q-input
          v-model="motivo"
          outlined
          dense
          autogrow
          counter
          maxlength="255"
          class="elegant-input"
          :label="t('episPedidos.cancelar.motivo')"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          v-close-popup
          flat
          no-caps
          color="grey-7"
          :label="t('episPedidos.cancelar.keep')"
          :disable="saving"
        />
        <q-btn
          unelevated
          no-caps
          color="negative"
          :label="t('episPedidos.cancelar.confirm')"
          :loading="saving"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useEpisPedidosStore, type EpiPedido } from '@/stores/episPedidos';
import { getApiErrorMessage } from '@/utils/api-error';

const props = defineProps<{ pedido: EpiPedido | null }>();
const emit = defineEmits<{ cancelled: [] }>();
const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t } = useI18n();
const pedidosStore = useEpisPedidosStore();

const motivo = ref('');
const saving = ref(false);
const errorMessage = ref<string | null>(null);

function reset() {
  motivo.value = '';
  saving.value = false;
  errorMessage.value = null;
}

async function onConfirm() {
  if (!props.pedido) return;
  saving.value = true;
  errorMessage.value = null;
  try {
    await pedidosStore.cancelarPedido(props.pedido.id, motivo.value);
    $q.notify({ type: 'positive', color: 'teal-9', message: t('episPedidos.cancelar.success') });
    visible.value = false;
    emit('cancelled');
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, t('episPedidos.cancelar.error'));
  } finally {
    saving.value = false;
  }
}
</script>
