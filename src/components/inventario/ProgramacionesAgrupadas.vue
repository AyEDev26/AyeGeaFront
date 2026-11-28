<template>
  <div class="column q-gutter-y-sm">
    <q-expansion-item
      v-for="group in groups"
      :key="group.elemInventarioId"
      :model-value="openIds.has(group.elemInventarioId)"
      dense
      class="grupo-card elegant-card"
      header-class="grupo-header"
      @update:model-value="(value: boolean) => setOpen(group.elemInventarioId, value)"
    >
      <template #header>
        <q-item-section avatar class="grupo-avatar">
          <q-icon
            :name="tipoIconById(group.tipoElementoInventarioId)"
            size="sm"
            color="blue-grey-6"
          />
        </q-item-section>

        <q-item-section>
          <q-item-label class="text-weight-bold ellipsis">
            <router-link
              v-if="linkFor(group)"
              :to="linkFor(group)!"
              class="text-teal-9 elemento-link"
              @click.stop
            >
              {{ group.nombre }}
            </router-link>
            <span v-else>{{ group.nombre }}</span>
          </q-item-label>
          <q-item-label caption>
            {{
              t(
                'programacionesDashboard.agrupada.count',
                { count: group.items.length },
                group.items.length,
              )
            }}
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <div class="row items-center no-wrap q-gutter-x-xs">
            <q-chip
              v-for="counter in counters(group)"
              :key="counter.estadoId"
              square
              dense
              class="q-ma-none text-weight-medium"
              :color="estadoColor(counter.estadoId)"
              text-color="white"
              :icon="estadoIcon(counter.estadoId)"
              :aria-label="`${estadoLabel(counter.estadoId, t)}: ${counter.value}`"
            >
              {{ counter.value }}
              <q-tooltip>{{ estadoLabel(counter.estadoId, t) }}</q-tooltip>
            </q-chip>
          </div>
        </q-item-section>
      </template>

      <q-list dense separator class="grupo-body">
        <q-item v-for="row in group.items" :key="row.id" class="grupo-row">
          <q-item-section>
            <q-item-label class="text-weight-medium">
              {{ row.tipoTarea?.nombre ?? EMPTY }}
            </q-item-label>
            <q-item-label v-if="row.descripcion" caption lines="2">
              {{ row.descripcion }}
            </q-item-label>
            <q-item-label caption class="q-mt-xs">
              {{ t('programacionesDashboard.columns.proxima') }}:
              {{ formatDate(row.proximaFecha, locale) }}
              <template v-if="medida(row)"> · {{ medida(row) }}</template>
              <template v-if="restante(row, t)">
                ·
                <span :class="restante(row, t)!.negative ? 'text-red-9' : 'text-grey-7'">
                  {{ restante(row, t)!.text }}
                </span>
              </template>
            </q-item-label>
          </q-item-section>

          <q-item-section side top>
            <div class="row items-center no-wrap q-gutter-x-sm">
              <q-chip
                square
                dense
                class="q-ma-none"
                :color="origenColor(row.origen)"
                text-color="white"
              >
                {{ t(`inventarioProgramaciones.origen.${row.origen}`) }}
              </q-chip>
              <q-chip
                square
                dense
                class="q-ma-none text-weight-medium"
                :color="estadoColor(row.estadoId)"
                text-color="white"
                :icon="estadoIcon(row.estadoId)"
              >
                {{ estadoLabel(row.estadoId, t) }}
              </q-chip>
            </div>
          </q-item-section>
        </q-item>
      </q-list>
    </q-expansion-item>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { PROGRAMACION_ESTADO, type Programacion } from '@/stores/mantenimientoProgramaciones';
import type { ProgramacionGrupo } from '@/utils/programaciones-agrupadas';
import {
  EMPTY,
  estadoColor,
  estadoIcon,
  estadoLabel,
  fichaLinkById,
  formatDate,
  formatMedida,
  origenColor,
  restante,
  tipoIconById,
} from '@/utils/programaciones-presentacion';

// Solo presentación: recibe los grupos ya calculados y no accede a la API (SPEC 67).
const props = defineProps<{
  groups: ProgramacionGrupo[];
  canOpenFicha: boolean;
}>();

const { t, locale } = useI18n();

// Estado de despliegue por elemento; todas colapsadas hasta que el padre diga lo contrario.
const openIds = reactive(new Set<number>());

function setOpen(id: number, value: boolean) {
  if (value) openIds.add(id);
  else openIds.delete(id);
}

function expandAll() {
  props.groups.forEach((g) => openIds.add(g.elemInventarioId));
}

function collapseAll() {
  openIds.clear();
}

defineExpose({ expandAll, collapseAll });

function linkFor(group: ProgramacionGrupo): string | null {
  return fichaLinkById(group.elemInventarioId, group.tipoElementoInventarioId, props.canOpenFicha);
}

// Sin ceros; Completada / Suspendida no tienen contador propio.
function counters(group: ProgramacionGrupo) {
  return [
    { estadoId: PROGRAMACION_ESTADO.VENCIDO, value: group.vencidas },
    { estadoId: PROGRAMACION_ESTADO.PROXIMO, value: group.proximas },
    { estadoId: PROGRAMACION_ESTADO.AL_DIA, value: group.alDia },
  ].filter((c) => c.value > 0);
}

function medida(row: Programacion): string {
  return formatMedida(row.proximoKm, row.proximasHoras, locale.value, t);
}
</script>

<style scoped>
.grupo-card {
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
  overflow: hidden;
}

.body--dark .grupo-card {
  border-color: rgba(255, 255, 255, 0.16);
}

.elemento-link {
  text-decoration: none;
}

.elemento-link:hover {
  text-decoration: underline;
}

.grupo-avatar {
  min-width: 36px;
}
</style>
