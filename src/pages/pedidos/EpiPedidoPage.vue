<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="pedido-header q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ pageTitle }}
        </div>
        <q-chip
          v-if="pedido"
          square
          class="q-ma-none text-weight-medium"
          :color="estadoPedidoColor(pedido.estado.id)"
          text-color="white"
        >
          {{ pedido.estado.nombre }}
        </q-chip>
        <q-space />
        <div v-if="pedido && !loading" class="pedido-header__actions">
          <div v-if="showReceive">
            <q-btn
              unelevated
              no-caps
              color="primary"
              icon="inventory"
              class="elegant-btn"
              :label="t('episPedidos.actions.receive')"
              :disable="dirty || saving"
              @click="openRecepcion('recibir')"
            />
            <q-tooltip v-if="dirty">{{ t('episPedidos.recepcion.saveFirst') }}</q-tooltip>
          </div>
          <div v-if="showUndoReceive">
            <q-btn
              outline
              no-caps
              color="orange-9"
              icon="undo"
              class="elegant-btn"
              :label="t('episPedidos.actions.undoReceive')"
              :disable="dirty || saving"
              @click="openRecepcion('deshacer')"
            />
            <q-tooltip v-if="dirty">{{ t('episPedidos.deshacer.saveFirst') }}</q-tooltip>
          </div>
          <div>
            <q-btn
              outline
              no-caps
              color="teal-9"
              icon="picture_as_pdf"
              class="elegant-btn"
              :label="t('episPedidos.pdf.button')"
              :loading="generatingPdf"
              :disable="dirty || saving"
              @click="onGeneratePdf"
            />
            <q-tooltip v-if="dirty">{{ t('episPedidos.pdf.saveFirst') }}</q-tooltip>
          </div>
          <div v-if="showCancel">
            <q-btn
              outline
              no-caps
              color="orange-9"
              icon="block"
              class="elegant-btn"
              :label="t('episPedidos.actions.cancel')"
              :disable="dirty || saving"
              @click="cancelVisible = true"
            />
            <q-tooltip v-if="dirty">{{ t('episPedidos.saveFirst') }}</q-tooltip>
          </div>
          <q-btn
            v-if="showDelete"
            outline
            no-caps
            color="negative"
            icon="delete"
            class="elegant-btn"
            :label="t('episPedidos.actions.delete')"
            :disable="saving"
            @click="confirmDelete(pedido)"
          />
        </div>
      </div>

      <div v-if="loading" class="row flex-center q-pa-xl">
        <q-spinner color="teal-9" size="40px" />
      </div>

      <div v-else-if="errorMessage" class="column items-center q-gutter-y-sm q-py-md">
        <div class="text-red-9 text-center">{{ errorMessage }}</div>
        <q-btn
          flat
          no-caps
          color="primary"
          icon="refresh"
          :label="t('episPedidos.retry')"
          @click="load"
        />
      </div>

      <q-form v-else-if="editable" class="q-gutter-y-md" greedy @submit.prevent="onSubmit">
        <q-banner v-if="bannerMessage" rounded class="bg-red-1 text-red-9" role="alert">
          {{ bannerMessage }}
        </q-banner>

        <div class="row q-col-gutter-sm">
          <template v-if="pedido">
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="pedido.codigo"
                readonly
                outlined
                dense
                stack-label
                class="elegant-input q-pb-md"
                :label="t('episPedidos.fields.codigo')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="pedido.creadoPor?.name ?? EMPTY"
                readonly
                outlined
                dense
                stack-label
                class="elegant-input q-pb-md"
                :label="t('episPedidos.fields.creadoPor')"
              />
            </div>
            <div class="col-12 col-md-6 gt-sm" />
          </template>
          <div class="col-12 col-md-6">
            <q-select
              :model-value="selectedProveedor"
              outlined
              dense
              use-input
              hide-selected
              fill-input
              input-debounce="0"
              option-value="id"
              option-label="nombre"
              class="elegant-input"
              :options="proveedorSelect.shown.value"
              :label="`${t('episPedidos.fields.proveedor')} *`"
              :rules="[requiredRule]"
              lazy-rules
              :error="!!serverErrors.proveedorId || undefined"
              :error-message="serverErrors.proveedorId"
              @filter="proveedorSelect.onFilter"
              @update:model-value="
                form.proveedorId = $event?.id ?? null;
                clearServerError('proveedorId');
              "
            />
          </div>
          <div class="col-12 col-md-6">
            <q-select
              :model-value="selectedAlmacen"
              outlined
              dense
              use-input
              hide-selected
              fill-input
              input-debounce="0"
              option-value="id"
              option-label="nombre"
              class="elegant-input"
              :options="almacenSelect.shown.value"
              :label="`${t('episPedidos.fields.almacen')} *`"
              :rules="[requiredRule]"
              lazy-rules
              :error="!!serverErrors.almacenId || undefined"
              :error-message="serverErrors.almacenId"
              @filter="almacenSelect.onFilter"
              @update:model-value="
                form.almacenId = $event?.id ?? null;
                clearServerError('almacenId');
              "
            />
          </div>
          <div class="col-12 col-sm-4 col-md-3">
            <q-input
              v-model="form.fecha"
              outlined
              dense
              stack-label
              type="date"
              class="elegant-input"
              :label="`${t('episPedidos.fields.fecha')} *`"
              :rules="[requiredRule]"
              lazy-rules
              :error="!!serverErrors.fecha || undefined"
              :error-message="serverErrors.fecha"
              @update:model-value="clearServerError('fecha')"
            />
          </div>
          <div class="col-12 col-sm-4 col-md-3">
            <q-input
              v-model="form.fechaPrevista"
              outlined
              dense
              clearable
              stack-label
              type="date"
              class="elegant-input"
              :min="form.fecha"
              :label="t('episPedidos.fields.fechaPrevista')"
              :rules="[fechaPrevistaRule]"
              :error="!!serverErrors.fechaPrevista || undefined"
              :error-message="serverErrors.fechaPrevista"
              @update:model-value="clearServerError('fechaPrevista')"
            />
          </div>
          <div class="col-12 col-sm-4 col-md-3">
            <q-input
              v-model="form.referenciaProveedor"
              outlined
              dense
              maxlength="100"
              class="elegant-input"
              :label="t('episPedidos.fields.referenciaProveedor')"
              :error="!!serverErrors.referenciaProveedor || undefined"
              :error-message="serverErrors.referenciaProveedor"
              @update:model-value="clearServerError('referenciaProveedor')"
            />
          </div>
          <div class="col-12">
            <q-input
              v-model="form.descripcion"
              outlined
              dense
              maxlength="255"
              class="elegant-input"
              :label="t('episPedidos.fields.descripcion')"
              :error="!!serverErrors.descripcion || undefined"
              :error-message="serverErrors.descripcion"
              @update:model-value="clearServerError('descripcion')"
            />
          </div>
          <div class="col-12">
            <q-input
              v-model="form.observaciones"
              outlined
              dense
              autogrow
              class="elegant-input"
              :label="t('episPedidos.fields.observaciones')"
              :error="!!serverErrors.observaciones || undefined"
              :error-message="serverErrors.observaciones"
              @update:model-value="clearServerError('observaciones')"
            />
          </div>
        </div>

        <div class="text-subtitle1 text-weight-bold text-teal-10 font-outfit">
          {{ t('episPedidos.lineas.title') }}
        </div>
        <EpiPedidoLineas
          v-model="lineas"
          editable
          :epis="epis"
          :guardadas="pedido?.lineas ?? []"
          :errors="lineaErrors"
          @add="addLinea"
          @clear-error="clearLineaError"
        />

        <div class="row justify-end q-gutter-x-sm">
          <q-btn
            flat
            no-caps
            color="grey-7"
            :label="isNew ? t('common.cancel') : t('episPedidos.back')"
            :disable="saving"
            to="/pedidos-epis"
          />
          <q-btn
            unelevated
            no-caps
            color="primary"
            class="elegant-btn px-lg"
            type="submit"
            :label="t('common.save')"
            :loading="saving"
          />
        </div>
      </q-form>

      <div v-else-if="pedido" class="q-gutter-y-md">
        <q-banner v-if="pedido.fechaCancelacion" rounded class="bg-grey-3 text-grey-9">
          <template #avatar>
            <q-icon name="block" color="grey-7" />
          </template>
          <div class="text-weight-bold">
            {{
              t('episPedidos.cancelado', {
                fecha: formatDateTime(pedido.fechaCancelacion, locale),
              })
            }}
          </div>
          <div v-if="pedido.motivoCancelacion">
            {{ t('episPedidos.motivo', { motivo: pedido.motivoCancelacion }) }}
          </div>
        </q-banner>

        <div class="row q-col-gutter-sm">
          <div v-for="field in fields" :key="field.key" :class="field.class">
            <q-input
              :model-value="field.value"
              readonly
              outlined
              dense
              stack-label
              :autogrow="field.key === 'observaciones'"
              class="elegant-input"
              :label="t(`episPedidos.fields.${field.key}`)"
            />
          </div>
        </div>

        <div class="text-subtitle1 text-weight-bold text-teal-10 font-outfit">
          {{ t('episPedidos.lineas.title') }}
        </div>
        <EpiPedidoLineas :lineas="pedido.lineas" :total="pedido.total" />
      </div>
      <EpiPedidoCancelarDialog v-model="cancelVisible" :pedido="pedido" @cancelled="load" />
      <EpiPedidoRecepcionDialog
        v-model="recepcionVisible"
        :pedido="pedido"
        :mode="recepcionMode"
        @done="load"
      />
    </GlassCard>
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { AxiosError } from 'axios';
import { useI18n } from 'vue-i18n';
import {
  pedidoToForm,
  useEpisPedidosStore,
  type EpiPedido,
  type EpiPedidoForm,
} from '@/stores/episPedidos';
import { useAuthStore } from '@/stores/auth';
import { useProveedoresStore } from '@/stores/proveedores';
import { useAlmacenesStore } from '@/stores/almacenes';
import { useElemsInventarioStore } from '@/stores/elemsInventario';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDate, formatDateTime, todayLocal } from '@/utils/date';
import { estadoPedidoColor, lineaRecibida, pedidoAnulable } from '@/utils/epi-pedido-presentacion';
import { useEpiPedidoEliminar } from '@/composables/useEpiPedidoEliminar';
import EpiPedidoCancelarDialog from '@/components/pedidos/EpiPedidoCancelarDialog.vue';
import EpiPedidoRecepcionDialog from '@/components/pedidos/EpiPedidoRecepcionDialog.vue';
import { generateEpiPedidoPdf } from '@/utils/epi-pedido-pdf';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';
import EpiPedidoLineas, {
  type EpiOption,
  type LineaErrors,
  type LineaForm,
} from '@/components/pedidos/EpiPedidoLineas.vue';

