import type { ElemInventarioForm, TipoElemInventarioId } from '@/stores/elemsInventario';
import { todayLocal } from '@/utils/date';

// Copia profunda del formulario guardado con los datos propios de cada unidad reiniciados
// (incluidos los campos de solo lectura; kmsIniciales y horasIniciales sí se copian).
// No muta el original; la imagen no forma parte del formulario.
// Los planes asignados (planMantenimientoId, itvPlanId) se conservan tal cual vía la copia profunda;
// si el plan se desactivó, el backend responde 422 al guardar y el usuario elige otro.
export function buildDuplicateForm(
  detailForm: ElemInventarioForm,
  referencia: string,
  tipoId: TipoElemInventarioId,
): ElemInventarioForm {
  const copy = JSON.parse(JSON.stringify(detailForm)) as ElemInventarioForm;
  copy.referencia = referencia.trim();
  copy.nSerie = null;
  copy.estadoId = 1;
  copy.fechaAlta = todayLocal();
  copy.fechaBaja = null;
  copy.motivoBaja = null;
  if (tipoId === 1 && copy.vehiculo) {
    copy.vehiculo.matricula = null;
    // Campos de solo lectura: los calcula el backend para el nuevo elemento.
    copy.vehiculo.kmsActuales = null;
    copy.vehiculo.horasActuales = null;
  }
  if (tipoId === 2 && copy.maquinaria) {
    // Campos de solo lectura: los calcula el backend para el nuevo elemento.
    copy.maquinaria.kmsActuales = null;
    copy.maquinaria.horasActuales = null;
  }
  return copy;
}
