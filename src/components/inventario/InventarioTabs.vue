<template>
  <AdminPageWrapper wide align-top>
    <GlassCard class="q-pa-md animate__fadeIn" style="min-height: 50vh">
      <div class="row items-center justify-between q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ t(`inventario.form.editTitle.${tipoKey}`) }}
        </div>

        <!-- Cabecera del elemento (SPEC 75 vehículos, SPEC 76 maquinaria): solo lectura, a la altura del título y a la derecha. -->
        <div
          v-if="(tipoId === 1 || tipoId === 2) && !cabeceraFallida"
          class="elem-cabecera"
          :aria-busy="cabecera ? 'false' : 'true'"
        >
          <template v-if="cabecera">
            <span
              class="elem-cabecera__nombre text-subtitle1 text-weight-bold text-teal-10 font-outfit"
            >
              {{ cabecera.nombre }}
            </span>
            <span v-if="cabecera.referencia" class="text-grey-8">
              <span class="text-weight-medium">{{ t('inventario.form.labels.referencia') }}:</span>
              {{ cabecera.referencia }}
            </span>
            <PlacaMatricula v-if="cabecera.matricula" :matricula="cabecera.matricula" />
          </template>
          <template v-else>
            <q-skeleton type="text" width="160px" height="24px" />
            <q-skeleton type="rect" width="110px" height="24px" />
          </template>
        </div>

        <q-btn
          v-if="carpetaActiva !== 'informacion'"
          flat
          no-caps
          color="grey-7"
          icon="arrow_back"
          :label="t('inventario.carpetas.backToList')"
          @click="goToList"
        />
      </div>

      <q-tabs
        :model-value="carpetaActiva"
        dense
        no-caps
        align="left"
        active-color="teal-10"
        indicator-color="teal-7"
        class="text-grey-8 q-mb-md"
        outside-arrows
        mobile-arrows
        :aria-label="t('inventario.carpetas.ariaLabel')"
        @update:model-value="onSelectCarpeta"
      >
        <q-tab
          v-for="carpeta in carpetas"
          :key="carpeta.key"
          :name="carpeta.key"
          :icon="carpeta.icon"
          :label="t(`inventario.carpetas.${carpeta.key}`)"
        />
      </q-tabs>

      <q-tab-panels :model-value="carpetaActiva" keep-alive animated class="bg-transparent">
        <q-tab-panel
          v-for="carpeta in carpetas"
          :key="carpeta.key"
          :name="carpeta.key"
          class="q-pa-none"
        >
          <slot
            v-if="carpeta.kind === 'form'"
            name="informacion"
            :id="id"
            :refresh-key="refreshKey"
          />
          <InventarioCostes
            v-else-if="carpeta.kind === 'costes-elem'"
            :id="id"
            :refresh-key="refreshKey"
          />
          <SkeletonCostesCard
            v-else-if="carpeta.kind === 'costes'"
            :labels="carpeta.labels ?? []"
          />
          <InventarioDocumentos v-else-if="carpeta.kind === 'documentos'" :id="id" />
          <InventarioPedidos v-else-if="carpeta.kind === 'pedidos'" :id="id" />
          <InventarioProgramaciones
            v-else-if="carpeta.kind === 'programaciones'"
            :id="id"
            :tipo-id="tipoId"
            :refresh-key="programacionesRefreshKey"
            @changed="refreshKey++"
            @registrar="openRegistrarIntervencion"
          />
          <InventarioIntervenciones
            v-else-if="carpeta.kind === 'intervenciones'"
            :id="id"
            :tipo-id="tipoId"
            :refresh-key="intervencionesRefreshKey"
            @changed="onIntervencionesChanged"
          />
          <InventarioRutas
            v-else-if="carpeta.kind === 'rutas'"
            :id="id"
            :tipo-funcionamiento-id="tipoFuncionamientoId"
            @changed="refreshKey++"
          />
          <InventarioEquipos
            v-else-if="carpeta.kind === 'equipos'"
            :id="id"
            :refresh-key="refreshKey"
            @changed="refreshKey++"
          />
          <SkeletonTablePlaceholder v-else :columns="carpeta.columns ?? []" />
        </q-tab-panel>
      </q-tab-panels>
    </GlassCard>

    <!-- «Registrar intervención» desde una programación: programación y tipo precargados. -->
    <IntervencionFormDialog
      v-if="tipoId !== 3"
      v-model="registrarVisible"
      :elem-inventario-id="id"
      :es-vehiculo="tipoId === 1"
      :intervencion="null"
      :programacion="registrarProgramacion"
      @saved="onRegistrarSaved"
    />
  </AdminPageWrapper>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useElemsInventarioStore, type TipoElemInventarioId } from '@/stores/elemsInventario';
