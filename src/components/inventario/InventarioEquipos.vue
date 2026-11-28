<template>
  <div v-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
    <div class="text-red-9 text-center">{{ errorMessage }}</div>
    <q-btn
      flat
      no-caps
      color="primary"
      icon="refresh"
      :label="t('inventarioEquipos.retry')"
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
    :rows="rows"
    :columns="columns"
    row-key="id"
    :rows-per-page-options="[10, 15, 25, 50]"
    :no-data-label="t('inventarioEquipos.empty')"
    v-bind="loadingAttrs"
    @request="onRequest"
  >
    <template #body-cell-referencia="cell">
      <q-td :props="cell">
        <router-link v-if="cell.row.referencia" :to="detailPath(cell.row)" class="text-primary">
          {{ cell.row.referencia }}
        </router-link>
        <span v-else>{{ EMPTY }}</span>
      </q-td>
    </template>

    <template #body-cell-nombre="cell">
      <q-td :props="cell">
        <router-link :to="detailPath(cell.row)" class="text-primary">
          {{ cell.row.nombre }}
        </router-link>
      </q-td>
    </template>

    <template #body-cell-estado="cell">
      <q-td :props="cell">
        <q-chip
          square
          class="q-ma-none text-weight-medium"
          :color="cell.row.estadoId === 1 ? 'green-7' : 'grey-6'"
          text-color="white"
        >
          {{
            cell.row.estadoId === 1
              ? t('inventario.estados.active')
              : t('inventario.estados.inactive')
          }}
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-acciones="cell">
      <q-td :props="cell" class="text-center">
        <q-btn
          flat
          round
          dense
          size="sm"
          color="negative"
          icon="link_off"
          :loading="desasociandoId === cell.row.id"
          :disable="desasociandoId !== null"
          @click="onDesasociarConfirm(cell.row)"
        >
          <q-tooltip>{{ t('inventarioEquipos.desasociarTooltip') }}</q-tooltip>
        </q-btn>
      </q-td>
    </template>
  </q-table>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useDelayedLoading } from '@/composables/useDelayedLoading';
import { useAuthStore } from '@/stores/auth';
import { useElemsInventarioStore, type ElemInventario } from '@/stores/elemsInventario';
import { getApiErrorMessage } from '@/utils/api-error';

const EMPTY = '—';

// `id` = id del vehículo. `refreshKey` sube cuando otra carpeta cambia datos del elemento.
const props = defineProps<{ id: number; refreshKey?: number }>();

// `changed` avisa de que una maquinaria se desasoció: la ficha debe refrescarse.
const emit = defineEmits<{ (e: 'changed'): void }>();

const $q = useQuasar();
const { t } = useI18n();
const auth = useAuthStore();
const elemsStore = useElemsInventarioStore();

const canEdit = computed(() => auth.hasPermission('elementos_inventario.editar'));

const rows = ref<ElemInventario[]>([]);
const loading = ref(false);
const errorMessage = ref<string | null>(null);
const desasociandoId = ref<number | null>(null);

const pagination = ref({ page: 1, rowsPerPage: 15, rowsNumber: 0 });

const loadingAttrs = useDelayedLoading(() => loading.value);

// Una respuesta tardía se descarta si ya se lanzó otra petición o cambió el vehículo.
let requestSeq = 0;

function detailPath(row: ElemInventario): string {
  return `/inventario/maquinaria/${row.id}/editar`;
}

function formatMarcaModelo(row: ElemInventario): string {
  const parts = [row.maquinaria?.marca, row.maquinaria?.modelo].filter(
    (p): p is string => !!p && p.trim() !== '',
  );
  return parts.length ? parts.join(' ') : EMPTY;
}

