import type { TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { EpiPedido } from '@/stores/episPedidos';
import { formatDate, formatDateTime, nowLocalDateTime } from '@/utils/date';
import { formatEuros } from '@/utils/epi-pedido-presentacion';
import { loadPdfMake } from '@/utils/inventario-pdf';

export interface EpiPedidoPdfLabels {
  title: string;
  estado: string;
  fecha: string;
  fechaPrevista: string;
  referenciaProveedor: string;
  proveedor: string;
  almacen: string;
  descripcion: string;
  observaciones: string;
  epi: string;
  referencia: string;
  cantidad: string;
  precioUnitario: string;
  importe: string;
  total: string;
  recibida: string;
  cancelado: (fecha: string) => string;
  motivo: (motivo: string) => string;
  generatedAt: (fecha: string) => string;
  footerPage: (page: number, pages: number) => string;
}

const COLOR_PRIMARY = '#00695c';
const COLOR_BORDER = '#b0bec5';
const COLOR_LABEL_BG = '#eceff1';
const COLOR_MUTED = '#607d8b';
const EMPTY = '—';

const TABLE_LAYOUT = {
  hLineColor: () => COLOR_BORDER,
  vLineColor: () => COLOR_BORDER,
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
};

function buildDefinition(
  pedido: EpiPedido,
  labels: EpiPedidoPdfLabels,
  locale: string,
): TDocumentDefinitions {
  const label = (text: string): TableCell => ({
    text,
    bold: true,
    fillColor: COLOR_LABEL_BG,
    margin: [4, 2, 4, 2],
  });
  const value = (text: string | null, colSpan = 1): TableCell => ({
    text: text || EMPTY,
    colSpan,
    margin: [4, 2, 4, 2],
  });
  const head = (text: string, alignment: 'left' | 'right' = 'left'): TableCell => ({
    text,
    alignment,
    bold: true,
    color: '#ffffff',
    fillColor: COLOR_PRIMARY,
    margin: [4, 2, 4, 2],
  });
  const cell = (text: string, alignment: 'left' | 'right' = 'left'): TableCell => ({
    text,
    alignment,
    margin: [4, 2, 4, 2],
  });

  const cancelacion = pedido.fechaCancelacion
    ? [
        {
          text: [
            {
              text: labels.cancelado(formatDateTime(pedido.fechaCancelacion, locale)),
              bold: true,
            },
            pedido.motivoCancelacion ? `\n${labels.motivo(pedido.motivoCancelacion)}` : '',
          ],
          margin: [0, 0, 0, 10] as [number, number, number, number],
        },
      ]
    : [];

  return {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [40, 40, 40, 50],
    defaultStyle: { font: 'Roboto', fontSize: 9 },
    info: { title: `${labels.title} ${pedido.codigo}` },
    content: [
      {
        columns: [
          {
            width: '*',
            text: `${labels.title} ${pedido.codigo}`,
            fontSize: 18,
            bold: true,
            color: COLOR_PRIMARY,
          },
          {
            width: 'auto',
            text: `${labels.estado}: ${pedido.estado.nombre}`,
            fontSize: 11,
            bold: true,
            color: COLOR_MUTED,
            margin: [0, 6, 0, 0],
          },
        ],
        margin: [0, 0, 0, 14],
      },
      ...cancelacion,
      {
        margin: [0, 0, 0, 12],
        table: {
          widths: [90, '*', 90, '*'],
          body: [
            [
              label(labels.proveedor),
              value(pedido.proveedor.nombre),
              label(labels.almacen),
              value(pedido.almacen.nombre),
            ],
            [
              label(labels.fecha),
              value(formatDate(pedido.fecha, locale)),
              label(labels.fechaPrevista),
              value(formatDate(pedido.fechaPrevista, locale)),
            ],
            [label(labels.referenciaProveedor), value(pedido.referenciaProveedor, 3), {}, {}],
            [label(labels.descripcion), value(pedido.descripcion, 3), {}, {}],
            [label(labels.observaciones), value(pedido.observaciones, 3), {}, {}],
          ],
        },
        layout: TABLE_LAYOUT,
      },
      {
        table: {
          widths: ['*', 90, 50, 70, 70],
          headerRows: 1,
          dontBreakRows: true,
          body: [
            [
              head(labels.epi),
              head(labels.referencia),
              head(labels.cantidad, 'right'),
              head(labels.precioUnitario, 'right'),
              head(labels.importe, 'right'),
            ],
            ...pedido.lineas.map((linea) => [
              linea.recepcion
                ? {
                    stack: [
                      linea.epi.nombre,
                      {
                        text: `${labels.recibida}: ${formatDateTime(linea.recepcion.fecha, locale)}`,
                        fontSize: 8,
                        color: COLOR_MUTED,
                      },
                    ],
                    margin: [4, 2, 4, 2] as [number, number, number, number],
                  }
                : cell(linea.epi.nombre),
              cell(linea.epi.referencia ?? EMPTY),
              cell(linea.cantidad.toLocaleString(locale), 'right'),
              cell(formatEuros(linea.precioUnitario, locale), 'right'),
              cell(formatEuros(linea.importe, locale), 'right'),
            ]),
            [
              { text: labels.total, colSpan: 4, alignment: 'right', bold: true },
              {},
              {},
              {},
              { text: formatEuros(pedido.total, locale), alignment: 'right', bold: true },
            ],
          ],
        },
        layout: TABLE_LAYOUT,
      },
    ],
    footer: (currentPage, pageCount) => ({
      margin: [40, 12, 40, 0],
      columns: [
        {
          text: labels.generatedAt(formatDateTime(nowLocalDateTime(), locale)),
          fontSize: 8,
          color: COLOR_MUTED,
        },
        {
          text: labels.footerPage(currentPage, pageCount),
          fontSize: 8,
          color: COLOR_MUTED,
          alignment: 'right',
        },
      ],
    }),
  };
}

export async function generateEpiPedidoPdf(
  pedido: EpiPedido,
  labels: EpiPedidoPdfLabels,
  locale: string,
): Promise<void> {
  const pdfMake = await loadPdfMake();
  const fileName = `pedido-${pedido.codigo.replace(/[^A-Za-z0-9._-]+/g, '_')}.pdf`;
  await pdfMake.createPdf(buildDefinition(pedido, labels, locale)).download(fileName);
}
