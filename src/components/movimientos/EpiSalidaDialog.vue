<template>
  <q-dialog v-model="visible" persistent @before-show="reset">
    <q-card style="width: 560px; max-width: 95vw">
      <q-form ref="formRef" greedy @submit.prevent="save(false)">
        <q-card-section class="text-h6 font-outfit">
          {{ t('episMovimientos.salida.title') }}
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
          <q-banner v-if="usersForbidden" rounded dense class="bg-orange-1 text-orange-10 q-mb-md">
            {{ t('episMovimientos.salida.sinUsuarios') }}
          </q-banner>
          <q-banner v-if="optionsError" rounded dense class="bg-orange-1 text-orange-10 q-mb-md">
            {{ t('episMovimientos.salida.optionsError') }}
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
                :options="tiposDisponibles"
                :loading="loadingOptions"
                :label="`${t('episMovimientos.salida.tipo')} *`"
                :rules="requiredRules"
              />
            </div>
            <div v-if="esEntrega" class="col-12">
              <q-select
                v-model="form.usuarioId"
                outlined
                dense
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="name"
                class="elegant-input"
                :options="usuariosShown"
                :loading="loadingOptions"
                :label="`${t('episMovimientos.salida.usuario')} *`"
                :rules="requiredRules"
                @filter="onUsuarioFilter"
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
                :label="`${t('episMovimientos.salida.epi')} *`"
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
                :label="`${t('episMovimientos.salida.almacen')} *`"
                :rules="requiredRules"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                ref="cantidadRef"
                :model-value="form.cantidad"
                outlined
                dense
                type="number"
                min="1"
                step="1"
                class="elegant-input"
                :label="`${t('episMovimientos.salida.cantidad')} *`"
                :rules="cantidadRules"
                @update:model-value="(v) => (form.cantidad = toNumberOrNull(v))"
              />
            </div>
            <div v-if="loadingStock || disponible != null || stockError" class="col-12 q-mb-sm">
              <div v-if="loadingStock" class="row items-center">
                <q-spinner color="primary" size="18px" />
              </div>
              <div v-else-if="stockError" class="text-caption text-orange-10" role="status">
                <q-icon name="warning" size="16px" class="q-mr-xs" />
                {{ t('episMovimientos.salida.stockError') }}
              </div>
              <q-chip
                v-else
                square
                dense
                icon="inventory_2"
                class="q-ma-none"
                :color="disponible === 0 ? 'red-1' : 'teal-1'"
                :text-color="disponible === 0 ? 'red-9' : 'teal-9'"
                role="status"
              >
                {{ t('episMovimientos.salida.disponible', { n: disponible }) }}
              </q-chip>
            </div>
            <div class="col-12">
              <q-input
                v-model="form.fecha"
                outlined
                dense
                stack-label
                type="datetime-local"
                class="elegant-input"
                :label="`${t('episMovimientos.salida.fecha')} *`"
                :rules="fechaRules"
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
                  t('episMovimientos.salida.comentario') + (comentarioObligatorio ? ' *' : '')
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
            outline
            no-caps
            color="primary"
            :label="t('episMovimientos.salida.confirmAndNew')"
            :disable="saving || loadingOptions || loadingStock"
            @click="onSaveAndNew"
          />
          <q-btn
            unelevated
            no-caps
            color="primary"
            type="submit"
            :label="t('episMovimientos.salida.confirm')"
            :loading="saving"
            :disable="loadingOptions || loadingStock"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useQuasar, type QForm, type QInput } from 'quasar';
import { useI18n } from 'vue-i18n';
import { isAxiosError } from 'axios';
import {
  useEpisMovimientosStore,
  type EpiMovimientoTipo,
  type EpiSalidaForm,
} from '@/stores/episMovimientos';
import { useEpisStockStore } from '@/stores/episStock';
import { useAlmacenesStore } from '@/stores/almacenes';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { useUsersStore } from '@/stores/users';
import { getApiErrorMessage } from '@/utils/api-error';
import { nowLocalDateTime } from '@/utils/date';

interface NamedOption {
  id: number;
  nombre: string;
}

interface UserOption {
  id: number;
  name: string;
}

const CODIGO_ENTREGA = 'SALIDA_USO';

// Valores con los que se abre el formulario; el usuario puede cambiarlos.
const props = defineProps<{ epiId?: number | undefined; almacenId?: number | undefined }>();
const emit = defineEmits<{ saved: [] }>();
const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t } = useI18n();
const movimientosStore = useEpisMovimientosStore();
const stockStore = useEpisStockStore();
const almacenesStore = useAlmacenesStore();
const elemsStore = useElemsInventarioStore();
const usersStore = useUsersStore();

function emptyForm(): EpiSalidaForm {
  return {
    tipoId: null,
    epiId: props.epiId ?? null,
    almacenId: props.almacenId ?? null,
    cantidad: null,
    fecha: nowLocalDateTime(),
    usuarioId: null,
    comentario: null,
  };
}

const formRef = ref<QForm | null>(null);
const cantidadRef = ref<QInput | null>(null);
const form = ref<EpiSalidaForm>(emptyForm());
const saving = ref(false);
const errorMessage = ref<string | null>(null);

// --- Opciones ----------------------------------------------------------------

const tipos = ref<EpiMovimientoTipo[]>([]);
const almacenes = ref<NamedOption[]>([]);
const epis = ref<NamedOption[]>([]);
const episShown = ref<NamedOption[]>([]);
const usuarios = ref<UserOption[]>([]);
const usuariosShown = ref<UserOption[]>([]);
const loadingOptions = ref(false);
const optionsError = ref(false);
const usersForbidden = ref(false);

