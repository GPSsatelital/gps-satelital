import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { hoyISO } from "../utils/fecha";
import { estadoPropiaAlDevolver, ordenTallerAbierta } from "../utils/prestamoReemplazo";

// Préstamos de reemplazo (TEMA B): a un cliente se le vara la moto → se le presta otra del
// pool. El swap mueve el contrato del que pide a la placa prestada (GPS correcto) y se guarda
// la placa original para devolverla cuando su moto salga del taller.
export type PrestamoReemplazo = {
  id: string;
  contrato_id: string;
  moto_prestada_id: string;
  moto_original_id: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  tarifa_dia: number;
  estado: "activo" | "cerrado";
  creado_por: string | null;
  created_at: string;
  moto_prestada_estado_previo: string | null;
};

/**
 * A qué MOTO pertenece el dinero de un contrato, para efectos de portafolio (grupo).
 *
 * El grupo se deriva `contrato → moto → grupo`, y el préstamo cambia `contratos.moto_id` a la
 * placa prestada. Sin esta función, mientras dura el préstamo TODOS los pagos del contrato —
 * incluidos los de meses anteriores — se le acreditan al portafolio de la moto prestada:
 * medido en prueba, un pago del 13-jul de un cliente de COSTA pasó a contar para PRADERA.
 * Con 4 portafolios que rinden cuentas por separado, eso descuadra los informes de los socios.
 *
 * La plata del CONTRATO siempre es del portafolio de la moto ORIGINAL: el préstamo es un favor
 * temporal, no un traspaso de inversión.
 *
 * EXCEPCIÓN — el alquiler de la prestada (regla del dueño, 30-jul-2026: "nunca se pueden mezclar
 * las cuentas"). Ese ingreso es de la moto PRESTADA: es la que se está usando y desgastando, y su
 * portafolio es el que la puso. Antes caía en el portafolio de la moto original, así que el socio
 * prestaba la moto y el ingreso se lo llevaba otro.
 */
export function motoDelPortafolio(
  contratoId: string,
  motoIdActual: string | null,
  prestamos: Pick<PrestamoReemplazo, "contrato_id" | "estado" | "moto_original_id" | "moto_prestada_id">[],
  tipoRegistro?: string | null,
): string | null {
  const activo = prestamos.find(p => p.contrato_id === contratoId && p.estado === "activo");
  if (!activo) return motoIdActual;
  if (tipoRegistro === "alquiler_reemplazo") return activo.moto_prestada_id ?? motoIdActual;
  return activo.moto_original_id ?? motoIdActual;
}

/**
 * A qué GRUPO (portafolio del socio) le entra la plata de un pago: pago → contrato → moto → grupo,
 * pasando siempre por `motoDelPortafolio` para no acreditarle el dinero al socio equivocado
 * mientras dura un préstamo de reemplazo.
 *
 * Estaba escrita tres veces (CajaView, CobroDiarioView y resuelta a mano en ReportesView). Vive
 * acá, pegada a `motoDelPortafolio`, para que sea UNA sola: si algún día cambia la regla del
 * portafolio, se edita en un solo lugar y no se queda una pantalla contando distinto que la caja.
 *
 * Devuelve null cuando no se puede determinar: contrato inexistente, contrato sin moto asignada o
 * moto borrada. Quien filtre por grupo debe decidir qué hace con esos — no darlos por perdidos en
 * silencio, o la suma de los grupos no va a dar el total.
 */
export function grupoDePago(
  contratoId: string,
  contratos: { id: string; moto_id: string | null }[],
  motos: { id: string; grupo: string }[],
  prestamos: Pick<PrestamoReemplazo, "contrato_id" | "estado" | "moto_original_id" | "moto_prestada_id">[],
  tipoRegistro?: string | null,
): string | null {
  const c = contratos.find(ct => ct.id === contratoId);
  if (!c) return null;
  const motoId = motoDelPortafolio(contratoId, c.moto_id, prestamos, tipoRegistro);
  return motos.find(mo => mo.id === motoId)?.grupo ?? null;
}

/**
 * Deja constancia en `contratos_auditoria` de que la placa del contrato cambió por un préstamo.
 *
 * `contratos.moto_id` es el dato del que cuelga TODO (placa, grupo/portafolio, GPS, a qué socio
 * se le acredita el recaudo) y el préstamo lo cambia. Sin este rastro, mirando el contrato meses
 * después no hay forma de saber que anduvo en otra moto ni cuándo. Se guardan las PLACAS, no los
 * identificadores, para que se pueda leer sin consultar la base.
 */
