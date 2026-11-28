import { PROGRAMACION_ESTADO, type Programacion } from '@/stores/mantenimientoProgramaciones';

// Agrupación en cliente por elemento de inventario (SPEC 67).
export interface ProgramacionGrupo {
  elemInventarioId: number;
  nombre: string; // elemInventario.nombre o `#${id}`
  tipoElementoInventarioId: number | null;
  items: Programacion[]; // orden del backend
  vencidas: number; // estadoId === 3
  proximas: number; // estadoId === 2
  alDia: number; // estadoId === 1
}

// Los estados Completada / Suspendida cuentan en `items.length` pero no tienen contador propio.
// Orden de grupos: más vencidas, más próximas y nombre (con el idioma activo).
export function groupProgramaciones(rows: Programacion[], locale: string): ProgramacionGrupo[] {
  const groups = new Map<number, ProgramacionGrupo>();

  for (const row of rows) {
    let group = groups.get(row.elemInventarioId);
    if (!group) {
      group = {
        elemInventarioId: row.elemInventarioId,
        nombre: row.elemInventario?.nombre ?? `#${row.elemInventarioId}`,
        tipoElementoInventarioId: row.elemInventario?.tipoElementoInventarioId ?? null,
        items: [],
        vencidas: 0,
        proximas: 0,
        alDia: 0,
      };
      groups.set(row.elemInventarioId, group);
    }
    group.items.push(row);
    if (row.estadoId === PROGRAMACION_ESTADO.VENCIDO) group.vencidas++;
    else if (row.estadoId === PROGRAMACION_ESTADO.PROXIMO) group.proximas++;
    else if (row.estadoId === PROGRAMACION_ESTADO.AL_DIA) group.alDia++;
  }

  return [...groups.values()].sort(
    (a, b) =>
      b.vencidas - a.vencidas ||
      b.proximas - a.proximas ||
      a.nombre.localeCompare(b.nombre, locale),
  );
}
