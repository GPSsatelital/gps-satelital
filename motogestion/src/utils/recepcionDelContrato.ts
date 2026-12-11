// ¿CUÁL RECEPCIÓN ES DE ESTE CONTRATO? — decide la fecha de corte de una liquidación.
//
// Suena trivial y no lo es: muchas recepciones quedaron guardadas SOLO con la moto, sin contrato
// ni cliente. Caso real: IEW65I (ANTONIO MONTERROZA), recibida el 30-jul con sus 6 fotos y con
// `contrato_id` y `cliente_id` en null. La ficha de la moto la mostraba (busca por moto) y la
// pantalla de Inmovilizaciones no (buscaba por contrato) — así que decía "sin fecha registrada"
// aunque la fecha existía, y con eso el reloj de los 7 días marcaba 0 y no dejaba liquidar.
//
// ⚠️ POR QUÉ NO BASTA CON BUSCAR POR MOTO: hay 4 motos que se le quitaron a un cliente y se le
// entregaron a otro (IEW57I, IGC39I, RLT70H, RNG53H). Una misma placa tiene recepciones de dueños
// DISTINTOS. Colgarle a un contrato la recepción del otro corre la fecha de corte, y eso es
// cobrarle de más a uno o de menos al otro. Por eso, cuando la recepción no dice de quién es, se
// le asigna al contrato que TENÍA la moto ese día — el de fecha_entrega más reciente que ya había
// ocurrido cuando se registró la recepción.

import { fechaISO } from "./fecha";

export type RecepcionMin = {
  contrato_id: string | null;
  cliente_id: string | null;
  moto_id: string;
  created_at: string;
};

export type ContratoMin = {
  id: string;
  cliente_id: string;
  moto_id: string | null;
  fecha_entrega: string | null;
};

/**
 * La recepción más reciente que le corresponde a este contrato, o null si no hay ninguna.
 *
 * @param recepciones  todas las recepciones del sistema
 * @param contrato     el contrato que se está liquidando / mostrando
 * @param contratosDeLaMoto  TODOS los contratos que han tenido esa moto (para desempatar cuando
 *                           la recepción no dice de quién es)
 */
export function recepcionDelContrato<T extends RecepcionMin>(
  recepciones: T[],
  contrato: ContratoMin,
  contratosDeLaMoto: ContratoMin[],
): T | null {
  const candidatas = recepciones.filter(r => esDelContrato(r, contrato, contratosDeLaMoto));

  if (candidatas.length === 0) return null;
  return candidatas.slice().sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
}

/** ¿Esta recepción es de este contrato? (la regla de arriba, en un solo sitio para las dos funciones) */
function esDelContrato(r: RecepcionMin, contrato: ContratoMin, contratosDeLaMoto: ContratoMin[]): boolean {
  // 1. Enlazada a ESTE contrato: no hay duda.
  if (r.contrato_id === contrato.id) return true;
  // 2. Enlazada a OTRO contrato: es del otro dueño, no se toca.
  if (r.contrato_id != null) return false;
  if (contrato.moto_id == null || r.moto_id !== contrato.moto_id) return false;
  // 3. Sin contrato pero CON cliente: alcanza para saber de quién es.
  if (r.cliente_id != null) return r.cliente_id === contrato.cliente_id;
  // 4. Sin contrato NI cliente (el caso de IEW65I): se le asigna al contrato que tenía la moto
  //    el día en que se registró.
  return contratoQueTeniaLaMoto(contratosDeLaMoto, r.created_at.slice(0, 10)) === contrato.id;
}

export type RecepcionConDestino = RecepcionMin & { motivo?: string | null; ubicacion_destino?: string | null };

/** La moto volvió a manos del cliente: así la guarda «Devolver» (motivo «otro», destino «con_cliente»). */
export const esDevolucionAlCliente = (r: { ubicacion_destino?: string | null }) => r.ubicacion_destino === "con_cliente";

/** El día de la recepción en hora de COLOMBIA. Con `created_at.slice(0, 10)` (hora universal), la
 *  moto guardada después de las 7 p. m. quedaba con el día siguiente: un día de más para el cliente
 *  (28 recepciones así el 9-dic). */