async function auditarCambioDeMoto(
  contratoId: string, motoAntes: string | null, motoDespues: string | null,
  editadoPor: string | null, motivo: string,
) {
  const ids = [motoAntes, motoDespues].filter(Boolean) as string[];
  const { data: motos } = await supabase.from("motos").select("id, placa").in("id", ids);
  const placa = (id: string | null) => motos?.find(m => m.id === id)?.placa ?? "—";
  await supabase.from("contratos_auditoria").insert({
    contrato_id: contratoId,
    campo: `moto_id (${motivo})`,
    valor_anterior: placa(motoAntes),
    valor_nuevo: placa(motoDespues),
    editado_por: editadoPor,
  });
}

/** Lo que vale el día de la moto prestada (regla del dueño, 30-jul). El acta del préstamo dice este mismo valor. */
export const TARIFA_PRESTAMO_DIA = 27000;

export function usePrestamos() {
  const [prestamos, setPrestamos] = useState<PrestamoReemplazo[]>([]);
  const [loading, setLoading] = useState(true);
  // Nombre de canal ÚNICO por instancia del hook: si dos componentes montados a la vez
  // (ej. InmovilizacionesView + ModalPrestarReemplazo) usan un nombre fijo, el 2º .on()
  // sobre el mismo canal ya suscrito revienta ("cannot add callbacks after subscribe()")
  // y tumba la app. El sufijo aleatorio evita la colisión.
  const [chId] = useState(() => Math.random().toString(36).slice(2));

  async function fetchAll() {
    const { data } = await supabase.from("prestamos_reemplazo").select("*").order("created_at", { ascending: false });
    setPrestamos((data ?? []) as PrestamoReemplazo[]);
    setLoading(false);
  }

  useEffect(() => {
    fetchAll();
    const ch = supabase
      .channel(`prestamos_reemplazo_ch_${chId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "prestamos_reemplazo" }, fetchAll)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const prestamoActivoDeContrato = (contratoId: string) =>
    prestamos.find(p => p.contrato_id === contratoId && p.estado === "activo") ?? null;
  const prestamoActivoDeMoto = (motoId: string) =>
    prestamos.find(p => p.moto_prestada_id === motoId && p.estado === "activo") ?? null;

  // Prestar: el contrato del que pide (contratoId) pasa a andar en la placa prestada.
  // La moto original (la suya, en taller) queda guardada para devolverla. GPS/ubicación
  // quedan correctos porque el contrato Activo apunta a la placa que realmente usa.
  async function prestarReemplazo(
    contratoId: string, motoPrestadaId: string, motoOriginalId: string | null,
    creadoPor: string, tarifaDia = TARIFA_PRESTAMO_DIA,
  ) {
    // Estado previo de la prestada (Disponible o Recuperada) — se guarda para restaurarlo EXACTO
    // al devolverla; si no, una moto que salió del pool Disponible volvería mal como Recuperada.
    const { data: motoPrest } = await supabase.from("motos").select("estado").eq("id", motoPrestadaId).single();
    const estadoPrevio = motoPrest?.estado ?? "Disponible";

    // 1. REGISTRO PRIMERO — es lo único que guarda cuál era su placa. Antes el swap iba antes
    //    del insert: si el insert fallaba (red, RLS), el contrato quedaba apuntando a la placa
    //    prestada SIN ninguna fila que dijera a cuál volver, y la UI ni siquiera ofrecía
    //    "Devolver". Registrando primero, cualquier fallo posterior deja el rastro intacto.
    const { data: prest, error: errP } = await supabase.from("prestamos_reemplazo").insert({
      contrato_id: contratoId, moto_prestada_id: motoPrestadaId, moto_original_id: motoOriginalId,
      tarifa_dia: tarifaDia, creado_por: creadoPor, moto_prestada_estado_previo: estadoPrevio,
    }).select("id").single();
    if (errP) return { error: errP.message };

    // 2. Swap: el contrato apunta ahora a la placa prestada.
    const { error: errC } = await supabase.from("contratos").update({ moto_id: motoPrestadaId }).eq("id", contratoId);
    if (errC) {
      // No dejar un préstamo "activo" fantasma sobre un contrato que nunca se swapeó.
      await supabase.from("prestamos_reemplazo").delete().eq("id", prest.id);
      return { error: errC.message };
    }
    await auditarCambioDeMoto(contratoId, motoOriginalId, motoPrestadaId, creadoPor, "préstamo de reemplazo");

    // 3. La prestada queda Asignada (en uso por el que pide).
    const { error: errM } = await supabase.from("motos").update({ estado: "Asignada" }).eq("id", motoPrestadaId);
    if (errM) return { error: errM.message };
    // 4. La suya (original) queda fuera de servicio. Si YA estaba retenida por una causa propia
    //    (Fiscalía / Tránsito / Garantía) se RESPETA ese estado: pisarlo con "Mantenimiento"
    //    disparaba el candado de la mig 075 (`limpiar_retencion_al_salir`), que borra
    //    retencion_fecha, retencion_numero_caso y retencion_detalle al dejar de estar retenida.
    //    O sea: marcar la moto en Garantía con su número de caso y después prestar un reemplazo
    //    hacía desaparecer ese número de la ficha, y la moto pasaba a verse como "En taller".
    //    Solo se manda a taller la que no traía una causa propia (ej. se varó estando Asignada).
    if (motoOriginalId) {
      const { data: orig } = await supabase.from("motos").select("estado").eq("id", motoOriginalId).single();
      const yaRetenida = ["Fiscalia", "Transito", "Garantia"].includes(orig?.estado ?? "");
      if (!yaRetenida) {
        const { error: errO } = await supabase.from("motos").update({ estado: "Mantenimiento" }).eq("id", motoOriginalId);
        if (errO) return { error: errO.message };
      }
    }
    return { error: null };
  }

  // Devolver: el contrato vuelve a su placa original, la prestada regresa al pool y se cierra el
  // préstamo. La propia queda con el cliente solo si ya está lista (D-119): si sigue en el taller o
  // retenida, se queda así hasta que el taller la finalice o la liberen.
  async function devolverReemplazo(prestamoId: string) {
    const p = prestamos.find(x => x.id === prestamoId);
    if (!p) return { error: "Préstamo no encontrado." };
    if (p.moto_original_id) {
      // D-119: antes de escribir nada se mira si la moto propia ya está lista. Si no se puede saber,
      // no se da por hecho que está «con el cliente»: se corta y la ventana ofrece reintentar.
      const [{ data: orig, error: eO }, { data: ordenes, error: eT }] = await Promise.all([
        supabase.from("motos").select("estado").eq("id", p.moto_original_id).maybeSingle(),
        supabase.from("taller").select("moto_id, estado_tecnico, fecha_ingreso")
          .eq("moto_id", p.moto_original_id).neq("estado_tecnico", "Finalizado"),
      ]);
      const eLeer = eO ?? eT;
      if (eLeer) return { error: "No se pudo revisar si su moto sigue en el taller: " + eLeer.message };
      const estadoPropia = estadoPropiaAlDevolver(orig?.estado, !!ordenTallerAbierta(p.moto_original_id, ordenes ?? []));

      const { error: e1 } = await supabase.from("contratos").update({ moto_id: p.moto_original_id }).eq("id", p.contrato_id);
      if (e1) return { error: e1.message };
      await auditarCambioDeMoto(p.contrato_id, p.moto_prestada_id, p.moto_original_id, p.creado_por, "devolución del reemplazo");
      if (estadoPropia !== orig?.estado) {
        const { error: e2 } = await supabase.from("motos").update({ estado: estadoPropia }).eq("id", p.moto_original_id);
        if (e2) return { error: e2.message };
      }
    }
    // La prestada vuelve a SU estado previo: Disponible si venía del pool disponible, Recuperada si
    // estaba retenida (desde ahí se resuelve su dueño). Fallback Recuperada para préstamos viejos.
    const estadoDestino = p.moto_prestada_estado_previo ?? "Recuperada";
    const { error: e3 } = await supabase.from("motos").update({ estado: estadoDestino }).eq("id", p.moto_prestada_id);
    if (e3) return { error: e3.message };
    const { error } = await supabase.from("prestamos_reemplazo")
      .update({ estado: "cerrado", fecha_fin: hoyISO() }).eq("id", prestamoId);
    return { error: error?.message ?? null };
  }

  return { prestamos, loading, prestamoActivoDeContrato, prestamoActivoDeMoto, prestarReemplazo, devolverReemplazo };
}