import { useAuthStore } from '@/stores/auth';
import type { Programacion } from '@/stores/mantenimientoProgramaciones';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';
import SkeletonTablePlaceholder from '@/components/inventario/SkeletonTablePlaceholder.vue';
import InventarioCostes from '@/components/inventario/InventarioCostes.vue';
import SkeletonCostesCard from '@/components/inventario/SkeletonCostesCard.vue';
import InventarioDocumentos from '@/components/inventario/InventarioDocumentos.vue';
import InventarioProgramaciones from '@/components/inventario/InventarioProgramaciones.vue';
import InventarioIntervenciones from '@/components/inventario/InventarioIntervenciones.vue';
import IntervencionFormDialog from '@/components/inventario/IntervencionFormDialog.vue';
import InventarioRutas from '@/components/inventario/InventarioRutas.vue';
import InventarioEquipos from '@/components/inventario/InventarioEquipos.vue';
import InventarioPedidos from '@/components/inventario/InventarioPedidos.vue';
import PlacaMatricula from '@/components/inventario/PlacaMatricula.vue';

type CarpetaKey =
  | 'informacion'
  | 'programaciones'
  | 'intervenciones'
  | 'costes'
  | 'documentos'
  | 'rutas'
  | 'equipos'
  | 'pedidos'
  | 'manuales'
  | 'plantillas';

type CarpetaKind =
  | 'form'
  | 'table'
  | 'costes'
  | 'costes-elem'
  | 'documentos'
  | 'programaciones'
  | 'intervenciones'
  | 'rutas'
  | 'equipos'
  | 'pedidos';

interface CarpetaConfig {
  key: CarpetaKey;
  kind: CarpetaKind;
  icon: string;
  columns?: string[];
  labels?: string[];
}

