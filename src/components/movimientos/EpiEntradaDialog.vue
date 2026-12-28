<template>
  <q-dialog v-model="visible" persistent @before-show="reset">
    <q-card style="width: 560px; max-width: 95vw">
      <q-form greedy @submit.prevent="onConfirm">
        <q-card-section class="text-h6 font-outfit">
          {{ t('episMovimientos.entrada.title') }}
        </q-card-section>

        <q-card-section class="q-pt-none">
          <q-banner
            v-if="errorMessage"
            rounded
            dense
            class="bg-red-1 text-red-9 q-mb-md"
            role="alert"
          >
            {{ errorMessage }}
          </q-banner>
          <q-banner v-if="optionsError" rounded dense class="bg-orange-1 text-orange-10 q-mb-md">
            {{ t('episMovimientos.entrada.optionsError') }}
            <template #action>
              <q-btn
                flat
                no-caps
                color="primary"
                :label="t('episMovimientos.retry')"
                @click="loadOptions"
              />
            </template>
          </q-banner>

          <div class="row q-col-gutter-sm">
            <div class="col-12">
              <q-select
                v-model="form.tipoId"
                outlined
                dense
                emit-value
                map-options
                option-value="id"
                option-label="nombre"
                class="elegant-input"
                :options="tipos"
                :loading="loadingOptions"
                :label="`${t('episMovimientos.entrada.tipo')} *`"
                :rules="requiredRules"
              />
            </div>
            <div class="col-12">
              <q-select
                v-model="form.epiId"
                outlined
                dense
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="nombre"
                class="elegant-input"
                :options="episShown"
                :loading="loadingOptions"
                :label="`${t('episMovimientos.entrada.epi')} *`"
                :rules="requiredRules"
                @filter="onEpiFilter"
              />
            </div>
            <div class="col-12 col-sm-8">
              <q-select
                v-model="form.almacenId"
                outlined
                dense
                emit-value
                map-options
                option-value="id"
                option-label="nombre"
                class="elegant-input"
                :options="almacenes"
                :loading="loadingOptions"
                :label="`${t('episMovimientos.entrada.almacen')} *`"
                :rules="requiredRules"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                :model-value="form.cantidad"
                outlined
                dense
                type="number"
                min="1"
                step="1"
                class="elegant-input"
                :label="`${t('episMovimientos.entrada.cantidad')} *`"
                :rules="cantidadRules"
                @update:model-value="(v) => (form.cantidad = toNumberOrNull(v))"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.fecha"
                outlined
                dense
                stack-label
                type="datetime-local"
                class="elegant-input"
                :label="`${t('episMovimientos.entrada.fecha')} *`"
                :rules="fechaRules"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                :model-value="form.precioUnitario"
                outlined
                dense
                type="number"
                min="0"
                step="0.01"
                suffix="€"
                class="elegant-input"
                :label="t('episMovimientos.entrada.precioUnitario')"
                :rules="precioRules"
                @update:model-value="(v) => (form.precioUnitario = toNumberOrNull(v))"
              />
            </div>
            <div class="col-12">
              <q-input
                v-model="form.comentario"
                outlined
                dense
                autogrow
                counter
                maxlength="255"
                class="elegant-input"
                :label="
                  t('episMovimientos.entrada.comentario') + (comentarioObligatorio ? ' *' : '')
                "
                :rules="comentarioRules"
              />
            </div>
          </div>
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
            color="primary"
            type="submit"
            :label="t('episMovimientos.entrada.confirm')"
            :loading="saving"
            :disable="loadingOptions"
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
import {
  useEpisMovimientosStore,
  type EpiEntradaForm,
  type EpiMovimientoTipo,
} from '@/stores/episMovimientos';
import { useAlmacenesStore } from '@/stores/almacenes';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { getApiErrorMessage } from '@/utils/api-error';
import { nowLocalDateTime } from '@/utils/date';

interface NamedOption {
  id: number;
  nombre: string;
}

