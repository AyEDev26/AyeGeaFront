<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 640px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{
            isEditMode ? t('inventarioRutas.form.editTitle') : t('inventarioRutas.form.createTitle')
          }}
        </div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section>
        <q-banner v-if="bannerMessage" dense rounded class="bg-red-1 text-red-9 q-mb-md">
          {{ bannerMessage }}
        </q-banner>

        <q-form ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
          <q-select
            v-model="conductorId"
            outlined
            dense
            use-input
            emit-value
            map-options
            class="elegant-input"
            :label="t('inventarioRutas.form.conductorLabel')"
            :options="conductorOptions"
            :loading="loadingConductores"
            :rules="conductorRules"
            :error="!!serverErrors.conductorId"
            :error-message="serverErrors.conductorId"
            lazy-rules
            @filter="onFilterConductores"
            @update:model-value="clearServerError('conductorId')"
          />

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="fechaInicio"
                outlined
                dense
                type="datetime-local"
                stack-label
                class="elegant-input"
                :label="t('inventarioRutas.form.fechaInicioLabel')"
                :rules="fechaInicioRules"
                :error="!!serverErrors.fechaInicio"
                :error-message="serverErrors.fechaInicio"
                lazy-rules
                @update:model-value="clearServerError('fechaInicio')"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="fechaFinal"
                outlined
                dense
                clearable
                type="datetime-local"
                stack-label
                class="elegant-input"
                :label="t('inventarioRutas.form.fechaFinalLabel')"
                :rules="fechaFinalRules"
                :error="!!serverErrors.fechaFinal"
                :error-message="serverErrors.fechaFinal"
                lazy-rules
                @update:model-value="clearServerError('fechaFinal')"
              />
            </div>
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="lugarInicio"
                outlined
                dense
                class="elegant-input"
                :label="t('inventarioRutas.form.lugarInicioLabel')"
                :rules="lugarRules"
                :error="!!serverErrors.lugarInicio"
                :error-message="serverErrors.lugarInicio"
                lazy-rules
                @update:model-value="clearServerError('lugarInicio')"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="lugarFinal"
                outlined
                dense
                class="elegant-input"
                :label="t('inventarioRutas.form.lugarFinalLabel')"
                :rules="lugarRules"
                :error="!!serverErrors.lugarFinal"
                :error-message="serverErrors.lugarFinal"
                lazy-rules
                @update:model-value="clearServerError('lugarFinal')"
              />
            </div>
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-input
                v-model.number="kmsHorasInicio"
                outlined
                dense
                type="number"
                min="0"
                class="elegant-input"
                :label="
                  t(
                    esHoras
                      ? 'inventarioRutas.form.horasInicioLabel'
                      : 'inventarioRutas.form.kmsInicioLabel',
                  )
                "
                :suffix="unidad"
                :rules="kmsHorasInicioRules"
                :error="!!serverErrors.kmsHorasInicio"
                :error-message="serverErrors.kmsHorasInicio"
                lazy-rules
                @update:model-value="clearServerError('kmsHorasInicio')"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model.number="kmsHorasFinal"
                outlined
                dense
                clearable
                type="number"
                min="0"
                class="elegant-input"
                :label="
                  t(
                    esHoras
                      ? 'inventarioRutas.form.horasFinalLabel'
                      : 'inventarioRutas.form.kmsFinalLabel',
                  )
                "
                :suffix="unidad"
                :rules="kmsHorasFinalRules"
                :error="!!serverErrors.kmsHorasFinal"
                :error-message="serverErrors.kmsHorasFinal"
                lazy-rules
                @update:model-value="clearServerError('kmsHorasFinal')"
              />
            </div>
          </div>

          <q-input
            v-model.number="peaje"
            outlined
            dense
            clearable
            type="number"
            min="0"
            step="0.01"
            suffix="€"
            class="elegant-input"
            :label="t('inventarioRutas.form.peajeLabel')"
            :rules="nonNegativeRules"
            :error="!!serverErrors.peaje"
            :error-message="serverErrors.peaje"
            lazy-rules
            @update:model-value="clearServerError('peaje')"
          />

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-checkbox
                v-model="usoPrivado"
                dense
                :label="t('inventarioRutas.form.usoPrivadoLabel')"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-checkbox
                v-model="limpieza"
                dense
                :label="t('inventarioRutas.form.limpiezaLabel')"
              />
            </div>
          </div>

          <div>
            <q-checkbox
              v-model="hombreCaido"
              dense
              :label="t('inventarioRutas.form.hombreCaidoLabel')"
              @update:model-value="onHombreCaidoToggle"
            />
            <q-select
              v-if="hombreCaido"
              v-model="hombreCaidoId"
              outlined
              dense
              clearable
              use-input
              hide-dropdown-icon
              emit-value
              map-options
              input-debounce="300"
              class="elegant-input q-mt-sm"
              :label="t('inventarioRutas.form.dispositivoLabel')"
              :placeholder="t('inventarioRutas.form.dispositivoPlaceholder')"
              :options="dispositivoOptions"
              :loading="searchingDispositivos"
              :error="!!serverErrors.hombreCaidoId || !!serverErrors.hombreCaido"
              :error-message="serverErrors.hombreCaidoId || serverErrors.hombreCaido"
              @filter="onFilterDispositivos"
              @update:model-value="clearServerError('hombreCaidoId')"
            >
              <template #no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    {{ t('inventarioRutas.form.dispositivoNoResults') }}
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <q-input
            v-model="observaciones"
            outlined
            dense
            type="textarea"
            autogrow
            class="elegant-input"
            :label="t('inventarioRutas.form.observacionesLabel')"
            :rules="observacionesRules"
            :error="!!serverErrors.observaciones"
            :error-message="serverErrors.observaciones"
            lazy-rules
            @update:model-value="clearServerError('observaciones')"
          />
        </q-form>

        <div v-if="isEditMode && consumos.length > 0" class="q-mt-md">
          <div class="row items-center text-subtitle2 text-teal-10">
            <span>
              {{ t('inventarioRutas.form.consumosTitle') }}
              ({{
                t(
                  esHoras
                    ? 'inventarioRutas.form.consumosLecturaHoras'
                    : 'inventarioRutas.form.consumosLecturaKms',
                )
              }})
            </span>
            <q-space />
            <span v-if="litrosTotal != null">
              {{ t('inventarioRutas.form.consumosLitrosTotal', { litros: litrosTotal }) }}
            </span>
          </div>
          <q-list dense separator bordered class="rounded-borders q-mt-xs">
            <q-item v-for="consumo in consumos" :key="consumo.id">
              <q-item-section>
                {{
                  t('inventarioRutas.form.consumoItem', {
                    fecha: formatDateTime(consumo.fecha),
                    kms: consumo.kms,
                    unidad,
                    litros: consumo.litros,
                  })
                }}
              </q-item-section>
              <q-item-section side>
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  color="teal-10"
                  icon="edit"
                  :aria-label="t('inventarioRutas.consumo.editTooltip')"
                  @click="openConsumoDialog(consumo)"
                >
                  <q-tooltip>{{ t('inventarioRutas.consumo.editTooltip') }}</q-tooltip>
                </q-btn>
              </q-item-section>
            </q-item>
          </q-list>
        </div>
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

    <ConsumoFormDialog
      v-model="consumoDialogVisible"
      :consumo="consumoSeleccionado"
      :tipo-funcionamiento-id="tipoFuncionamientoId"
      @saved="onConsumoSaved"
    />
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AxiosError } from 'axios';
import { useQuasar, type QForm } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useUnidadRuta } from '@/composables/useUnidadRuta';
import { useAuthStore } from '@/stores/auth';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { useRutasStore, type Ruta, type RutaConsumo, type RutaForm } from '@/stores/rutas';
import { useUsersStore, type UserSelectorOption } from '@/stores/users';
import { getApiErrorMessage } from '@/utils/api-error';
import { fromDateTimeInput, nowLocalDateTime, toDateTimeInput } from '@/utils/date';
import GlassCard from '@/components/common/GlassCard.vue';
import ConsumoFormDialog from '@/components/inventario/ConsumoFormDialog.vue';

