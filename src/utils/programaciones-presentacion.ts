import type { ComposerTranslation } from 'vue-i18n';
import {
  PROGRAMACION_ESTADO,
  PROGRAMACION_ORIGEN,
  type Programacion,
  type ProgramacionEstadoId,
  type ProgramacionOrigen,
} from '@/stores/mantenimientoProgramaciones';
import { diasRestantes } from '@/utils/programaciones-restantes';

// Helpers de presentación compartidos por la tabla del dashboard y las tarjetas agrupadas
// (SPEC 66 / SPEC 67). Los que necesitan textos reciben `t` / `locale` como parámetros.

export const EMPTY = '—';

export function formatDate(value: string | null, locale: string): string {
  if (!value) return EMPTY;
  const date = new Date(value.length === 10 ? `${value}T00:00` : value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(locale, { dateStyle: 'short' });
}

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
  return tipoIconById(row.elemInventario?.tipoElementoInventarioId);
}

export function tipoIconById(tipoId: number | null | undefined): string {
  switch (tipoId) {
    case 1:
      return 'directions_car';
    case 2:
      return 'construction';
    default:
      return 'inventory_2';
  }
}

// La única ficha existente es /inventario/.../editar y exige elementos_inventario.editar.
export function fichaLinkById(
  id: number,
  tipoId: number | null | undefined,
  canOpenFicha: boolean,
): string | null {
  if (!canOpenFicha) return null;
  const base = tipoId === 1 ? 'vehiculos' : tipoId === 2 ? 'maquinaria' : null;
  return base ? `/inventario/${base}/${id}/editar?carpeta=programaciones` : null;
}

export function fichaLink(row: Programacion, canOpenFicha: boolean): string | null {
  const elem = row.elemInventario;
  if (!elem) return null;
  return fichaLinkById(elem.id, elem.tipoElementoInventarioId, canOpenFicha);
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
