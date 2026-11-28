import type { ComposerTranslation } from 'vue-i18n';
import {
  PROGRAMACION_ESTADO,
  PROGRAMACION_ORIGEN,
  type Programacion,
  type ProgramacionEstadoId,
  type ProgramacionOrigen,
} from '@/stores/mantenimientoProgramaciones';
import { diasRestantes } from '@/utils/programaciones-restantes';

// Helpers de presentación de la tabla del dashboard (SPEC 66). Los que necesitan textos
// reciben `t` / `locale` como parámetros.

export const EMPTY = '—';

// Se muestra km u horas según cuál venga relleno (el otro es null).
export function formatMedida(
  km: number | null,
  horas: string | null,
  locale: string,
  t: ComposerTranslation,
): string {
  const nf = new Intl.NumberFormat(locale);
  if (km != null) return `${nf.format(km)} ${t('inventarioProgramaciones.units.km')}`;
  if (horas != null && horas !== '') {
    return `${nf.format(Number(horas))} ${t('inventarioProgramaciones.units.horas')}`;
  }
  return '';
}

export function tipoIcon(row: Programacion): string {
  switch (row.elemInventario?.tipoElementoInventarioId) {
    case 1:
      return 'directions_car';
    case 2:
      return 'construction';
    default:
      return 'inventory_2';
  }
}

// La única ficha existente es /inventario/.../editar y exige elementos_inventario.editar.
export function fichaLink(row: Programacion, canOpenFicha: boolean): string | null {
  const elem = row.elemInventario;
  if (!elem || !canOpenFicha) return null;
  const tipoId = elem.tipoElementoInventarioId;
  const base = tipoId === 1 ? 'vehiculos' : tipoId === 2 ? 'maquinaria' : null;
  return base ? `/inventario/${base}/${elem.id}/editar?carpeta=programaciones` : null;
}

export function estadoColor(id: ProgramacionEstadoId): string {
  switch (id) {
    case PROGRAMACION_ESTADO.AL_DIA:
      return 'green-8';
    case PROGRAMACION_ESTADO.PROXIMO:
      return 'orange-8';
    case PROGRAMACION_ESTADO.VENCIDO:
      return 'red-8';
    case PROGRAMACION_ESTADO.COMPLETADA:
      return 'blue-grey-6';
    default:
      return 'grey-6';
  }
}

const ESTADO_ICONS: Record<ProgramacionEstadoId, string> = {
  1: 'check_circle',
  2: 'schedule',
  3: 'error',
  4: 'task_alt',
  5: 'pause_circle',
};

export function estadoIcon(id: ProgramacionEstadoId): string {
  return ESTADO_ICONS[id] ?? 'help';
}

const ESTADO_KEYS: Record<ProgramacionEstadoId, string> = {
  1: 'alDia',
  2: 'proximo',
  3: 'vencido',
  4: 'completada',
  5: 'suspendida',
};

export function estadoLabel(id: ProgramacionEstadoId, t: ComposerTranslation): string {
  return t(`inventarioProgramaciones.estado.${ESTADO_KEYS[id] ?? 'alDia'}`);
}

export function origenColor(value: ProgramacionOrigen): string {
  if (value === PROGRAMACION_ORIGEN.PLAN) return 'teal-8';
  if (value === PROGRAMACION_ORIGEN.ITV) return 'indigo-7';
  return 'blue-grey-7';
}

// Solo días (la lista no trae las lecturas actuales de km/horas del elemento).
// Solo filas activas en estados Al día / Próximo / Vencido con fecha próxima.
export function restante(
  row: Programacion,
  t: ComposerTranslation,
): { text: string; negative: boolean } | null {
  const showable =
    row.activa &&
    (row.estadoId === PROGRAMACION_ESTADO.AL_DIA ||
      row.estadoId === PROGRAMACION_ESTADO.PROXIMO ||
      row.estadoId === PROGRAMACION_ESTADO.VENCIDO);
  if (!showable) return null;
  const dias = diasRestantes(row.proximaFecha);
  if (dias === null) return null;
  let text: string;
  if (dias === 0) text = t('inventarioProgramaciones.restante.today');
  else if (dias === 1) text = t('inventarioProgramaciones.restante.tomorrow');
  else if (dias > 1) text = t('inventarioProgramaciones.restante.inDays', { count: dias }, dias);
  else text = t('inventarioProgramaciones.restante.daysAgo', { count: -dias }, -dias);
  return { text, negative: dias < 0 };
}

// Orden de estados dentro de un elemento: lo más urgente primero.
const ESTADO_ORDEN: Record<ProgramacionEstadoId, number> = {
  [PROGRAMACION_ESTADO.VENCIDO]: 0,
  [PROGRAMACION_ESTADO.PROXIMO]: 1,
  [PROGRAMACION_ESTADO.AL_DIA]: 2,
  [PROGRAMACION_ESTADO.COMPLETADA]: 3,
  [PROGRAMACION_ESTADO.SUSPENDIDA]: 4,
};

// Devuelve una copia ordenada por elemento (A→Z, orden natural, sin distinguir tildes ni
// mayúsculas) y, dentro de cada elemento, por estado, próxima fecha (nulas al final) e id.
// El id del elemento desempata nombres iguales para que sus filas no se entremezclen.
export function sortProgramacionesPorElemento(
  rows: Programacion[],
  locale: string,
): Programacion[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const nombre = (row: Programacion) => row.elemInventario?.nombre ?? `#${row.elemInventarioId}`;
  return [...rows].sort((a, b) => {
    const byNombre = collator.compare(nombre(a), nombre(b));
    if (byNombre !== 0) return byNombre;
    if (a.elemInventarioId !== b.elemInventarioId) return a.elemInventarioId - b.elemInventarioId;
    const byEstado = (ESTADO_ORDEN[a.estadoId] ?? 99) - (ESTADO_ORDEN[b.estadoId] ?? 99);
    if (byEstado !== 0) return byEstado;
    if (a.proximaFecha !== b.proximaFecha) {
      if (a.proximaFecha === null) return 1;
      if (b.proximaFecha === null) return -1;
      return a.proximaFecha < b.proximaFecha ? -1 : 1;
    }
    return a.id - b.id;
  });
}