export function diaDeLaRecepcion(r: { created_at: string }): string {
  return fechaISO(new Date(r.created_at));
}

/**
 * ¿DESDE QUÉ DÍA ESTÁ LA MOTO EN LA EMPRESA? — la fecha que se propone como CORTE de la liquidación
 * (hasta ese día se le cobra al cliente) y la que cuenta los días de retenida.
 *
 * Antes se tomaba la recepción MÁS RECIENTE, fuera lo que fuera, y fallaba de tres maneras (9-dic):
 *  · la DEVOLUCIÓN de la moto al cliente contaba como «se guardó» (RLZ95H, JAIME: guardada el 17-sep,
 *    devuelta el 2-oct → proponía el 2-oct y le daba $1.521.000 de más);
 *  · si entró dos veces seguidas (la entregó y luego se abrió la liquidación), ganaba la segunda
 *    (JORDAN: entregó el 22-sep, liquidación el 24 → le quitaba $93.000);
 *  · los movimientos de la moto PRESTADA (enlazados al mismo contrato) contaban como de la suya.
 *
 * La regla: se recorren las recepciones de la moto del contrato en orden. Una devolución cierra la
 * estadía; la PRIMERA entrada después de la última devolución es desde cuándo está en la empresa.
 * Si lo último que pasó fue la devolución, la moto está con el cliente: null, y la fecha la
 * escribe una persona (igual que cuando no hay recepción).
 */
export function entradaVigente<T extends RecepcionConDestino>(
  recepciones: T[],
  contrato: ContratoMin,
  contratosDeLaMoto: ContratoMin[],
): T | null {
  if (contrato.moto_id == null) return null;
  const suyas = recepciones
    .filter(r => r.moto_id === contrato.moto_id
      && !(r.motivo ?? "").startsWith("prestamo_")
      && esDelContrato(r, contrato, contratosDeLaMoto))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  let entrada: T | null = null;
  for (const r of suyas) {
    if (esDevolucionAlCliente(r)) entrada = null;   // se la devolvieron: esa estadía terminó
    else if (entrada === null) entrada = r;         // la primera entrada de la estadía que sigue
  }
  return entrada;
}

/**
 * ¿DE QUIÉN ES LA RECEPCIÓN QUE SE ESTÁ GUARDANDO? — del contrato que tiene la moto hoy: el Activo
 * y, si no hay, el Suspendido más reciente. Sin ninguno (moto nueva o sin dueño) no es de nadie y se
 * guarda como antes. Así nace diciendo de quién es y nadie tiene que adivinarlo al leerla: el
 * formulario de la ficha de la moto las guardaba sin contrato ni cliente (11-dic: las 5 entregas
 * voluntarias desde el 1-nov), y en una moto que pasó de un cliente a otro adivinar corre la fecha
 * de corte.
 */
export function contratoParaRecepcion<C extends ContratoMin & { estado: string }>(
  motoId: string,
  contratos: C[],
): C | null {
  const deLaMoto = contratos.filter(c => c.moto_id === motoId);
  const activo = deLaMoto.find(c => c.estado === "Activo");
  if (activo) return activo;
  const suspendidos = deLaMoto
    .filter(c => c.estado === "Suspendido")
    .sort((a, b) => (b.fecha_entrega ?? "").localeCompare(a.fecha_entrega ?? ""));
  return suspendidos[0] ?? null;
}

/**
 * De todos los contratos que han tenido esa moto, cuál la tenía en una fecha dada: el de
 * `fecha_entrega` más reciente que ya había ocurrido. Si ninguno la tenía todavía, devuelve null
 * (una recepción anterior a la primera entrega no es de nadie).
 */
function contratoQueTeniaLaMoto(contratos: ContratoMin[], fechaISO: string): string | null {
  const yaEntregados = contratos
    .filter(c => c.fecha_entrega != null && c.fecha_entrega <= fechaISO)
    .sort((a, b) => (b.fecha_entrega ?? "").localeCompare(a.fecha_entrega ?? ""));
  return yaEntregados[0]?.id ?? null;
}
