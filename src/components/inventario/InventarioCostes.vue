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

    <dl v-else class="costes-desglose" :aria-label="t('inventarioCostes.ariaLabel')">
      <div
        v-for="item in items"
        :key="item.key"
        class="costes-row"
        :class="{ 'costes-row--total': item.key === 'total' }"
      >
        <dt class="costes-label">
          <span v-if="item.key === 'mantenimiento'" class="costes-plus" aria-hidden="true">+</span>
          {{ t(`inventario.carpetas.costesLabels.${item.key}`) }}
        </dt>
        <dd class="costes-amount">
          <q-skeleton v-if="loading" type="text" height="1.5rem" width="6rem" class="q-ml-auto" />
          <template v-else-if="item.value !== null">{{ formatMoney(item.value) }}</template>
          <template v-else>
            <span aria-hidden="true">—</span>
            <span class="visually-hidden">{{ t('inventarioCostes.noData') }}</span>
          </template>
        </dd>
      </div>
    </dl>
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
// Si `costes` existe y no hay precio de compra, se muestra como 0 (la API ya lo trata así en `total`).
// Si `costes` es null (la API no lo devuelve), las tres filas muestran «—».
const items = computed(() => {
  const c = costes.value;
  return [
    { key: 'compra', value: c ? (c.precioCompra ?? 0) : null },
    { key: 'mantenimiento', value: c?.intervenciones ?? null },
    { key: 'total', value: c?.total ?? null },
  ];
});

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

<style scoped>
.costes-desglose {
  max-width: 420px;
  width: 100%;
  margin: 0;
}

.costes-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 0;
}

.costes-label {
  margin: 0;
  font-size: 0.95rem;
  opacity: 0.75;
}

.costes-plus {
  display: inline-block;
  width: 1ch;
  margin-right: 4px;
  font-weight: 600;
}

.costes-amount {
  margin: 0;
  margin-left: auto;
  text-align: right;
  font-size: 1.1rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Línea separadora + énfasis del total */
.costes-row--total {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 2px solid color-mix(in srgb, currentColor 35%, transparent);
}

.costes-row--total .costes-label {
  font-size: 1.1rem;
  font-weight: 700;
  opacity: 1;
}

.costes-row--total .costes-amount {
  font-size: 1.5rem;
  font-weight: 700;
}
</style>
