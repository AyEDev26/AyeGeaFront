import { computed, toValue, type MaybeRefOrGetter } from 'vue';

// IDs del catálogo `GET /tipos-funcionamiento`.
export const TIPO_FUNCIONAMIENTO = { KM: 1, HORAS: 2 } as const;

/**
 * Centraliza la regla «tipo de funcionamiento → unidad» de las lecturas de rutas.
 * `null` / `undefined` / cualquier id distinto de 2 se trata como kilómetros (igual que el backend).
 */
export function useUnidadRuta(tipoFuncionamientoId: MaybeRefOrGetter<number | null | undefined>) {
  const esHoras = computed(() => toValue(tipoFuncionamientoId) === TIPO_FUNCIONAMIENTO.HORAS);
  const unidad = computed<'km' | 'h'>(() => (esHoras.value ? 'h' : 'km'));
  return { esHoras, unidad };
}