const EMPTY = '—';

const $q = useQuasar();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const { t, locale } = useI18n();
const pedidosStore = useEpisPedidosStore();
const proveedoresStore = useProveedoresStore();
const almacenesStore = useAlmacenesStore();
const elemsStore = useElemsInventarioStore();

// Sin :id es el alta.
const pedidoId = computed(() => {
  const raw = route.params.id;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(id) && id > 0 ? id : null;
});

const pedido = ref<EpiPedido | null>(null);
const loading = ref(false);
const errorMessage = ref<string | null>(null);
let requestSeq = 0;

const isNew = computed(() => route.path === '/pedidos-epis/nuevo');

const pageTitle = computed(() => {
  if (isNew.value) return t('episPedidos.newTitle');
  return pedido.value ? t('episPedidos.pageTitle', { codigo: pedido.value.codigo }) : '';
});

// Editable: el alta, o un pedido que la API marca como editable y con permiso.
const editable = computed(
  () => isNew.value || (!!pedido.value?.editable && auth.hasPermission('epis_pedidos.editar')),
);

// --- Formulario ---------------------------------------------------------------

type HeaderForm = Omit<EpiPedidoForm, 'lineas'>;

function emptyForm(): HeaderForm {
  return {
    referenciaProveedor: '',
    descripcion: '',
    fecha: todayLocal(),
    fechaPrevista: null,
    proveedorId: null,
    almacenId: null,
    observaciones: '',
  };
}

