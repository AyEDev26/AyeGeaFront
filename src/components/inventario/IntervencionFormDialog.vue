<template>
  <q-dialog v-model="visible" persistent @hide="onHide">
    <GlassCard style="width: 100%; min-width: 320px; max-width: 640px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 text-teal-10 font-outfit">
          {{
            isEditMode
              ? t('inventarioIntervenciones.form.editTitle')
              : t('inventarioIntervenciones.form.createTitle')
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
            v-model="programacionId"
            outlined
            dense
            clearable
            emit-value
            map-options
            class="elegant-input"
            :label="t('inventarioIntervenciones.form.programacionLabel')"
            :options="programacionOptions"
            :loading="loadingProgramaciones"
            :disable="!!props.programacion"
            :error="!!serverErrors.programacionId"
            :error-message="serverErrors.programacionId"
            @update:model-value="onProgramacionChange"
          />

          <q-select
            v-model="tipoTareaId"
            outlined
            dense
            use-input
            emit-value
            map-options
            input-debounce="300"
            class="elegant-input"
            :label="t('inventarioIntervenciones.form.tipoTareaLabel')"
            :options="tipoOptions"
            :loading="searchingTipos"
            :disable="tipoLocked"
            :rules="tipoRules"
            :error="!!serverErrors.tipoTareaId"
            :error-message="serverErrors.tipoTareaId"
            lazy-rules
            @filter="onFilterTipos"
            @update:model-value="onTipoChange"
          />

          <q-input
            v-model="fecha"
            outlined
            dense
            type="datetime-local"
            stack-label
            class="elegant-input"
            :label="t('inventarioIntervenciones.form.fechaLabel')"
            :max="maxFecha"
            :rules="fechaRules"
            :error="!!serverErrors.fecha"
            :error-message="serverErrors.fecha"
            lazy-rules
            @update:model-value="clearServerError('fecha')"
          />

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="km"
                outlined
                dense
                clearable
                type="number"
                min="0"
                class="elegant-input"
                :label="t('inventarioIntervenciones.form.kmLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.km"
                :error-message="serverErrors.km"
                lazy-rules
                @update:model-value="clearServerError('km')"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="horas"
                outlined
                dense
                clearable
                type="number"
                min="0"
                step="any"
                class="elegant-input"
                :label="t('inventarioIntervenciones.form.horasLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.horas"
                :error-message="serverErrors.horas"
                lazy-rules
                @update:model-value="clearServerError('horas')"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model.number="coste"
                outlined
                dense
                clearable
                type="number"
                min="0"
                step="any"
                class="elegant-input"
                :label="t('inventarioIntervenciones.form.costeLabel')"
                :rules="nonNegativeRules"
                :error="!!serverErrors.coste"
                :error-message="serverErrors.coste"
                lazy-rules
                @update:model-value="clearServerError('coste')"
              />
            </div>
          </div>

          <div v-if="showItvFields" class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-select
                v-model="resultadoId"
                outlined
                dense
                emit-value
                map-options
                class="elegant-input"
                :label="t('inventarioIntervenciones.form.resultadoLabel')"
                :options="resultadoOptions"
                :rules="resultadoRules"
                :error="!!serverErrors.resultadoId"
                :error-message="serverErrors.resultadoId"
                lazy-rules
                @update:model-value="clearServerError('resultadoId')"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="validaHasta"
                outlined
                dense
                clearable
                type="date"
                stack-label
                class="elegant-input"
                :label="t('inventarioIntervenciones.form.validaHastaLabel')"
                :error="!!serverErrors.validaHasta"
                :error-message="serverErrors.validaHasta"
                @update:model-value="clearServerError('validaHasta')"
              />
            </div>
          </div>

          <q-input
            v-model="notas"
            outlined
            dense
            autogrow
            type="textarea"
            class="elegant-input"
            :label="t('inventarioIntervenciones.form.notasLabel')"
            :error="!!serverErrors.notas"
            :error-message="serverErrors.notas"
            @update:model-value="clearServerError('notas')"
          />
        </q-form>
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
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AxiosError } from 'axios';
import { useQuasar, type QForm } from 'quasar';
import { useI18n } from 'vue-i18n';
import {
  INTERVENCION_RESULTADO,
  useMantenimientoIntervencionesStore,
  type Intervencion,
  type IntervencionForm,
  type IntervencionResultadoId,
} from '@/stores/mantenimientoIntervenciones';
import {
  TIPO_TAREA_ITV_CODIGO,
  useMantenimientoProgramacionesStore,
  type Programacion,
} from '@/stores/mantenimientoProgramaciones';
import { useMantenimientoTiposTareaStore } from '@/stores/mantenimientoTiposTarea';
import { getApiErrorMessage } from '@/utils/api-error';
import { fromDateTimeInput, nowLocalDateTime, toDateTimeInput } from '@/utils/date';
import GlassCard from '@/components/common/GlassCard.vue';

interface TipoOption {
  label: string;
  value: number;
  codigo: string;
}

interface ProgramacionOption {
  label: string;
  value: number;
  programacion: Programacion | null;
}

const props = defineProps<{
  elemInventarioId: number;
  esVehiculo: boolean;
  intervencion: Intervencion | null;
  // «Registrar intervención» desde una programación: queda precargada y bloqueada.
  programacion?: Programacion | null;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const visible = defineModel<boolean>({ required: true });

const $q = useQuasar();
const { t, locale } = useI18n();
const intervencionesStore = useMantenimientoIntervencionesStore();
const programacionesStore = useMantenimientoProgramacionesStore();
const tiposStore = useMantenimientoTiposTareaStore();

const isEditMode = computed(() => props.intervencion !== null);

const FIELD_KEYS = new Set([
  'programacionId',
  'tipoTareaId',
  'fecha',
  'km',
  'horas',
  'coste',
  'resultadoId',
  'validaHasta',
  'notas',
]);

const formRef = ref<QForm | null>(null);
const programacionId = ref<number | null>(null);
const tipoTareaId = ref<number | null>(null);
const fecha = ref<string | null>(null);
const km = ref<number | string | null>(null);
const horas = ref<number | string | null>(null);
const coste = ref<number | string | null>(null);
const resultadoId = ref<IntervencionResultadoId | null>(null);
const validaHasta = ref<string | null>(null);
const notas = ref('');
const saving = ref(false);
const serverErrors = ref<Record<string, string>>({});
const bannerMessage = ref<string | null>(null);

// Máximo del campo de fecha (la validación en cliente impide fechas futuras).
const maxFecha = ref(nowLocalDateTime());

// Programaciones activas del elemento.
const programacionOptions = ref<ProgramacionOption[]>([]);
const loadingProgramaciones = ref(false);

// Selector remoto de tipo de tarea. En maquinaria no se ofrece el tipo ITV.
const tipoOptions = ref<TipoOption[]>([]);
const selectedTipo = ref<TipoOption | null>(null);
const searchingTipos = ref(false);

// Una respuesta tardía de la apertura anterior no debe pisar el formulario actual.
let openSeq = 0;

const selectedProgramacion = computed(
  () =>
    programacionOptions.value.find((o) => o.value === programacionId.value)?.programacion ?? null,
);

// Con programación elegida, el tipo de tarea es el de la programación y se bloquea.
const tipoLocked = computed(
  () => programacionId.value != null && selectedProgramacion.value?.tipoTareaId != null,
);

// Resultado y «válida hasta» solo en una ITV de un vehículo.
const showItvFields = computed(
  () => props.esVehiculo && selectedTipo.value?.codigo.toUpperCase() === TIPO_TAREA_ITV_CODIGO,
);

const resultadoOptions = computed<{ label: string; value: IntervencionResultadoId }[]>(() => [
  {
    label: t('inventarioIntervenciones.resultado.favorable'),
    value: INTERVENCION_RESULTADO.FAVORABLE,
  },
  {
    label: t('inventarioIntervenciones.resultado.desfavorable'),
    value: INTERVENCION_RESULTADO.DESFAVORABLE,
  },
]);

const tipoRules = [
  (val: number | null) => val != null || t('inventarioIntervenciones.form.tipoTareaRequired'),
];
const fechaRules = [
  (val: string | null) => !!val || t('inventarioIntervenciones.form.fechaRequired'),
  (val: string | null) =>
    !val || new Date(val).getTime() <= Date.now() || t('inventarioIntervenciones.form.fechaFuture'),
];
const resultadoRules = [
  (val: number | null) => val != null || t('inventarioIntervenciones.form.resultadoRequired'),
];
const nonNegativeRules = [
  (val: number | string | null) =>
    val === null ||
    val === '' ||
    Number(val) >= 0 ||
    t('inventarioIntervenciones.form.nonNegative'),
];

// `clearable` deja el campo en null o en '' según el navegador.
function toNumberOrNull(value: number | string | null): number | null {
  return value === null || value === '' ? null : Number(value);
}

function formatDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value.length === 10 ? `${value}T00:00` : value.replace(' ', 'T'));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(locale.value, { dateStyle: 'short' });
}

