import { ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useEpisStockStore, type EpiStock, type EpisStockFilters } from '@/stores/episStock';
import { getApiErrorMessage } from '@/utils/api-error';
import { formatDate, formatDateTime, nowLocalDateTime } from '@/utils/date';
import {
  generateInventarioListExcel,
  generateInventarioListPdf,
  type InventarioExportColumn,
  type InventarioExportFilter,
  type InventarioListExportInput,
} from '@/utils/inventario-listado-export';

export type EpiStockExportFormat = 'excel' | 'pdf';

export interface UseEpiStockExportOptions {
  // Filtros aplicados a la tabla en el momento de exportar.
  filters: () => EpisStockFilters;
  // Nombres de las opciones ya cargadas, para resolver los ids de los filtros.
  epiName: (id: number) => string | undefined;
  almacenName: (id: number) => string | undefined;
  // Mismo texto de estado que la tabla.
  estado: (row: EpiStock) => string;
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function useEpiStockExport(options: UseEpiStockExportOptions) {
  const $q = useQuasar();
  const { t, locale } = useI18n();
  const stockStore = useEpisStockStore();

  const exporting = ref(false);

  function buildColumns(): InventarioExportColumn[] {
    const col = (
      name: string,
      type: InventarioExportColumn['type'] = 'text',
    ): InventarioExportColumn => ({ name, label: t(`episStock.columns.${name}`), type });
    return [
      col('epi'),
      col('referencia'),
      col('almacen'),
      col('stock', 'number'),
      col('stockMinimo', 'number'),
      col('estado'),
    ];
  }

  function buildFilterSummary(f: EpisStockFilters) {
    const filters: InventarioExportFilter[] = [];
    const add = (key: string, value: string | undefined) => {
      if (value) filters.push({ label: t(`episStock.filters.${key}`), value });
    };
    add('buscar', f.buscar);
    if (f.elemInventarioId != null) add('epi', options.epiName(f.elemInventarioId));
    if (f.almacenId != null) add('almacen', options.almacenName(f.almacenId));
    if (f.bajoMinimo) add('bajoMinimo', t('inventario.export.yes'));
    if (f.conStock) add('conStock', t('inventario.export.yes'));
    return filters;
  }

  async function exportStock(format: EpiStockExportFormat) {
    if (exporting.value) return;
    exporting.value = true;
    try {
      // Instantánea de los filtros: no cambia si el usuario los toca durante la carga.
      const filters = options.filters();
      const rows = await stockStore.fetchAllStock(filters);

      const now = new Date();
      const input: InventarioListExportInput = {
        title: t('episStock.title'),
        generatedAt: t('inventario.export.generatedAt', {
          date: formatDateTime(nowLocalDateTime(), locale.value),
        }),
        filtersTitle: t('inventario.export.filtersTitle'),
        noFiltersLabel: t('inventario.export.noFilters'),
        filters: buildFilterSummary(filters),
        columns: buildColumns(),
        rows: rows.map((r) => [
          r.epi.nombre,
          r.epi.referencia,
          r.almacen.nombre,
          r.stock,
          r.stockMinimo,
          options.estado(r),
        ]),
        footerLabel: (page, pages) => t('inventario.export.footerPage', { page, pages }),
      };
      const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
      const exportOptions = {
        fileName: `epis-stock-${date}.${format === 'excel' ? 'xlsx' : 'pdf'}`,
        // El stock no tiene columnas de fecha; el generador exige el formateador.
        formatDate: (value: Date) =>
          formatDate(
            `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`,
            locale.value,
          ),
      };

      if (format === 'excel') {
        await generateInventarioListExcel(input, exportOptions);
      } else {
        await generateInventarioListPdf(input, exportOptions);
      }
      $q.notify({ type: 'positive', color: 'teal-9', message: t('inventario.export.success') });
    } catch (error) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('inventario.export.error')),
      });
    } finally {
      exporting.value = false;
    }
  }

  return { exporting, exportStock };
}