let nextKey = 0;

function emptyLinea(): LineaForm {
  return { key: ++nextKey, epiId: null, cantidad: null, precioUnitario: null };
}

const form = ref<HeaderForm>(emptyForm());
const lineas = ref<LineaForm[]>([]);
const saving = ref(false);
const serverErrors = ref<Partial<Record<keyof HeaderForm, string>>>({});
const lineaErrors = ref<Record<number, LineaErrors>>({});
const bannerMessage = ref<string | null>(null);

// Lo que se enviaría, normalizado: sirve para saber si hay cambios sin guardar.
function serialize(): string {
  const f = form.value;
  return JSON.stringify([
    f.referenciaProveedor?.trim() || null,
    f.descripcion?.trim() || null,
    f.fecha || null,
    f.fechaPrevista || null,
    f.proveedorId,
    f.almacenId,
    f.observaciones?.trim() || null,
    lineas.value.map((l) => [l.id ?? null, l.epiId, l.cantidad, l.precioUnitario]),
  ]);
}

const snapshot = ref('');
const dirty = computed(() => editable.value && !!snapshot.value && serialize() !== snapshot.value);

function fillForm(header: HeaderForm, rows: LineaForm[]) {
  form.value = header;
  lineas.value = rows;
  serverErrors.value = {};
  lineaErrors.value = {};
  bannerMessage.value = null;
  snapshot.value = serialize();
}

