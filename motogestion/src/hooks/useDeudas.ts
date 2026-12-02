import { supabase } from "../lib/supabase";
import { createTableStore } from "./createTableStore";

// 'migracion' (mig 090): saldo que el cliente traía del sistema viejo de Excel. Existe porque el
// funcionario no tenía dónde marcarlo y lo escribía en la descripción — se encontraron 19 formas
// distintas de decir lo mismo ("EXCEL VIEJO", "EXCELO VIEJO", "Viene del EXCEL SISTEMA VIEJO"...).
// Es una sola cifra ya calculada en el arqueo, NO una semana que se pueda partir en tarifa+ahorro.
// Cada concepto tiene un DESTINO: a dónde vuelve la plata cuando el cliente la paga (mig 131,
// catálogo `zala.conceptos_deuda`). Arriendo y saldos → al socio de la moto · alquiler de la
// prestada → al socio de ESA moto · lo que la empresa adelantó (lavada, repuesto, grúa, daño,
// fotomulta) → vuelve a la empresa · multas → ingreso de la empresa.
// Si aparece una deuda que no cabe en la lista, se le crea concepto propio: cuando la gente no
// puede marcar lo que es, escribe a mano y todo termina en "otro" (pasó con 12 deudas y $3,6M).
export type ConceptoDeuda =
  | "tarifa_atrasada" | "daño_vehiculo" | "prestamo_repuesto" | "prestamo_eventualidad"
  | "fotomulta" | "multa_recoleccion" | "migracion" | "lavada"
  | "alquiler_reemplazo" | "saldo_liquidacion" | "base_inicial" | "multa" | "otro";
export type EstadoDeuda = "pendiente" | "en_convenio" | "pagada" | "rodada";  // rodada: pasó a las semanas del final (D-044, mig 191)

export type Deuda = {
  id: string;
  contrato_id: string;
  concepto: ConceptoDeuda;
  descripcion: string;
  monto: number;
  monto_pendiente: number;
  estado: EstadoDeuda;
  registrado_por: string | null;
  /** A cuál convenio entró esta deuda (mig 124). Se conserva aunque el convenio termine: es el
   *  rastro, no el estado. null = nunca entró a ninguno. Lo escriben los disparadores de la BD. */
  convenio_id: string | null;
  created_at: string;
};

const deudasStore = createTableStore<Deuda>("deudas");

export function useDeudas() {
  const { data: deudas, loading, error } = deudasStore.useStore();

  // Devuelve también el `id` de la deuda creada, para que quien la origina (ej. una orden de
  // taller) pueda quedar ligado a ella. `maybeSingle` y no `single`: si la política de lectura
  // no deja ver la fila recién insertada, el insert YA quedó hecho y no debe reportarse como
  // error (un reintento la duplicaría); simplemente no se obtiene el id.
  async function registrarDeuda(contratoId: string, concepto: ConceptoDeuda, descripcion: string, monto: number, registradoPor: string) {
    const { data, error } = await supabase.from("deudas").insert({
      contrato_id: contratoId,
      concepto,
      descripcion,
      monto,
      monto_pendiente: monto,
      estado: "pendiente",
      registrado_por: registradoPor,
    }).select("id").maybeSingle();
    return { error: error?.message ?? null, id: (data?.id as string | undefined) ?? null };
  }

  async function marcarDeudaPagada(id: string) {
    const { error } = await supabase.from("deudas").update({ estado: "pagada", monto_pendiente: 0 }).eq("id", id);
    return { error: error?.message ?? null };
  }

  async function actualizarMontoPendiente(id: string, montoPendiente: number) {
    const estado = montoPendiente <= 0 ? "pagada" : "en_convenio";
    const { error } = await supabase.from("deudas").update({ monto_pendiente: montoPendiente, estado }).eq("id", id);
    return { error: error?.message ?? null };
  }

  async function editarDeuda(
    deudaActual: Deuda,
    cambios: { concepto: ConceptoDeuda; descripcion: string; monto: number; monto_pendiente: number },
    editadoPor: string,
  ) {
    // Si el nuevo pendiente llega a 0, se marca pagada — igual que actualizarMontoPendiente.
    // Si ya estaba en convenio y sigue con saldo, conserva ese estado en vez de pisarlo con "pendiente".
    const estado = cambios.monto_pendiente <= 0
      ? "pagada"
      : deudaActual.estado === "en_convenio" ? "en_convenio" : "pendiente";

    const { error } = await supabase.from("deudas").update({ ...cambios, estado }).eq("id", deudaActual.id);
    if (error) return { error: error.message, avisoRastro: null };

    const filas: { contrato_id: string; deuda_id: string; campo: string; valor_anterior: string; valor_nuevo: string; editado_por: string }[] = [];
    if (cambios.concepto !== deudaActual.concepto) {
      filas.push({ contrato_id: deudaActual.contrato_id, deuda_id: deudaActual.id, campo: "Deuda: concepto", valor_anterior: deudaActual.concepto, valor_nuevo: cambios.concepto, editado_por: editadoPor });
    }
    if (cambios.descripcion !== deudaActual.descripcion) {
      filas.push({ contrato_id: deudaActual.contrato_id, deuda_id: deudaActual.id, campo: "Deuda: descripción", valor_anterior: deudaActual.descripcion, valor_nuevo: cambios.descripcion, editado_por: editadoPor });
    }
    if (cambios.monto !== deudaActual.monto) {
      filas.push({ contrato_id: deudaActual.contrato_id, deuda_id: deudaActual.id, campo: "Deuda: monto original", valor_anterior: String(deudaActual.monto), valor_nuevo: String(cambios.monto), editado_por: editadoPor });
    }
    if (cambios.monto_pendiente !== deudaActual.monto_pendiente) {
      filas.push({ contrato_id: deudaActual.contrato_id, deuda_id: deudaActual.id, campo: "Deuda: monto pendiente", valor_anterior: String(deudaActual.monto_pendiente), valor_nuevo: String(cambios.monto_pendiente), editado_por: editadoPor });
    }
    // La notica del cambio (quién, cuándo, cómo estaba). Antes el error se ignoraba: a los
    // supervisores con permiso de editar deudas pero no contratos la base no los dejaba escribirla
    // y el cambio quedaba sin rastro, sin aviso (mig 231, 1-dic-2026). Si la base todavía no
    // tiene la columna `deuda_id`, se escribe sin ella.
    let avisoRastro: string | null = null;
    if (filas.length > 0) {
      let r = await supabase.from("contratos_auditoria").insert(filas);
      if (r.error && /deuda_id/.test(r.error.message)) {
        r = await supabase.from("contratos_auditoria").insert(filas.map(({ deuda_id: _sinColumna, ...f }) => f));
      }
      if (r.error) avisoRastro = `La deuda se guardó, pero no quedó la notica del cambio en el historial (${r.error.message}). Avísale al administrador.`;
    }

    return { error: null, avisoRastro };
  }

  async function eliminarDeuda(id: string) {
    const { error } = await supabase.from("deudas").delete().eq("id", id);
    return { error: error?.message ?? null };
  }

  return { deudas, loading, error, registrarDeuda, marcarDeudaPagada, actualizarMontoPendiente, editarDeuda, eliminarDeuda };
}