function programacionLabel(p: Programacion): string {
  const nombre = p.tipoTarea?.nombre ?? p.descripcion ?? `#${p.id}`;
  const proxima = p.proximaFecha ? ` · ${formatDate(p.proximaFecha)}` : '';
  return `${nombre} (${t(`inventarioProgramaciones.origen.${p.origen}`)})${proxima}`;
}

function toProgramacionOption(p: Programacion): ProgramacionOption {
  return { label: programacionLabel(p), value: p.id, programacion: p };
}

function toTipoOption(tipo: { id: number; codigo: string; nombre: string }): TipoOption {
  return { label: tipo.nombre, value: tipo.id, codigo: tipo.codigo };
}

function resetForm() {
  const i = props.intervencion;
  const pre = props.programacion ?? null;
  maxFecha.value = nowLocalDateTime();
  programacionId.value = i ? i.programacionId : (pre?.id ?? null);
  tipoTareaId.value = i ? i.tipoTareaId : (pre?.tipoTareaId ?? null);
  fecha.value = i ? toDateTimeInput(i.fecha) : maxFecha.value;
  km.value = i?.km ?? null;
  horas.value = i?.horas != null ? Number(i.horas) : null;
  coste.value = i?.coste != null ? Number(i.coste) : null;
  resultadoId.value = i?.resultadoId ?? null;
  validaHasta.value = i?.validaHasta ?? null;
  notas.value = i?.notas ?? '';
  serverErrors.value = {};
  bannerMessage.value = null;

  const tipo = i ? i.tipoTarea : (pre?.tipoTarea ?? null);
  selectedTipo.value = tipo ? toTipoOption(tipo) : null;
  tipoOptions.value = selectedTipo.value ? [selectedTipo.value] : [];

  // Hasta que cargue el listado, la programación actual (si la hay) ya es seleccionable.
  if (pre) programacionOptions.value = [toProgramacionOption(pre)];
  else if (i?.programacion) {
    programacionOptions.value = [
      {
        label: `#${i.programacion.id} (${t(`inventarioProgramaciones.origen.${i.programacion.origen}`)})`,
        value: i.programacion.id,
        programacion: null,
      },
    ];
  } else programacionOptions.value = [];
  formRef.value?.resetValidation();
}