function resetForm() {
  fillForm(emptyForm(), [emptyLinea()]);
}

function fillFromPedido(value: EpiPedido) {
  const { lineas: rows, ...header } = pedidoToForm(value);
  fillForm(
    header,
    rows.map((row) => ({ ...row, key: ++nextKey })),
  );
}

function addLinea() {
  lineas.value = [...lineas.value, emptyLinea()];
}

const requiredRule = (v: unknown) =>
  (v !== null && v !== undefined && v !== '') || t('common.requiredField');

const fechaPrevistaRule = (v: string | null) =>
  !v || !form.value.fecha || v >= form.value.fecha || t('episPedidos.validation.fechaPrevista');

function clearServerError(field: keyof HeaderForm) {
  delete serverErrors.value[field];
}

function clearLineaError(key: number, field: keyof LineaErrors) {
  delete lineaErrors.value[key]?.[field];
}

const HEADER_FIELDS: Record<string, keyof HeaderForm> = {
  referencia_proveedor: 'referenciaProveedor',
  descripcion: 'descripcion',
  fecha: 'fecha',
  fecha_prevista: 'fechaPrevista',
  proveedor_id: 'proveedorId',
  almacen_id: 'almacenId',
  observaciones: 'observaciones',
};

const LINEA_FIELDS: Record<string, keyof LineaErrors> = {
  elem_inventario_id: 'epiId',
  cantidad: 'cantidad',
  precio_unitario: 'precioUnitario',
};

// Un 422 se muestra bajo su campo o en su línea (`lineas.N.campo`); lo demás, en el aviso
// superior. Lo escrito se conserva siempre.
function applyServerErrors(error: unknown) {
  const data =
    error instanceof AxiosError && error.response?.status === 422
      ? (error.response.data as { errors?: Record<string, string[]> | null } | undefined)
      : undefined;
  const header: Partial<Record<keyof HeaderForm, string>> = {};
  const porLinea: Record<number, LineaErrors> = {};
  const otros: string[] = [];
  for (const [key, messages] of Object.entries(data?.errors ?? {})) {
    const message = messages?.[0];
    if (!message) continue;
    const match = /^lineas\.(\d+)\.(\w+)$/.exec(key);
    const linea = match ? lineas.value[Number(match[1])] : undefined;
    const lineaField = match ? LINEA_FIELDS[match[2]!] : undefined;
    const headerField = HEADER_FIELDS[key];
    if (linea && lineaField) {
      porLinea[linea.key] = { ...porLinea[linea.key], [lineaField]: message };
    } else if (headerField) {
      header[headerField] = message;
    } else {
      otros.push(message);
    }
  }
  serverErrors.value = header;
  lineaErrors.value = porLinea;
  const sinCampo = !Object.keys(header).length && !Object.keys(porLinea).length;
  if (otros.length) bannerMessage.value = otros.join(' ');
  else if (sinCampo) {
    bannerMessage.value = getApiErrorMessage(error, t('episPedidos.saveError'));
  }
}

async function onSubmit() {
  serverErrors.value = {};
  lineaErrors.value = {};
  bannerMessage.value = null;
  if (!lineas.value.length) {
    bannerMessage.value = t('episPedidos.validation.sinLineas');
    return;
  }
  saving.value = true;
  const payload = { ...form.value, lineas: lineas.value };
  const id = pedidoId.value;
  try {
    if (id === null) {
      const created = await pedidosStore.createPedido(payload);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('episPedidos.created') });
      snapshot.value = serialize();
      // La página pasa a mostrar el pedido creado, con su número y creador.
      await router.replace(`/pedidos-epis/${created.id}`);
    } else {
      await pedidosStore.updatePedido(id, payload);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('episPedidos.updated') });
      snapshot.value = serialize();
      // Se recarga para tomar los ids de las líneas nuevas y lo calculado por la API.
      await load();
    }
  } catch (error) {
    applyServerErrors(error);
  } finally {
    saving.value = false;
  }
}

