import { defineStore } from 'pinia';
import { api } from '@/boot/axios';
import { createAllCache } from '@/utils/all-cache';

export interface DescripcionOption {
  id: number;
  descripcion: string;
}

// Los endpoints auxiliares devuelven { data: [{ id, descripcion }] } sin paginar.
async function fetchDescripciones(url: string): Promise<DescripcionOption[]> {
  const response = await api.get<{ data: DescripcionOption[] }>(url);
  return response.data.data.map((o) => ({ id: o.id, descripcion: o.descripcion }));
}

export const useAuxiliaresInventarioStore = defineStore('auxiliaresInventario', () => {
  // Catálogos fijos: caché de sesión (SPEC 74), solo se descarta al cerrar sesión.
  const catalogoCache = createAllCache<DescripcionOption>();
  const fetchCatalogo = (url: string) => catalogoCache.get({ url }, () => fetchDescripciones(url));

  const fetchEstados = () => fetchCatalogo('/estados');
  const fetchEstadosRevision = () => fetchCatalogo('/estados-revision');
  const fetchTiposFuncionamiento = () => fetchCatalogo('/tipos-funcionamiento');
  // Catálogos de la revisión como tarea (no confundir con /estados-revision, estado del elemento).
  const fetchPrioridadesRevisionMant = () => fetchCatalogo('/revision-mant-prioridades');
  const fetchEstadosRevisionMant = () => fetchCatalogo('/revision-mant-estados');

  return {
    fetchEstados,
    fetchEstadosRevision,
    fetchTiposFuncionamiento,
    fetchPrioridadesRevisionMant,
    fetchEstadosRevisionMant,
  };
});
