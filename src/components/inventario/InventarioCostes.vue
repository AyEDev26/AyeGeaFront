<template>
  <GlassCard class="q-pa-md">
    <div v-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
      <div class="text-red-9 text-center">{{ errorMessage }}</div>
      <q-btn
        flat
        no-caps
        color="primary"
        icon="refresh"
        :label="t('inventarioCostes.retry')"
        @click="load"
      />
    </div>

    <div v-else class="row q-col-gutter-md">
      <div v-for="item in items" :key="item.key" class="col-12 col-sm-4">
        <div class="text-caption text-grey-7">
          {{ t(`inventario.carpetas.costesLabels.${item.key}`) }}
        </div>
        <q-skeleton v-if="loading" type="text" height="2rem" width="60%" />
        <div v-else class="text-h6" :class="{ 'text-weight-bold': item.key === 'total' }">
          <template v-if="item.value !== null">{{ formatMoney(item.value) }}</template>
          <template v-else>
            <span aria-hidden="true">—</span>
            <span class="visually-hidden">{{ t('inventarioCostes.noData') }}</span>
          </template>
        </div>
      </div>
    </div>
  </GlassCard>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';
import GlassCard from '@/components/common/GlassCard.vue';
import { useElemsInventarioStore, type ElemInventarioCostes } from '@/stores/elemsInventario';
import { getApiErrorMessage } from '@/utils/api-error';

// `id` = id del elemento (vehículo o maquinaria). `refreshKey` sube cuando cambian sus intervenciones.
const props = defineProps<{ id: number; refreshKey?: number }>();

const { t, locale } = useI18n();
const $q = useQuasar();
const store = useElemsInventarioStore();

const costes = ref<ElemInventarioCostes | null>(null);
const loading = ref(false);
const errorMessage = ref<string | null>(null);
let requestSeq = 0;

// Importes tal y como los devuelve la API; el frontend no suma ni recalcula.
const items = computed(() => [
  { key: 'compra', value: costes.value?.precioCompra ?? null },
  { key: 'mantenimiento', value: costes.value?.intervenciones ?? null },
  { key: 'total', value: costes.value?.total ?? null },
]);

function formatMoney(value: number): string {
  return new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'EUR' }).format(value);
}

async function load() {
  const seq = ++requestSeq;
  loading.value = true;
  errorMessage.value = null;
  try {
    const detail = await store.fetchElem(props.id);
    if (seq !== requestSeq) return;
    costes.value = detail.costes;
  } catch (error) {
    if (seq !== requestSeq) return;
    const message = getApiErrorMessage(error, t('inventarioCostes.fetchError'));
    errorMessage.value = message;
    $q.notify({ type: 'negative', color: 'red-9', message });
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

onMounted(load);
watch(() => [props.id, props.refreshKey], load);
</script>
