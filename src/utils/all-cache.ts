// Caché de sesión para las listas completas (fetchAll*) usadas en selects (SPEC 73).
// - Clave por parámetros (JSON).
// - Deduplica peticiones en vuelo con la misma clave.
// - Un fallo no se cachea.
// - clear() descarta datos y vuelos; un vuelo anterior a clear() no repuebla la caché.

export interface AllCache<T> {
  get(params: unknown, loader: () => Promise<T[]>): Promise<T[]>;
  clear(): void;
}

const registry = new Set<() => void>();

export function createAllCache<T>(): AllCache<T> {
  const data = new Map<string, T[]>();
  const inflight = new Map<string, Promise<T[]>>();
  let generation = 0;

  function clear() {
    generation += 1;
    data.clear();
    inflight.clear();
  }
  registry.add(clear);

  function get(params: unknown, loader: () => Promise<T[]>): Promise<T[]> {
    const key = JSON.stringify(params ?? {});
    const cached = data.get(key);
    if (cached) return Promise.resolve([...cached]);

    const pending = inflight.get(key);
    if (pending) return pending.then((list) => [...list]);

    const startedAt = generation;
    const promise = loader()
      .then((list) => {
        if (startedAt === generation) data.set(key, list);
        return list;
      })
      .finally(() => {
        if (startedAt === generation) inflight.delete(key);
      });
    inflight.set(key, promise);
    return promise.then((list) => [...list]);
  }

  return { get, clear };
}

// Descarta todas las cachés de listas (p. ej. al cerrar sesión).
export function clearAllCaches() {
  registry.forEach((clear) => clear());
}