const props = defineProps<{
  elemInventarioId: number;
  ruta: Ruta | null;
  /** Tipo de funcionamiento del vehículo (1 km, 2 horas); null o ausente → km. */
  tipoFuncionamientoId?: number | null | undefined;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t, locale } = useI18n();
const auth = useAuthStore();
const rutasStore = useRutasStore();
const usersStore = useUsersStore();
const elemsStore = useElemsInventarioStore();

const { esHoras, unidad } = useUnidadRuta(() => props.tipoFuncionamientoId);

const isEditMode = computed(() => props.ruta !== null);

const FIELD_KEYS = new Set([
  'conductorId',
  'fechaInicio',
  'fechaFinal',
  'lugarInicio',
  'lugarFinal',
  'kmsHorasInicio',
  'kmsHorasFinal',
  'peaje',
  'hombreCaido',
  'hombreCaidoId',
  'observaciones',
]);

const formRef = ref<QForm | null>(null);
const conductorId = ref<number | null>(null);
const fechaInicio = ref<string | null>(null);
const fechaFinal = ref<string | null>(null);
const lugarInicio = ref('');
const lugarFinal = ref('');
const kmsHorasInicio = ref<number | string | null>(null);
const kmsHorasFinal = ref<number | string | null>(null);
const peaje = ref<number | string | null>(null);
const usoPrivado = ref(false);
const limpieza = ref(false);
const hombreCaido = ref(false);
const hombreCaidoId = ref<number | null>(null);
const observaciones = ref('');
const saving = ref(false);
const serverErrors = ref<Record<string, string>>({});
const bannerMessage = ref<string | null>(null);

