import { todayLocal } from './date';

// 'YYYY-MM-DD' → días desde la época en UTC (sin zonas horarias ni DST, para contar días naturales).
function toDayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const [, y, m, d] = match;
  return Date.UTC(Number(y), Number(m) - 1, Number(d)) / 86_400_000;
}

// Días naturales entre hoy (fecha local) y la fecha objetivo 'YYYY-MM-DD'; negativo si ya pasó.
export function diasRestantes(
  proximaFecha: string | null,
  hoy: string = todayLocal(),
): number | null {
  if (!proximaFecha) return null;
  const target = toDayNumber(proximaFecha);
  const today = toDayNumber(hoy);
  if (target === null || today === null) return null;
  return Math.round(target - today);
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

// objetivo − actual; null si falta alguno de los dos (acepta number o string decimal).
export function medidaRestante(
  objetivo: number | string | null,
  actual: number | string | null,
): number | null {
  const o = toNumber(objetivo);
  const a = toNumber(actual);
  if (o === null || a === null) return null;
  return o - a;
}
