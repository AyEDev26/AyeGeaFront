<template>
  <div v-if="editable">
    <q-markup-table flat bordered dense wrap-cells class="elegant-table">
      <thead>
        <tr>
          <th class="text-left" style="min-width: 260px">{{ t('episPedidos.lineas.epi') }}</th>
          <th class="text-right" style="width: 130px">{{ t('episPedidos.lineas.cantidad') }}</th>
          <th class="text-right" style="width: 160px">
            {{ t('episPedidos.lineas.precioUnitario') }}
          </th>
          <th class="text-right" style="width: 130px">{{ t('episPedidos.lineas.importe') }}</th>
          <th v-if="guardadas?.length" class="text-left" style="width: 120px">
            {{ t('episPedidos.lineas.estado') }}
          </th>
          <th style="width: 48px" />
        </tr>
      </thead>
      <tbody>
        <tr v-for="linea in model" :key="linea.key">
          <td class="pedido-linea__cell">
            <q-input
              v-if="guardada(linea)"
              :model-value="epiLabel(guardada(linea)!.epi)"
              readonly
              outlined
              dense
              class="elegant-input pedido-linea__input"
              hide-bottom-space
              :aria-label="t('episPedidos.lineas.epi')"
              :error="!!errors?.[linea.key]?.epiId || undefined"
              :error-message="errors?.[linea.key]?.epiId"
            />
            <q-select
              v-else
              :model-value="epiById(linea.epiId)"
              outlined
              dense
              use-input
              hide-selected
              fill-input
              input-debounce="0"
              option-value="id"
              option-label="nombre"
              class="elegant-input pedido-linea__input"
              hide-bottom-space
              :options="epiOptions(linea)"
              :aria-label="t('episPedidos.lineas.epi')"
              :rules="[() => linea.epiId !== null || t('common.requiredField')]"
              lazy-rules
              :error="!!errors?.[linea.key]?.epiId || undefined"
              :error-message="errors?.[linea.key]?.epiId"
              @filter="onFilterEpi"
              @update:model-value="update(linea.key, 'epiId', $event?.id ?? null)"
            />
          </td>
          <td class="pedido-linea__cell">
            <q-input
              :model-value="linea.cantidad"
              :readonly="recibida(linea)"
              outlined
              dense
              type="number"
              min="1"
              step="1"
              input-class="text-right"
              class="elegant-input pedido-linea__input"
              hide-bottom-space
              :aria-label="t('episPedidos.lineas.cantidad')"
              :rules="cantidadRules"
              lazy-rules
              :error="!!errors?.[linea.key]?.cantidad || undefined"
              :error-message="errors?.[linea.key]?.cantidad"
              @update:model-value="update(linea.key, 'cantidad', toNumberOrNull($event))"
            />
          </td>
          <td class="pedido-linea__cell">
            <q-input
              :model-value="linea.precioUnitario"
              :readonly="recibida(linea)"
              outlined
              dense
              type="number"
              min="0"
              step="0.01"
              suffix="€"
              input-class="text-right"
              class="elegant-input pedido-linea__input"
              hide-bottom-space
              :aria-label="t('episPedidos.lineas.precioUnitario')"
              :rules="precioRules"
              lazy-rules
              :error="!!errors?.[linea.key]?.precioUnitario || undefined"
              :error-message="errors?.[linea.key]?.precioUnitario"
              @update:model-value="update(linea.key, 'precioUnitario', toNumberOrNull($event))"
            />
          </td>
          <td class="pedido-linea__cell text-right">
            <div class="pedido-linea__importe">
              {{ formatEuros(importeCentimos(linea.cantidad, linea.precioUnitario) / 100, locale) }}
            </div>
          </td>
          <td v-if="guardadas?.length" class="pedido-linea__cell">
            <div class="pedido-linea__importe row items-center no-wrap q-gutter-x-sm">
              <q-chip
                v-if="guardada(linea)"
                dense
                square
                class="q-my-none text-weight-medium"
                :color="estadoPedidoColor(guardada(linea)!.estado.id)"
                text-color="white"
              >
                {{ guardada(linea)!.estado.nombre }}
              </q-chip>
              <span v-else>—</span>
              <span v-if="guardada(linea)?.recepcion" class="pedido-linea__recepcion text-grey-7">
                {{ formatDateTime(guardada(linea)!.recepcion!.fecha, locale) }}
              </span>
            </div>
          </td>
          <td class="pedido-linea__cell">
            <div v-if="recibida(linea)" class="pedido-linea__importe text-center">
              <q-icon
                name="lock"
                size="sm"
                color="grey-7"
                tabindex="0"
                :aria-label="t('episPedidos.lineas.locked')"
              >
                <q-tooltip>{{ t('episPedidos.lineas.locked') }}</q-tooltip>
              </q-icon>
            </div>
            <q-btn
              v-else
              flat
              round
              dense
              size="sm"
              color="negative"
              icon="delete"
              :aria-label="t('episPedidos.lineas.remove')"
              @click="remove(linea.key)"
            >
              <q-tooltip>{{ t('episPedidos.lineas.remove') }}</q-tooltip>
            </q-btn>
          </td>
        </tr>
        <tr class="text-weight-bold">
          <td colspan="3" class="text-right">{{ t('episPedidos.lineas.total') }}</td>
          <td class="text-right">{{ formatEuros(totalForm, locale) }}</td>
          <td :colspan="guardadas?.length ? 2 : 1" />
        </tr>
      </tbody>
    </q-markup-table>
    <q-btn
      flat
      no-caps
      color="primary"
      icon="add"
      class="q-mt-sm"
      :label="t('episPedidos.lineas.add')"
      @click="add"
    />
  </div>

  <q-table
    v-else
    flat
    bordered
    dense
    hide-bottom
    class="elegant-table"
    :rows="lineas ?? []"
    :columns="columns"
    row-key="id"
    :pagination="{ rowsPerPage: 0 }"
  >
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
        <div v-if="cell.row.recepcion" class="pedido-linea__recepcion text-grey-7">
          {{ formatDateTime(cell.row.recepcion.fecha, locale) }}
        </div>
      </q-td>
    </template>
    <template #bottom-row>
      <q-tr class="text-weight-bold">
        <q-td colspan="3" class="text-right">{{ t('episPedidos.lineas.total') }}</q-td>
        <q-td class="text-right">{{ formatEuros(total ?? 0, locale) }}</q-td>
        <q-td />
      </q-tr>
    </template>
  </q-table>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { QTableColumn } from 'quasar';