// Repostajes (solo lectura), cargados del detalle al editar.
const consumos = ref<RutaConsumo[]>([]);
const litrosTotal = ref<string | null>(null);

// Edición de un repostaje (diálogo propio). `consumosChanged` → al cerrar se avisa con `saved`.
const consumoDialogVisible = ref(false);
const consumoSeleccionado = ref<RutaConsumo | null>(null);
const consumosChanged = ref(false);

// Selector de conductor (GET /users/selector, filtrado en cliente).
const allConductores = ref<UserSelectorOption[]>([]);
const conductorOptions = ref<{ label: string; value: number }[]>([]);
const loadingConductores = ref(false);

// Selector remoto de dispositivo de hombre caído.
const dispositivoOptions = ref<{ label: string; value: number }[]>([]);
const selectedDispositivo = ref<{ label: string; value: number } | null>(null);
const searchingDispositivos = ref(false);

// Una respuesta tardía de la apertura anterior no debe pisar el formulario actual.
let openSeq = 0;

const conductorRules = [
  (val: number | null) => val != null || t('inventarioRutas.form.conductorRequired'),
];
const fechaInicioRules = [
  (val: string | null) => !!val || t('inventarioRutas.form.fechaInicioRequired'),
];
const lugarRules = [
  (val: string) => (val ?? '').length <= 100 || t('inventarioRutas.form.lugarTooLong'),
];
const observacionesRules = [
  (val: string) => (val ?? '').length <= 255 || t('inventarioRutas.form.observacionesTooLong'),
];
const nonNegativeRules = [
  (val: number | string | null) =>
    val === null || val === '' || Number(val) >= 0 || t('inventarioRutas.form.nonNegative'),
];
const kmsHorasInicioRules = [
  (val: number | string | null) =>
    (val !== null && val !== '') ||
    t(
      esHoras.value
        ? 'inventarioRutas.form.horasInicioRequired'
        : 'inventarioRutas.form.kmsInicioRequired',
    ),
  (val: number | string | null) =>
    val === null || val === '' || Number(val) >= 0 || t('inventarioRutas.form.nonNegative'),
];

// `fecha_final` y `kms_horas_final` van juntos o ninguno.
function hasFinalLectura(): boolean {
  return kmsHorasFinal.value !== null && kmsHorasFinal.value !== '';
}
function finalPairMessage(): string {
  return t(
    esHoras.value ? 'inventarioRutas.form.finalPairHoras' : 'inventarioRutas.form.finalPair',
  );
}
const fechaFinalRules = [() => !!fechaFinal.value === hasFinalLectura() || finalPairMessage()];
const kmsHorasFinalRules = [
  () => !!fechaFinal.value === hasFinalLectura() || finalPairMessage(),
  (val: number | string | null) =>
    val === null || val === '' || Number(val) >= 0 || t('inventarioRutas.form.nonNegative'),
  (val: number | string | null) =>
    val === null ||
    val === '' ||
    kmsHorasInicio.value === null ||
    kmsHorasInicio.value === '' ||
    Number(val) >= Number(kmsHorasInicio.value) ||
    t(
      esHoras.value ? 'inventarioRutas.form.horasFinalLower' : 'inventarioRutas.form.kmsFinalLower',
    ),
];

// `clearable` deja el campo en null o en '' según el navegador.
function toNumberOrNull(value: number | string | null): number | null {
  return value === null || value === '' ? null : Number(value);
}