// --- PDF ----------------------------------------------------------------------

const generatingPdf = ref(false);

// Se genera con el pedido guardado; con cambios sin guardar el botón está desactivado.
async function onGeneratePdf() {
  if (!pedido.value) return;
  generatingPdf.value = true;
  const field = (key: string) => t(`episPedidos.fields.${key}`);
  const linea = (key: string) => t(`episPedidos.lineas.${key}`);
  try {
    await generateEpiPedidoPdf(
      pedido.value,
      {
        title: t('episPedidos.pdf.title'),
        estado: linea('estado'),
        fecha: field('fecha'),
        fechaPrevista: field('fechaPrevista'),
        referenciaProveedor: field('referenciaProveedor'),
        proveedor: field('proveedor'),
        almacen: field('almacen'),
        descripcion: field('descripcion'),
        observaciones: field('observaciones'),
        epi: linea('epi'),
        referencia: t('episPedidos.pdf.referencia'),
        cantidad: linea('cantidad'),
        precioUnitario: linea('precioUnitario'),
        importe: linea('importe'),
        total: linea('total'),
        recibida: linea('recibida'),
        cancelado: (fecha) => t('episPedidos.cancelado', { fecha }),
        motivo: (motivo) => t('episPedidos.motivo', { motivo }),
        generatedAt: (date) => t('inventario.pdf.generatedAt', { date }),
        footerPage: (page, pages) => t('inventario.pdf.footerPage', { page, pages }),
      },
      locale.value,
    );
  } catch {
    $q.notify({ type: 'negative', color: 'red-9', message: t('episPedidos.pdf.error') });
  } finally {
    generatingPdf.value = false;
  }
}

// --- Recepción ----------------------------------------------------------------

const recepcionVisible = ref(false);
const recepcionMode = ref<'recibir' | 'deshacer'>('recibir');

function openRecepcion(mode: 'recibir' | 'deshacer') {
  recepcionMode.value = mode;
  recepcionVisible.value = true;
}

// Pedido pendiente (estado 1) con alguna línea aún sin recibir.
const showReceive = computed(
  () =>
    pedido.value?.estado.id === 1 &&
    pedido.value.lineas.some((l) => !lineaRecibida(l)) &&
    auth.hasPermission('epis_pedidos.recibir'),
);

// Cualquier pedido con líneas recibidas, también en Recibido total.
const showUndoReceive = computed(
  () => !!pedido.value?.lineas.some(lineaRecibida) && auth.hasPermission('epis_pedidos.recibir'),
);

// --- Cancelar y eliminar ------------------------------------------------------

const cancelVisible = ref(false);

const showCancel = computed(
  () => !!pedido.value && pedidoAnulable(pedido.value) && auth.hasPermission('epis_pedidos.editar'),
);
const showDelete = computed(
  () =>
    !!pedido.value && pedidoAnulable(pedido.value) && auth.hasPermission('epis_pedidos.eliminar'),
);

const confirmDelete = useEpiPedidoEliminar(() => {
  // Lo que hubiera sin guardar ya no tiene pedido al que aplicarse.
  snapshot.value = '';
  void router.replace('/pedidos-epis');
});

// --- Cambios sin guardar ------------------------------------------------------

function confirmLeave(): boolean | Promise<boolean> {
  // Sin sesión (cierre de sesión o caducidad) no se retiene al usuario.
  if (!dirty.value || !auth.isAuthenticated) return true;
  return new Promise((resolve) => {
    $q.dialog({
      title: t('episPedidos.leave.title'),
      message: t('episPedidos.leave.message'),
      ok: { label: t('episPedidos.leave.ok'), color: 'negative', flat: true, noCaps: true },
      cancel: { label: t('episPedidos.leave.stay'), flat: true, noCaps: true },
      persistent: true,
    })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false));
  });
}

onBeforeRouteLeave(confirmLeave);
onBeforeRouteUpdate(confirmLeave);

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) event.preventDefault();
}

onMounted(() => window.addEventListener('beforeunload', onBeforeUnload));
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload));