import { useI18n } from 'vue-i18n';
import { importeCentimos, type EpiPedidoForm, type EpiPedidoLinea } from '@/stores/episPedidos';
import { formatDateTime } from '@/utils/date';
import { estadoPedidoColor, formatEuros, lineaRecibida } from '@/utils/epi-pedido-presentacion';

// `key` identifica la fila en el cliente (las líneas nuevas no tienen id).
export type LineaForm = EpiPedidoForm['lineas'][number] & { key: number };

export interface EpiOption {
  id: number;
  nombre: string;
}

export type LineaErrors = Partial<Record<'epiId' | 'cantidad' | 'precioUnitario', string>>;

const props = defineProps<{
  editable?: boolean;
  // Solo lectura.
  lineas?: EpiPedidoLinea[];
  total?: number;
  // Edición.
  epis?: EpiOption[];
  guardadas?: EpiPedidoLinea[]; // líneas ya guardadas del pedido que se edita
  errors?: Record<number, LineaErrors>; // por `key`, devueltos por la API
}>();

const emit = defineEmits<{
  add: [];
  clearError: [key: number, field: keyof LineaErrors];
}>();

const model = defineModel<LineaForm[]>({ default: () => [] });

const { t, locale } = useI18n();

const totalForm = computed(
  () =>
    model.value.reduce((sum, l) => sum + importeCentimos(l.cantidad, l.precioUnitario), 0) / 100,
);