async function loadProgramaciones(seq: number) {
  loadingProgramaciones.value = true;
  try {
    const activas = await programacionesStore.fetchProgramacionesActivas(props.elemInventarioId);
    if (seq !== openSeq) return;
    const loaded = activas.map(toProgramacionOption);
    // Se conserva la programación ya seleccionada aunque no figure entre las activas.
    const current = programacionOptions.value.find((o) => !loaded.some((l) => l.value === o.value));
    programacionOptions.value = current ? [current, ...loaded] : loaded;
  } catch (error) {
    if (seq !== openSeq) return;
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: getApiErrorMessage(error, t('inventarioIntervenciones.form.programacionesError')),
    });
  } finally {
    if (seq === openSeq) loadingProgramaciones.value = false;
  }
}

watch(visible, (isVisible) => {
  if (!isVisible) return;
  const seq = ++openSeq;
  resetForm();
  void loadProgramaciones(seq);
});

// Al elegir una programación, el tipo de tarea pasa a ser el suyo (y queda bloqueado).
function onProgramacionChange(id: number | null) {
  clearServerError('programacionId');
  const programacion = programacionOptions.value.find((o) => o.value === id)?.programacion;
  if (programacion?.tipoTareaId != null && programacion.tipoTarea) {
    const option = toTipoOption(programacion.tipoTarea);
    selectedTipo.value = option;
    tipoOptions.value = [option];
    tipoTareaId.value = option.value;
    clearServerError('tipoTareaId');
  }
}

