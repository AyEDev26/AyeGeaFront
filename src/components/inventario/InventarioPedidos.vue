<template>
  <div v-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
    <div class="text-red-9 text-center">{{ errorMessage }}</div>
    <q-btn
      flat
      no-caps
      color="primary"
      icon="refresh"
      :label="t('episPedidos.retry')"
      @click="reload"
    />
  </div>

  <q-table
    v-else
    v-model:pagination="pagination"
    flat
    bordered
    dense
    class="elegant-table"
    :rows="pedidosStore.items"
    :columns="columns"
    row-key="id"
    :rows-per-page-options="[10, 15, 25, 50]"
    :no-data-label="t('episPedidos.empty')"
    v-bind="loadingAttrs"
    @request="onRequest"
  >
    <template #body-cell-codigo="cell">
      <q-td :props="cell">
        <router-link :to="`/pedidos-epis/${cell.row.id}`" class="text-primary text-weight-medium">
          {{ cell.row.codigo }}
        </router-link>
      </q-td>
    </template>
    <template #body-cell-estado="cell">
      <q-td :props="cell">
        <q-chip
          dense
          square
          class="q-ma-none text-weight-medium"
          :color="estadoPedidoColor(cell.row.estado.id)"
          text-color="white"
        >
          {{ cell.row.estado.nombre }}
        </q-chip>
      </q-td>
    </template>
  </q-table>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { useEpisPedidosStore, type EpiPedido } from '@/stores/episPedidos';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDate } from '@/utils/date';
import { estadoPedidoColor, formatEuros } from '@/utils/epi-pedido-presentacion';

// Pedidos que llevan este EPI (solo consulta). El total es el del pedido completo.
const props = defineProps<{ id: number }>();

const { t, locale } = useI18n();
const pedidosStore = useEpisPedidosStore();

const columns = computed<QTableColumn<EpiPedido>[]>(() => {
  const col = (
    name: string,
    field: (row: EpiPedido) => string,
    align: 'left' | 'right' = 'left',
  ): QTableColumn<EpiPedido> => ({
    name,
    label: t(`episPedidos.columns.${name}`),
    field,
    align,
  });
  return [
    col('codigo', (r) => r.codigo),
    col('fecha', (r) => formatDate(r.fecha, locale.value)),
    col('proveedor', (r) => r.proveedor.nombre),
    col('almacen', (r) => r.almacen.nombre),
    col('estado', (r) => r.estado.nombre),
    col('total', (r) => formatEuros(r.total, locale.value), 'right'),
  ];
});

const pagination = ref({ page: 1, rowsPerPage: 15, rowsNumber: 0 });
const errorMessage = ref<string | null>(null);
const loadingAttrs = useDelayedLoading(() => pedidosStore.loading);

// Una respuesta tardía se descarta si ya se lanzó otra petición.
let requestSeq = 0;

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  pagination.value = { ...pagination.value, page, rowsPerPage: perPage };
  try {
    await pedidosStore.fetchPedidos(page, perPage, { elemInventarioId: props.id });
    if (seq !== requestSeq) return;
    const meta = pedidosStore.meta;
    pagination.value = {
      page: meta.currentPage,
      rowsPerPage: meta.perPage,
      rowsNumber: meta.total,
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('episPedidos.fetchError'));
  }
}

function reload() {
  return load(pagination.value.page, pagination.value.rowsPerPage);
}

function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  return load(requestProps.pagination.page, requestProps.pagination.rowsPerPage);
}

// El componente se monta al activar la carpeta; al cambiar de EPI se parte de cero.
watch(
  () => props.id,
  () => {
    pedidosStore.items = [];
    void load(1, pagination.value.rowsPerPage);
  },
  { immediate: true },
);

// Los nombres de estado vienen traducidos de la API.
watch(locale, () => void reload());
</script>