// Sin acceso a los usuarios no se puede indicar el destinatario: no se ofrece la entrega.
const tiposDisponibles = computed(() =>
  usersForbidden.value ? tipos.value.filter((tipo) => tipo.codigo !== CODIGO_ENTREGA) : tipos.value,
);

async function loadUsuarios() {
  try {
    usuarios.value = await usersStore.fetchUsersSelector();
    usuariosShown.value = usuarios.value;
  } catch (error) {
    if (!isAxiosError(error) || error.response?.status !== 403) throw error;
    usersForbidden.value = true;
  }
}

// Cada lista se carga por separado: el fallo de una no deja vacías las demás.
async function loadOptions() {
  loadingOptions.value = true;
  optionsError.value = false;
  usersForbidden.value = false;
  const results = await Promise.allSettled([
    movimientosStore.fetchTipos().then((list) => {
      tipos.value = list.filter((tipo) => tipo.manual && tipo.signo === -1);
    }),
    loadUsuarios(),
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
  // La preselección espera a saber si hay acceso a los usuarios.
  form.value.tipoId ??=
    tiposDisponibles.value.find((tipo) => tipo.codigo === CODIGO_ENTREGA)?.id ?? null;
  loadingOptions.value = false;
}

function filterByText<T>(list: T[], val: string, label: (option: T) => string): T[] {
  const needle = val.trim().toLowerCase();
  return needle ? list.filter((o) => label(o).toLowerCase().includes(needle)) : list;
}

function onEpiFilter(val: string, update: (callback: () => void) => void) {
  update(() => {
    episShown.value = filterByText(epis.value, val, (o) => o.nombre);
  });
}

function onUsuarioFilter(val: string, update: (callback: () => void) => void) {
  update(() => {
    usuariosShown.value = filterByText(usuarios.value, val, (o) => o.name);
  });
}

// --- Stock disponible --------------------------------------------------------

const disponible = ref<number | null>(null);
const loadingStock = ref(false);
const stockError = ref(false);
// Solo la última consulta escribe el resultado.
let stockRequest = 0;

// Si la consulta falla no se bloquea el guardado: la API valida la cantidad.
async function loadDisponible() {
  const request = ++stockRequest;
  const { epiId, almacenId } = form.value;
  disponible.value = null;
  stockError.value = false;
  loadingStock.value = false;
  if (!visible.value || epiId == null || almacenId == null) return;

  loadingStock.value = true;
  try {
    const stock = await stockStore.fetchDisponible(epiId, almacenId);
    if (request !== stockRequest) return;
    disponible.value = stock;
  } catch {
    if (request === stockRequest) stockError.value = true;
  } finally {
    if (request === stockRequest) loadingStock.value = false;
  }
  // Una cantidad ya escrita se vuelve a comprobar contra el stock recién consultado.
  await nextTick();
  if (request === stockRequest && form.value.cantidad != null) {
    void cantidadRef.value?.validate();
  }
}

// También al reabrir con el mismo EPI y almacén, porque el stock puede haber cambiado.
watch(
  () => (visible.value ? `${form.value.epiId}|${form.value.almacenId}` : null),
  () => void loadDisponible(),
);

// --- Validación --------------------------------------------------------------

const tipoSeleccionado = computed(() => tipos.value.find((tipo) => tipo.id === form.value.tipoId));
const esEntrega = computed(() => tipoSeleccionado.value?.codigo === CODIGO_ENTREGA);
// El comentario es el motivo de la baja o del ajuste; en la entrega es opcional.
const comentarioObligatorio = computed(() => !!tipoSeleccionado.value && !esEntrega.value);

function toNumberOrNull(value: string | number | null): number | null {
  return value === '' || value == null ? null : Number(value);
}

const requiredRules = [(v: number | null) => v != null || t('common.requiredField')];

const cantidadRules = [
  (v: number | null) => v != null || t('common.requiredField'),
  (v: number | null) =>
    (v != null && Number.isInteger(v) && v >= 1) || t('episMovimientos.salida.cantidadMinima'),
  (v: number | null) =>
    disponible.value == null ||
    (v != null && v <= disponible.value) ||
    t('episMovimientos.salida.cantidadMaxima', { n: disponible.value }),
];

// Las cadenas 'YYYY-MM-DDTHH:mm' se ordenan igual que las fechas que representan.
const fechaRules = [
  (v: string) => !!v || t('common.requiredField'),
  (v: string) => v <= nowLocalDateTime() || t('episMovimientos.salida.fechaFutura'),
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

// Se conservan tipo, destinatario, almacén y fecha para registrar el siguiente EPI.
async function prepareNext() {
  form.value = { ...form.value, epiId: null, cantidad: null, comentario: null };
  episShown.value = epis.value;
  await nextTick();
  formRef.value?.resetValidation();
}

// Un error de la API deja el diálogo abierto con lo escrito.
async function save(another: boolean) {
  if (saving.value || loadingOptions.value || loadingStock.value) return;
  saving.value = true;
  errorMessage.value = null;
  try {
    await movimientosStore.createSalida(form.value, esEntrega.value);
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t('episMovimientos.salida.success'),
    });
    if (another) await prepareNext();
    else visible.value = false;
    emit('saved');
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, t('episMovimientos.salida.error'));
  } finally {
    saving.value = false;
  }
}

async function onSaveAndNew() {
  if (await formRef.value?.validate()) await save(true);
}
</script>