function formatDateTime(value: string): string {
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'short' });
}

function resetForm() {
  const ruta = props.ruta;
  conductorId.value = ruta ? ruta.conductorId : (auth.user?.id ?? null);
  fechaInicio.value = ruta ? toDateTimeInput(ruta.fechaInicio) : nowLocalDateTime();
  fechaFinal.value = toDateTimeInput(ruta?.fechaFinal);
  lugarInicio.value = ruta?.lugarInicio ?? '';
  lugarFinal.value = ruta?.lugarFinal ?? '';
  kmsHorasInicio.value = ruta?.kmsHorasInicio ?? null;
  kmsHorasFinal.value = ruta?.kmsHorasFinal ?? null;
  peaje.value = ruta?.peaje ?? null;
  usoPrivado.value = ruta?.usoPrivado ?? false;
  limpieza.value = ruta?.limpieza ?? false;
  hombreCaido.value = ruta?.hombreCaido ?? false;
  hombreCaidoId.value = ruta?.hombreCaidoId ?? null;
  observaciones.value = ruta?.observaciones ?? '';
  consumos.value = [];
  litrosTotal.value = null;
  consumoDialogVisible.value = false;
  consumoSeleccionado.value = null;
  consumosChanged.value = false;
  serverErrors.value = {};
  bannerMessage.value = null;
  const dispositivo = ruta?.dispositivoHombreCaido;
  selectedDispositivo.value = dispositivo
    ? { label: dispositivo.nombre, value: dispositivo.id }
    : null;
  dispositivoOptions.value = selectedDispositivo.value ? [selectedDispositivo.value] : [];
  formRef.value?.resetValidation();
}

// Alta: lectura de inicio = lectura final de la última ruta terminada, o los kms/horas
// iniciales del vehículo según su tipo. Es una ayuda editable: si falla o el usuario ya
// escribió algo, se ignora.
async function prefillKmsHorasInicio(seq: number) {
  try {
    const ultima = await rutasStore.fetchUltimaRutaTerminada(props.elemInventarioId);
    let lectura = ultima?.kmsHorasFinal ?? null;
    if (lectura == null) {
      const detail = await elemsStore.fetchElem(props.elemInventarioId);
      const vehiculo = detail.form.vehiculo;
      lectura = (esHoras.value ? vehiculo?.horasIniciales : vehiculo?.kmsIniciales) ?? null;
    }
    if (seq !== openSeq || kmsHorasInicio.value !== null || lectura == null) return;
    kmsHorasInicio.value = lectura;
  } catch {
    // Sin precarga: el campo queda vacío.
  }
}

// Edición: el detalle trae los repostajes (solo lectura).
async function loadDetalle(seq: number, id: number) {
  try {
    const detalle = await rutasStore.fetchRuta(id);
    if (seq !== openSeq) return;
    consumos.value = detalle.consumos;
    litrosTotal.value = detalle.litrosTotal;
  } catch {
    // Los repostajes son informativos: si fallan, el bloque simplemente no se muestra.
  }
}

async function loadConductores(seq: number) {
  loadingConductores.value = true;
  try {
    const users = await usersStore.fetchUsersSelector();
    if (seq !== openSeq) return;
    allConductores.value = users;
    conductorOptions.value = users.map((u) => ({ label: u.name, value: u.id }));
  } catch (error) {
    if (seq !== openSeq) return;
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('inventarioRutas.form.conductoresError')),
    });
  } finally {
    if (seq === openSeq) loadingConductores.value = false;
  }
}

watch(visible, (isVisible) => {
  if (!isVisible) return;
  const seq = ++openSeq;
  resetForm();
  void loadConductores(seq);
  if (props.ruta) void loadDetalle(seq, props.ruta.id);
  else void prefillKmsHorasInicio(seq);
});

function onFilterConductores(val: string, update: (fn: () => void) => void) {
  update(() => {
    const needle = val.trim().toLowerCase();
    conductorOptions.value = allConductores.value
      .filter((u) => u.name.toLowerCase().includes(needle))
      .map((u) => ({ label: u.name, value: u.id }));
  });
}

