// Fecha local de hoy en formato YYYY-MM-DD (toISOString usaría UTC y podría dar el día anterior).
export function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Fecha y hora local actual para <input type="datetime-local"> (YYYY-MM-DDTHH:mm).
export function nowLocalDateTime(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${todayLocal()}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

// 'YYYY-MM-DD HH:mm:ss' (API) → 'YYYY-MM-DDTHH:mm' (datetime-local). Sin zonas horarias.
export function toDateTimeInput(value: string | null | undefined): string | null {
  return value ? value.slice(0, 16).replace(' ', 'T') : null;
}

// 'YYYY-MM-DDTHH:mm' (datetime-local) → 'YYYY-MM-DD HH:mm:ss' (API).
export function fromDateTimeInput(value: string): string {
  const base = value.replace('T', ' ');
  return base.length === 16 ? `${base}:00` : base;
}

// 'YYYY-MM-DDTHH:mm' en hora local → 'YYYY-MM-DD HH:mm:ss' en UTC, para los campos que el
// backend interpreta como UTC.
export function toUtcDateTime(value: string): string {
  return new Date(value).toISOString().slice(0, 19).replace('T', ' ');
}

const EMPTY_DATE = '—';

// 'YYYY-MM-DD' y 'YYYY-MM-DD HH:mm[:ss]' (o con 'T') se interpretan como hora local (sin desfase de día).
// Un ISO con zona ('Z' o '+hh:mm') se delega en Date. Devuelve null si no es interpretable.
function parseDateValue(value: string): Date | null {
  const text = value.trim();
  const local = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?$/.exec(
    text,
  );
  let date: Date;
  if (local) {
    const [, y, m, d, hh, mm, ss] = local;
    date = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh ?? 0),
      Number(mm ?? 0),
      Number(ss ?? 0),
    );
  } else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(text)) {
    date = new Date(text);
  } else {
    return null;
  }
  return Number.isNaN(date.getTime()) ? null : date;
}

// Solo fecha, numérica según idioma (es → 28/11/2026, en-US → 11/28/2026).
export function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return EMPTY_DATE;
  const date = parseDateValue(value);
  if (!date) return value;
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

// Fecha numérica + hora HH:mm (es → 28/11/2026 10:30, en-US → 11/28/2026, 10:30 AM).
export function formatDateTime(value: string | null | undefined, locale: string): string {
  if (!value) return EMPTY_DATE;
  const date = parseDateValue(value);
  if (!date) return value;
  const text = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  // Intl en es añade una coma entre fecha y hora (28/11/2026, 10:30); se usa solo un espacio.
  return locale.toLowerCase().startsWith('es') ? text.replace(', ', ' ') : text;
}
