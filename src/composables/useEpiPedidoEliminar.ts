import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useEpisPedidosStore, type EpiPedido } from '@/stores/episPedidos';
import { getApiErrorMessage } from '@/utils/api-error';

// Confirmación y borrado de un pedido, compartido por el listado y la página del pedido.
export function useEpiPedidoEliminar(onDeleted: () => void) {
  const $q = useQuasar();
  const { t } = useI18n();
  const store = useEpisPedidosStore();

  async function remove(pedido: EpiPedido) {
    try {
      await store.deletePedido(pedido.id);
      $q.notify({ type: 'positive', color: 'teal-9', message: t('episPedidos.eliminar.success') });
      onDeleted();
    } catch (error) {
      $q.notify({
        type: 'negative',
        color: 'red-9',
        message: getApiErrorMessage(error, t('episPedidos.eliminar.error')),
      });
    }
  }

  return function confirmDelete(pedido: EpiPedido) {
    $q.dialog({
      title: t('episPedidos.eliminar.title'),
      message: t('episPedidos.eliminar.message', { codigo: pedido.codigo }),
      cancel: true,
      persistent: true,
    }).onOk(() => {
      void remove(pedido);
    });
  };
}