// Solo hay un desplegable abierto a la vez: basta un texto de búsqueda común.
const needle = ref('');

function onFilterEpi(value: string, done: (callback: () => void) => void) {
  done(() => {
    needle.value = value.trim().toLowerCase();
  });
}

function epiById(id: number | null): EpiOption | null {
  return props.epis?.find((e) => e.id === id) ?? null;
}

function guardada(linea: LineaForm): EpiPedidoLinea | undefined {
  return linea.id == null ? undefined : props.guardadas?.find((g) => g.id === linea.id);
}

// Una línea recibida no se modifica ni se quita.
function recibida(linea: LineaForm): boolean {
  const g = guardada(linea);
  return !!g && lineaRecibida(g);
}

function epiLabel(epi: EpiPedidoLinea['epi']): string {
  return epi.referencia ? `${epi.nombre} (${epi.referencia})` : epi.nombre;
}

// No se ofrecen los EPIs que ya están en otra línea.
function epiOptions(linea: LineaForm): EpiOption[] {
  const used = new Set(model.value.filter((l) => l.key !== linea.key).map((l) => l.epiId));
  return (props.epis ?? []).filter(
    (e) => !used.has(e.id) && e.nombre.toLowerCase().includes(needle.value),
  );
}

function update(key: number, field: keyof LineaErrors, value: number | null) {
  model.value = model.value.map((l) => (l.key === key ? { ...l, [field]: value } : l));
  emit('clearError', key, field);
}

function add() {
  emit('add');
}

function remove(key: number) {
  model.value = model.value.filter((l) => l.key !== key);
}

// El input numérico deja '' al vaciarlo.
function toNumberOrNull(value: string | number | null): number | null {
  return value === null || value === '' ? null : Number(value);
}

const cantidadRules = [
  (v: number | string | null) => (v !== null && v !== '') || t('common.requiredField'),
  (v: number | string | null) =>
    (Number.isInteger(Number(v)) && Number(v) >= 1) || t('episPedidos.validation.cantidad'),
];

const precioRules = [
  (v: number | string | null) => (v !== null && v !== '') || t('common.requiredField'),
  (v: number | string | null) =>
    (Number(v) >= 0 && Math.abs(Number(v) * 100 - Math.round(Number(v) * 100)) < 1e-6) ||
    t('episPedidos.validation.precio'),
];

const columns = computed<QTableColumn<EpiPedidoLinea>[]>(() => {
  const col = (
    name: string,
    field: (row: EpiPedidoLinea) => string | number,
    align: 'left' | 'right' = 'left',
  ): QTableColumn<EpiPedidoLinea> => ({
    name,
    label: t(`episPedidos.lineas.${name}`),
    field,
    align,
  });
  return [
    col('epi', (r) => epiLabel(r.epi)),
    col('cantidad', (r) => r.cantidad, 'right'),
    col('precioUnitario', (r) => formatEuros(r.precioUnitario, locale.value), 'right'),
    col('importe', (r) => formatEuros(r.importe, locale.value), 'right'),
    col('estado', (r) => r.estado.nombre),
  ];
});
</script>

<style scoped>
.pedido-linea__cell {
  vertical-align: top;
  padding-top: 2px;
  padding-bottom: 2px;
}

/* Controles de línea más bajos que el `dense` de Quasar (40px). */
.pedido-linea__input :deep(.q-field__control),
.pedido-linea__input :deep(.q-field__marginal) {
  height: 30px;
  min-height: 30px;
}

.pedido-linea__input :deep(.q-field__native),
.pedido-linea__input :deep(.q-field__input),
.pedido-linea__input :deep(.q-field__suffix) {
  min-height: 30px;
  padding-top: 0;
  padding-bottom: 0;
  font-size: 0.8125rem;
}

/* Alinea el importe con el texto de los inputs. */
.pedido-linea__importe {
  line-height: 30px;
  white-space: nowrap;
}

.pedido-linea__recepcion {
  font-size: 0.75rem;
  white-space: nowrap;
}
</style>