// --- Opciones de los selects --------------------------------------------------

interface NamedOption {
  id: number;
  nombre: string;
}

function createSelectOptions() {
  const all = ref<NamedOption[]>([]) as Ref<NamedOption[]>;
  const shown = ref<NamedOption[]>([]) as Ref<NamedOption[]>;
  function setAll(options: NamedOption[]) {
    all.value = options;
    shown.value = options;
  }
  function onFilter(val: string, update: (callback: () => void) => void) {
    update(() => {
      const needle = val.trim().toLowerCase();
      shown.value = needle
        ? all.value.filter((o) => o.nombre.toLowerCase().includes(needle))
        : all.value;
    });
  }
  function byId(id: number | null) {
    return all.value.find((o) => o.id === id);
  }
  return { shown, setAll, onFilter, byId };
}

const proveedorSelect = createSelectOptions();
const almacenSelect = createSelectOptions();
const epis = ref<EpiOption[]>([]);

// Si la lista no ha cargado, se muestra el nombre que trae el propio pedido.
const selectedProveedor = computed(() => {
  const id = form.value.proveedorId;
  const current = pedido.value?.proveedor;
  return proveedorSelect.byId(id) ?? (current?.id === id ? current : null);
});
const selectedAlmacen = computed(() => {
  const id = form.value.almacenId;
  const current = pedido.value?.almacen;
  return almacenSelect.byId(id) ?? (current?.id === id ? current : null);
});

async function loadOptions() {
  const results = await Promise.allSettled([
    proveedoresStore.fetchAllProveedores().then(proveedorSelect.setAll),
    almacenesStore.fetchAllAlmacenes().then(almacenSelect.setAll),
    elemsStore.fetchAllElems(3).then((list) => {
      epis.value = list.map((e) => ({
        id: e.id,
        nombre: e.referencia ? `${e.nombre} (${e.referencia})` : e.nombre,
      }));
    }),
  ]);
  if (results.some((r) => r.status === 'rejected')) {
    $q.notify({ type: 'warning', message: t('episPedidos.formOptionsError') });
  }
}

// --- Consulta -----------------------------------------------------------------

const fields = computed(() => {
  const p = pedido.value;
  if (!p) return [];
  const short = 'col-12 col-sm-6 col-md-3';
  const half = 'col-12 col-md-6';
  return [
    { key: 'codigo', value: p.codigo, class: short },
    { key: 'creadoPor', value: p.creadoPor?.name ?? EMPTY, class: short },
    { key: 'fecha', value: formatDate(p.fecha, locale.value), class: short },
    { key: 'fechaPrevista', value: formatDate(p.fechaPrevista, locale.value), class: short },
    { key: 'proveedor', value: p.proveedor.nombre, class: half },
    { key: 'almacen', value: p.almacen.nombre, class: half },
    { key: 'referenciaProveedor', value: p.referenciaProveedor ?? EMPTY, class: short },
    { key: 'descripcion', value: p.descripcion ?? EMPTY, class: 'col-12 col-md-9' },
    { key: 'observaciones', value: p.observaciones ?? EMPTY, class: 'col-12' },
  ];
});

async function load() {
  const id = pedidoId.value;
  const seq = ++requestSeq;
  errorMessage.value = null;
  if (id === null) {
    loading.value = false;
    return;
  }
  // La instantánea se rehace al llegar el pedido.
  snapshot.value = '';
  loading.value = true;
  try {
    const result = await pedidosStore.fetchPedido(id);
    if (seq !== requestSeq) return;
    pedido.value = result;
    fillFromPedido(result);
  } catch (error) {
    if (seq !== requestSeq) return;
    pedido.value = null;
    errorMessage.value = getApiErrorMessage(error, t('episPedidos.detailError'));
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

// Se vacía el formulario al entrar en el alta.
watch(
  isNew,
  (value) => {
    if (!value) return;
    pedido.value = null;
    resetForm();
  },
  { immediate: true },
);

// Las listas de los selects solo hacen falta al editar.
watch(
  editable,
  (value) => {
    if (value) void loadOptions();
  },
  { immediate: true },
);

watch(pedidoId, load, { immediate: true });

// La API traduce los nombres de estado; con cambios sin guardar no se recarga para no perderlos.
watch(locale, () => {
  if (!dirty.value && pedidoId.value !== null) void load();
});
</script>

<style scoped>
.pedido-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.pedido-header__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