function onFilterTipos(val: string, update: (fn: () => void) => void, abort: () => void) {
  searchingTipos.value = true;
  tiposStore
    .searchTiposTareaActivos(val)
    .then((results) => {
      update(() => {
        const found = results
          .filter((r) => props.esVehiculo || r.codigo.toUpperCase() !== TIPO_TAREA_ITV_CODIGO)
          .map(toTipoOption);
        const selected = selectedTipo.value;
        tipoOptions.value =
          selected && !found.some((o) => o.value === selected.value) ? [selected, ...found] : found;
      });
    })
    .catch((error: unknown) => {
      abort();
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioIntervenciones.form.tiposError')),
      });
    })
    .finally(() => {
      searchingTipos.value = false;
    });
}

// Recuerda la opción elegida (y su código, para decidir si es ITV).
function onTipoChange(id: number | null) {
  selectedTipo.value = tipoOptions.value.find((o) => o.value === id) ?? null;
  clearServerError('tipoTareaId');
}

// Si el tipo deja de ser ITV, resultado y «válida hasta» ya no aplican.
watch(showItvFields, (show) => {
  if (!show) {
    resultadoId.value = null;
    validaHasta.value = null;
  }
});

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
    bannerMessage.value = data?.message || t('inventarioIntervenciones.form.saveError');
  }
  return true;
}

function onHide() {
  saving.value = false;
}

async function onSubmit() {
  bannerMessage.value = null;
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  const form: IntervencionForm = {
    programacionId: programacionId.value,
    tipoTareaId: tipoTareaId.value,
    fecha: fromDateTimeInput(fecha.value ?? ''),
    km: toNumberOrNull(km.value),
    horas: toNumberOrNull(horas.value),
    coste: toNumberOrNull(coste.value),
    resultadoId: showItvFields.value ? resultadoId.value : null,
    validaHasta: showItvFields.value ? validaHasta.value || null : null,
    notas: notas.value,
  };

  saving.value = true;
  serverErrors.value = {};
  try {
    if (props.intervencion) {
      await intervencionesStore.updateIntervencion(props.intervencion.id, form);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('inventarioIntervenciones.form.updated'),
      });
    } else {
      await intervencionesStore.createIntervencion(props.elemInventarioId, form);
      $q.notify({
        type: 'positive',
        color: 'teal-9',
        message: t('inventarioIntervenciones.form.created'),
      });
    }
    visible.value = false;
    emit('saved');
  } catch (error) {
    // Un 422 deja el diálogo abierto y conserva lo escrito.
    if (!applyServerErrors(error)) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventarioIntervenciones.form.saveError')),
      });
    }
  } finally {
    saving.value = false;
  }
}
</script>