const columns = computed<QTableColumn<ElemInventario>[]>(() => {
  const base: QTableColumn<ElemInventario>[] = [
    {
      name: 'referencia',
      label: t('inventarioEquipos.columns.referencia'),
      field: (row) => row.referencia ?? EMPTY,
      align: 'left',
    },
    {
      name: 'nombre',
      label: t('inventarioEquipos.columns.nombre'),
      field: 'nombre',
      align: 'left',
    },
    {
      name: 'marcaModelo',
      label: t('inventarioEquipos.columns.marcaModelo'),
      field: (row) => formatMarcaModelo(row),
      align: 'left',
    },
    {
      name: 'estado',
      label: t('inventarioEquipos.columns.estado'),
      field: 'estadoId',
      align: 'left',
    },
  ];
  return canEdit.value
    ? [
        ...base,
        {
          name: 'acciones',
          label: t('inventarioEquipos.columns.actions'),
          field: 'id',
          align: 'center',
        },
      ]
    : base;
});

async function load(page: number, perPage: number) {
  const seq = ++requestSeq;
  errorMessage.value = null;
  loading.value = true;
  try {
    const result = await elemsStore.fetchMaquinariaDeVehiculo(props.id, page, perPage);
    if (seq !== requestSeq) return;
    rows.value = result.rows;
    pagination.value = { page, rowsPerPage: perPage, rowsNumber: result.total };
  } catch (error) {
    if (seq !== requestSeq) return;
    errorMessage.value = getApiErrorMessage(error, t('inventarioEquipos.fetchError'));
    $q.notify({ type: 'negative', color: 'red-9', message: errorMessage.value });
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

function reload() {
  return load(pagination.value.page, pagination.value.rowsPerPage);
}

function onRequest(requestProps: { pagination: { page: number; rowsPerPage: number } }) {
  const { page, rowsPerPage } = requestProps.pagination;
  return load(page, rowsPerPage);
}

// El nombre del vehículo se pide al confirmar (el componente solo recibe su id).
async function onDesasociarConfirm(row: ElemInventario) {
  desasociandoId.value = row.id;
  let vehiculo = `#${props.id}`;
  try {
    vehiculo = (await elemsStore.fetchElem(props.id)).form.nombre || vehiculo;
  } catch {
    // Se usa el id como respaldo: el diálogo sigue siendo válido.
  } finally {
    desasociandoId.value = null;
  }
  $q.dialog({
    title: t('inventarioEquipos.desasociarDialogTitle'),
    message: t('inventarioEquipos.desasociarDialogMessage', {
      maquinaria: row.nombre,
      vehiculo,
    }),
    ok: { label: t('inventarioEquipos.desasociarConfirm'), color: 'negative', flat: true },
    cancel: true,
    persistent: true,
  }).onOk(() => {
    void onDesasociar(row);
  });
}

async function onDesasociar(row: ElemInventario) {
  desasociandoId.value = row.id;
  try {
    await elemsStore.desasociarMaquinaria(row.id);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('inventarioEquipos.desasociarSuccess'),
    });
    // Si era la única fila de una página posterior a la primera, se retrocede una página.
    const { page, rowsPerPage } = pagination.value;
    const wasLastOnPage = rows.value.length === 1 && page > 1;
    await load(wasLastOnPage ? page - 1 : page, rowsPerPage);
    // Se avisa al final: `refreshKey` recarga la tabla y debe hacerlo ya con la página ajustada.
    emit('changed');
  } catch (error) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('inventarioEquipos.desasociarError')),
    });
  } finally {
    desasociandoId.value = null;
  }
}

// Se carga al montar (la carpeta se monta al activarse) y al cambiar de vehículo;
// `refreshKey` fuerza la recarga cuando otra carpeta modifica datos relacionados.
watch(
  () => [props.id, props.refreshKey] as const,
  ([, key], old) => {
    const sameVehicle = old !== undefined && old[0] === props.id;
    requestSeq++;
    errorMessage.value = null;
    if (!sameVehicle) {
      rows.value = [];
      pagination.value = { page: 1, rowsPerPage: pagination.value.rowsPerPage, rowsNumber: 0 };
    }
    void key;
    void load(sameVehicle ? pagination.value.page : 1, pagination.value.rowsPerPage);
  },
  { immediate: true },
);
</script>
