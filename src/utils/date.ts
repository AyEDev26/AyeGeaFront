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