const props = defineProps<{
  tipoId: TipoElemInventarioId;
  id: number;
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

// Sube cuando una carpeta cambia datos que se reflejan en «Información» (p. ej. kms actuales).
const refreshKey = ref(0);
// Registrar, editar o eliminar una intervención recalcula las programaciones en el backend:
// estas claves hacen que cada pestaña (conservada en keep-alive) recargue su listado.
const programacionesRefreshKey = ref(0);
const intervencionesRefreshKey = ref(0);

// Diálogo «Registrar intervención» lanzado desde una programación.
const registrarVisible = ref(false);
const registrarProgramacion = ref<Programacion | null>(null);

function openRegistrarIntervencion(programacion: Programacion) {
  registrarProgramacion.value = programacion;
  registrarVisible.value = true;
}

// Cambió una intervención desde su pestaña: las programaciones se recalculan.
function onIntervencionesChanged() {
  refreshKey.value++;
  programacionesRefreshKey.value++;
}

// Alta desde una programación: se refrescan ambas pestañas y «Información».
function onRegistrarSaved() {
  refreshKey.value++;
  programacionesRefreshKey.value++;
  intervencionesRefreshKey.value++;
}

// Tipo de funcionamiento del vehículo (1 km, 2 horas; null → km) para las lecturas de «Rutas».
// Se carga aquí (no en «Información») para que la carpeta funcione aunque no se visite antes.
const elemsStore = useElemsInventarioStore();
const tipoFuncionamientoId = ref<number | null>(null);

// Datos de la cabecera del vehículo (SPEC 75), tomados del mismo detalle (sin petición extra:
// `fetchElem` deduplica las llamadas en vuelo). `cabeceraFallida` evita mostrar el placeholder
// de carga eternamente si el detalle falla.
const cabecera = ref<{
  nombre: string;
  referencia: string | null;
  matricula: string | null;
} | null>(null);
const cabeceraFallida = ref(false);

async function loadDetalleCabecera() {
  // Cabecera para vehículos (1) y maquinaria (2); los EPIs no tienen (SPEC 76).
  if (props.tipoId !== 1 && props.tipoId !== 2) return;
  const requestedId = props.id;
  try {
    const detail = await elemsStore.fetchElem(requestedId);
    if (requestedId === props.id) {
      // El tipo de funcionamiento solo existe en vehículos.
      if (props.tipoId === 1) {
        tipoFuncionamientoId.value = detail.form.vehiculo?.tipoFuncionamientoId ?? null;
      }
      cabecera.value = {
        nombre: detail.form.nombre,
        referencia: detail.form.referencia || null,
        matricula: detail.form.vehiculo?.matricula || null,
      };
      cabeceraFallida.value = false;
    }
  } catch {
    // Sin el dato se asume km y no se muestra cabecera; «Información» ya notifica los errores.
    if (requestedId === props.id) cabeceraFallida.value = true;
  }
}

onMounted(() => void loadDetalleCabecera());
watch(refreshKey, () => void loadDetalleCabecera());
// Navegación entre vehículos: se descarta el dato anterior y se vuelve a cargar.
watch(
  () => props.id,
  () => {
    cabecera.value = null;
    cabeceraFallida.value = false;
    tipoFuncionamientoId.value = null;
    void loadDetalleCabecera();
  },
);

const TIPO_KEYS = { 1: 'vehiculos', 2: 'maquinaria', 3: 'epis' } as const;
const tipoKey = computed(() => TIPO_KEYS[props.tipoId]);

const col = (...keys: string[]) => keys.map((k) => `inventario.carpetas.columns.${k}`);
const costesLabels = ['compra', 'mantenimiento', 'total'].map(
  (k) => `inventario.carpetas.costesLabels.${k}`,
);

const INFORMACION: CarpetaConfig = { key: 'informacion', kind: 'form', icon: 'info' };
const PROGRAMACIONES: CarpetaConfig = {
  key: 'programaciones',
  kind: 'programaciones',
  icon: 'event_repeat',
};
const INTERVENCIONES: CarpetaConfig = {
  key: 'intervenciones',
  kind: 'intervenciones',
  icon: 'history',
};
const COSTES: CarpetaConfig = {
  key: 'costes',
  kind: 'costes',
  icon: 'euro',
  labels: costesLabels,
};
// Vehículos y maquinaria: costes reales de la API (los EPIs conservan el placeholder COSTES).
const COSTES_ELEM: CarpetaConfig = { key: 'costes', kind: 'costes-elem', icon: 'euro' };
const DOCUMENTOS: CarpetaConfig = {
  key: 'documentos',
  kind: 'documentos',
  icon: 'description',
};
const RUTAS: CarpetaConfig = {
  key: 'rutas',
  kind: 'rutas',
  icon: 'route',
};
// Vehículos: maquinaria asociada (SPEC 60).
const EQUIPOS_VEHICULO: CarpetaConfig = {
  key: 'equipos',
  kind: 'equipos',
  icon: 'construction',
};
// Maquinaria: sigue como placeholder (su semántica no está definida).
const EQUIPOS: CarpetaConfig = {
  key: 'equipos',
  kind: 'table',
  icon: 'construction',
  columns: col('equipo', 'tipo', 'fecha', 'estado'),
};
// EPIs: pedidos que los incluyen (SPEC 82), solo con epis_pedidos.ver.
const PEDIDOS: CarpetaConfig = { key: 'pedidos', kind: 'pedidos', icon: 'shopping_cart' };
const MANUALES: CarpetaConfig = {
  key: 'manuales',
  kind: 'table',
  icon: 'menu_book',
  columns: col('nombre', 'documento', 'version', 'fecha'),
};
const PLANTILLAS: CarpetaConfig = {
  key: 'plantillas',
  kind: 'table',
  icon: 'content_paste',
  columns: col('nombre', 'tipo', 'descripcion', 'fecha'),
};

// Las rutas solo existen para vehículos: `elem_inventario_id` de las rutas es «solo vehículos».
const VEHICULOS: CarpetaConfig[] = [
  INFORMACION,
  PROGRAMACIONES,
  INTERVENCIONES,
  COSTES_ELEM,
  DOCUMENTOS,
  RUTAS,
  EQUIPOS_VEHICULO,
];

const MAQUINARIA: CarpetaConfig[] = [
  INFORMACION,
  PROGRAMACIONES,
  INTERVENCIONES,
  COSTES_ELEM,
  DOCUMENTOS,
  EQUIPOS,
];

const CARPETAS: Record<TipoElemInventarioId, CarpetaConfig[]> = {
  1: VEHICULOS,
  2: MAQUINARIA,
  3: [INFORMACION, PEDIDOS, COSTES, DOCUMENTOS, MANUALES, PLANTILLAS],
};

const carpetas = computed(() =>
  CARPETAS[props.tipoId].filter(
    (c) => c.key !== 'pedidos' || auth.hasPermission('epis_pedidos.ver'),
  ),
);

// Una clave ausente o inválida para este tipo cae en «Información».
const carpetaActiva = computed<CarpetaKey>(() => {
  const raw = route.query.carpeta;
  const key = Array.isArray(raw) ? raw[0] : raw;
  return carpetas.value.find((c) => c.key === key)?.key ?? 'informacion';
});

function onSelectCarpeta(key: CarpetaKey) {
  void router.replace({ query: { ...route.query, carpeta: key } });
}

function goToList() {
  void router.push(`/inventario/${tipoKey.value}`);
}
</script>

<style scoped>
.elem-cabecera {
  display: flex;
  flex: 1 1 0;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px 16px;
  min-width: 0;
  min-height: 32px;
  text-align: right;
}

.elem-cabecera__nombre {
  min-width: 0;
  overflow-wrap: anywhere;
}

@media (max-width: 599px) {
  .elem-cabecera {
    flex-basis: 100%;
    justify-content: flex-start;
    text-align: left;
  }
}
</style>