function onFilterDispositivos(val: string, update: (fn: () => void) => void, abort: () => void) {
  const text = val.trim();
  if (text.length < 2) {
    update(() => {
      dispositivoOptions.value = selectedDispositivo.value ? [selectedDispositivo.value] : [];
    });
    return;
  }
  searchingDispositivos.value = true;
  elemsStore
    .searchElemsByNombre(text)
    .then((results) => {
      update(() => {
        const found = results.map((r) => ({
          label: r.referencia ? `${r.nombre} (${r.referencia})` : r.nombre,
          value: r.id,
        }));
        const selected = selectedDispositivo.value;
        dispositivoOptions.value =
          selected && !found.some((o) => o.value === selected.value) ? [selected, ...found] : found;
      });
    })
    .catch(() => abort())
    .finally(() => {
      searchingDispositivos.value = false;
    });
}

// Recuerda la opción elegida para que siga disponible tras una nueva búsqueda.
watch(hombreCaidoId, (id) => {
  selectedDispositivo.value = dispositivoOptions.value.find((o) => o.value === id) ?? null;
});

function onHombreCaidoToggle(checked: boolean) {
  if (!checked) {
    hombreCaidoId.value = null;
    selectedDispositivo.value = null;
  }
  clearServerError('hombreCaido');
  clearServerError('hombreCaidoId');
}

function clearServerError(field: string) {
  if (serverErrors.value[field]) {
    const rest = { ...serverErrors.value };
    delete rest[field];
    serverErrors.value = rest;
  }
}

function snakeToCamel(text: string) {
  return text.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
}

// Un 422 se muestra bajo el campo reconocido o, si no, en el banner del diálogo.
// Devuelve true si se gestionó como 422.
function applyServerErrors(error: unknown): boolean {
  if (!(error instanceof AxiosError) || error.response?.status !== 422) return false;
  const data = error.response.data as
    { message?: string; errors?: Record<string, string[]> | null } | undefined;
  const mapped: Record<string, string> = {};
  const unmapped: string[] = [];
  for (const [key, messages] of Object.entries(data?.errors ?? {})) {
    const message = messages?.[0];
    if (!message) continue;
    const field = snakeToCamel(key);
    if (FIELD_KEYS.has(field)) mapped[field] = message;
    else unmapped.push(message);
  }
  serverErrors.value = mapped;
  if (unmapped.length > 0) bannerMessage.value = unmapped.join(' ');
  else if (Object.keys(mapped).length === 0) {
    bannerMessage.value = data?.message || t('inventarioRutas.form.saveError');
  }
  return true;
}

function openConsumoDialog(consumo: RutaConsumo) {
  consumoSeleccionado.value = consumo;
  consumoDialogVisible.value = true;
}

// Tras guardar un repostaje se refresca la lista y el total sin cerrar el diálogo de la ruta.
async function onConsumoSaved() {
  consumosChanged.value = true;
  if (props.ruta) await loadDetalle(openSeq, props.ruta.id);
}

function onHide() {
  saving.value = false;
  // La columna «Litros» del listado depende de `litros_total`: recargar si hubo cambios.
  if (consumosChanged.value) {
    consumosChanged.value = false;
    emit('saved');
  }
}

async function onSubmit() {
  bannerMessage.value = null;
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  const form: RutaForm = {
    conductorId: conductorId.value,
    fechaInicio: fromDateTimeInput(fechaInicio.value ?? ''),
    fechaFinal: fechaFinal.value ? fromDateTimeInput(fechaFinal.value) : null,
    lugarInicio: lugarInicio.value,
    lugarFinal: lugarFinal.value,
    kmsHorasInicio: toNumberOrNull(kmsHorasInicio.value),
    kmsHorasFinal: toNumberOrNull(kmsHorasFinal.value),
    peaje: toNumberOrNull(peaje.value),
    usoPrivado: usoPrivado.value,
    limpieza: limpieza.value,
    hombreCaido: hombreCaido.value,
    hombreCaidoId: hombreCaidoId.value,
    observaciones: observaciones.value,
  };

  saving.value = true;
  serverErrors.value = {};
  try {
    if (props.ruta) {
      await rutasStore.updateRuta(props.ruta.id, props.elemInventarioId, form);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('inventarioRutas.form.updated') });
    } else {
      await rutasStore.createRuta(props.elemInventarioId, form);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('inventarioRutas.form.created') });
    }
    consumosChanged.value = false;
    visible.value = false;
    emit('saved');
  } catch (error) {
    // Un 422 deja el diálogo abierto y conserva lo escrito.
    if (!applyServerErrors(error)) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioRutas.form.saveError')),
      });
    }
  } finally {
    saving.value = false;
  }
}
</script>