// Valores con los que se abre el formulario; el usuario puede cambiarlos.
const props = defineProps<{ epiId?: number | undefined; almacenId?: number | undefined }>();
const emit = defineEmits<{ saved: [] }>();
const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t } = useI18n();
const movimientosStore = useEpisMovimientosStore();
const almacenesStore = useAlmacenesStore();
const elemsStore = useElemsInventarioStore();

function emptyForm(): EpiEntradaForm {
  return {
    tipoId: null,
    epiId: props.epiId ?? null,
    almacenId: props.almacenId ?? null,
    cantidad: null,
    fecha: nowLocalDateTime(),
    precioUnitario: null,
    comentario: null,
  };
}

const form = ref<EpiEntradaForm>(emptyForm());
const saving = ref(false);
const errorMessage = ref<string | null>(null);

// --- Opciones ----------------------------------------------------------------

const tipos = ref<EpiMovimientoTipo[]>([]);
const almacenes = ref<NamedOption[]>([]);
const epis = ref<NamedOption[]>([]);
const episShown = ref<NamedOption[]>([]);
const loadingOptions = ref(false);
const optionsError = ref(false);

// Cada lista se carga por separado: el fallo de una no deja vacías las demás.
async function loadOptions() {
  loadingOptions.value = true;
  optionsError.value = false;
  const results = await Promise.allSettled([
    movimientosStore.fetchTipos().then((list) => {
      tipos.value = list.filter((tipo) => tipo.manual && tipo.signo === 1);
    }),
    almacenesStore.fetchAllAlmacenes().then((list) => {
      almacenes.value = list;
    }),
    elemsStore.fetchAllElems(3).then((list) => {
      epis.value = list.map((e) => ({
        id: e.id,
        nombre: e.referencia ? `${e.nombre} (${e.referencia})` : e.nombre,
      }));
      episShown.value = epis.value;
    }),
  ]);
  optionsError.value = results.some((r) => r.status === 'rejected');
  loadingOptions.value = false;
}

function onEpiFilter(val: string, update: (callback: () => void) => void) {
  update(() => {
    const needle = val.trim().toLowerCase();
    episShown.value = needle
      ? epis.value.filter((o) => o.nombre.toLowerCase().includes(needle))
      : epis.value;
  });
}

// --- Validación --------------------------------------------------------------

// El comentario es el motivo del ajuste; en el inventario inicial es opcional.
const comentarioObligatorio = computed(
  () => !!tipos.value.find((tipo) => tipo.id === form.value.tipoId)?.codigo.includes('AJUSTE'),
);

function toNumberOrNull(value: string | number | null): number | null {
  return value === '' || value == null ? null : Number(value);
}

const requiredRules = [(v: number | null) => v != null || t('common.requiredField')];

const cantidadRules = [
  (v: number | null) => v != null || t('common.requiredField'),
  (v: number | null) =>
    (v != null && Number.isInteger(v) && v >= 1) || t('episMovimientos.entrada.cantidadMinima'),
];

// Las cadenas 'YYYY-MM-DDTHH:mm' se ordenan igual que las fechas que representan.
const fechaRules = [
  (v: string) => !!v || t('common.requiredField'),
  (v: string) => v <= nowLocalDateTime() || t('episMovimientos.entrada.fechaFutura'),
];

const precioRules = [
  (v: number | null) => v == null || v >= 0 || t('episMovimientos.entrada.precioNegativo'),
];

const comentarioRules = [
  (v: string | null) => !comentarioObligatorio.value || !!v?.trim() || t('common.requiredField'),
];

// --- Alta --------------------------------------------------------------------

function reset() {
  form.value = emptyForm();
  saving.value = false;
  errorMessage.value = null;
  void loadOptions();
}

// Un error de la API deja el diálogo abierto con lo escrito.
async function onConfirm() {
  if (saving.value) return;
  saving.value = true;
  errorMessage.value = null;
  try {
    await movimientosStore.createEntrada(form.value);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('episMovimientos.entrada.success'),
    });
    visible.value = false;
    emit('saved');
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, t('episMovimientos.entrada.error'));
  } finally {
    saving.value = false;
  }
}
</script>
