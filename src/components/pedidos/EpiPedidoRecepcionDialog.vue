<template>
  <q-dialog v-model="visible" persistent @before-show="reset">
    <q-card style="width: 560px; max-width: 95vw">
      <q-form greedy @submit.prevent="onConfirm">
        <q-card-section class="text-h6 font-outfit">
          {{ t(`episPedidos.${texts}.title`, { codigo: pedido?.codigo ?? '' }) }}
        </q-card-section>

        <q-card-section class="q-pt-none q-gutter-y-md">
          <q-banner rounded dense class="bg-orange-1 text-orange-10">
            <template #avatar>
              <q-icon name="info" color="orange-9" />
            </template>
            {{ t(`episPedidos.${texts}.warning`) }}
          </q-banner>
          <q-banner v-if="errorMessage" rounded dense class="bg-red-1 text-red-9" role="alert">
            {{ errorMessage }}
          </q-banner>

          <q-list bordered separator class="rounded-borders">
            <q-item v-for="linea in lineas" :key="linea.id" v-ripple tag="label">
              <q-item-section side>
                <q-checkbox v-model="seleccion" :val="linea.id" color="teal-9" :disable="saving" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ linea.epi.nombre }}</q-item-label>
                <q-item-label v-if="linea.epi.referencia" caption>
                  {{ linea.epi.referencia }}
                </q-item-label>
                <q-item-label class="row q-gutter-x-md text-grey-9">
                  <span>{{ t('episPedidos.lineas.cantidad') }}: {{ linea.cantidad }}</span>
                  <span v-if="undoing">
                    {{ t('episPedidos.lineas.recibida') }}:
                    {{ formatDateTime(linea.recepcion?.fecha, locale) }}
                  </span>
                  <span v-else>
                    {{ t('episPedidos.lineas.precioUnitario') }}:
                    {{ formatEuros(linea.precioUnitario, locale) }}
                  </span>
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>

          <q-input
            v-if="!undoing"
            v-model="fecha"
            outlined
            dense
            stack-label
            type="datetime-local"
            class="elegant-input"
            :min="pedido ? `${pedido.fecha}T00:00` : undefined"
            :label="`${t('episPedidos.recepcion.fecha')} *`"
            :rules="fechaRules"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            v-close-popup
            flat
            no-caps
            color="grey-7"
            :label="t('common.cancel')"
            :disable="saving"
          />
          <q-btn
            unelevated
            no-caps
            :color="undoing ? 'negative' : 'primary'"
            type="submit"
            :label="t(`episPedidos.${texts}.confirm`)"
            :loading="saving"
            :disable="!seleccion.length"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useEpisPedidosStore, type EpiPedido } from '@/stores/episPedidos';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDateTime, nowLocalDateTime, toUtcDateTime } from '@/utils/date';
import { formatEuros, lineaRecibida } from '@/utils/epi-pedido-presentacion';

const props = defineProps<{ pedido: EpiPedido | null; mode: 'recibir' | 'deshacer' }>();
const emit = defineEmits<{ done: [] }>();
const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t, locale } = useI18n();
const pedidosStore = useEpisPedidosStore();

const seleccion = ref<number[]>([]);
const fecha = ref('');
const saving = ref(false);
const errorMessage = ref<string | null>(null);

const undoing = computed(() => props.mode === 'deshacer');
// Grupo de textos de cada modo.
const texts = computed(() => (undoing.value ? 'deshacer' : 'recepcion'));

// Al recibir, las líneas pendientes; al deshacer, las recibidas.
const lineas = computed(
  () => props.pedido?.lineas.filter((l) => lineaRecibida(l) === undoing.value) ?? [],
);

// Las cadenas 'YYYY-MM-DDTHH:mm' se ordenan igual que las fechas que representan.
const fechaRules = [
  (v: string) => !!v || t('common.requiredField'),
  (v: string) => v <= nowLocalDateTime() || t('episPedidos.recepcion.fechaFutura'),
  (v: string) =>
    !props.pedido ||
    v.slice(0, 10) >= props.pedido.fecha ||
    t('episPedidos.recepcion.fechaAnterior'),
  // La API compara el día en UTC: las primeras horas del día del pedido aún son el día anterior.
  (v: string) =>
    !props.pedido ||
    toUtcDateTime(v).slice(0, 10) >= props.pedido.fecha ||
    t('episPedidos.recepcion.horaMinima', {
      hora: formatDateTime(`${props.pedido.fecha}T00:00:00Z`, locale.value),
    }),
];

function reset() {
  seleccion.value = lineas.value.map((l) => l.id);
  fecha.value = nowLocalDateTime();
  saving.value = false;
  errorMessage.value = null;
}

async function onConfirm() {
  if (!props.pedido || !seleccion.value.length || saving.value) return;
  saving.value = true;
  errorMessage.value = null;
  try {
    if (undoing.value) {
      await pedidosStore.deshacerRecepcion(props.pedido.id, seleccion.value);
    } else {
      await pedidosStore.recibirPedido(
        props.pedido.id,
        toUtcDateTime(fecha.value),
        seleccion.value,
      );
    }
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t(`episPedidos.${texts.value}.success`),
    });
    visible.value = false;
    emit('done');
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, t(`episPedidos.${texts.value}.error`));
  } finally {
    saving.value = false;
  }
}
</script>
