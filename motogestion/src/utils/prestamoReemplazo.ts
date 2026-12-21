// El préstamo de reemplazo visto desde las pantallas: quién anda en una moto prestada, de quién es
// la moto que quedó guardada y cuánto va del alquiler. Funciones puras, aparte de las vistas, para
// que todas digan lo mismo y queden cubiertas por `npm test`.
//
// Por qué hace falta (3-dic-2026, caso BRYAN BOCANEGRA / MAURICIO POLO): mientras dura el préstamo,
// `contratos.moto_id` apunta a la moto PRESTADA. Toda pantalla que dibuja la placa del contrato
// mostraba la prestada como si fuera la del cliente, y su moto propia aparecía sin dueño. Así se
// terminó entregando una moto que tenía cliente.
import { prestamoActivoDeOriginal } from "./taller";

export { prestamoActivoDeOriginal };

type PrestamoBase = { contrato_id: string; estado: string; moto_prestada_id: string; moto_original_id: string | null };

/**
 * ¿Este contrato anda en una moto PRESTADA? Sí, cuando tiene un préstamo de reemplazo activo.
 * Es la única regla: toda marca de «prestada» en pantalla sale de acá.
 */
export function prestamoActivoDelContrato<P extends PrestamoBase>(contratoId: string, prestamos: P[]): P | null {
  return prestamos.find(p => p.estado === "activo" && p.contrato_id === contratoId) ?? null;
}

/** El préstamo activo en el que ESTA moto es la prestada (la que el cliente usa mientras arreglan la suya). */
export function prestamoActivoDePrestada<P extends PrestamoBase>(motoId: string, prestamos: P[]): P | null {
  return prestamos.find(p => p.estado === "activo" && p.moto_prestada_id === motoId) ?? null;
}

/**
 * Las placas por las que se tiene que poder encontrar un contrato: la que usa hoy y, si anda en una
 * prestada, también la de su moto propia. Sin la segunda, buscar la placa del contrato no encontraba
 * al cliente mientras durara el préstamo.
 */
export function placasDelContrato<P extends PrestamoBase>(
  contrato: { id: string; moto_id: string | null },
  motos: { id: string; placa: string }[],
  prestamos: P[],
): string[] {
  const placas: string[] = [];
  const actual = contrato.moto_id ? motos.find(m => m.id === contrato.moto_id) : null;
  if (actual) placas.push(actual.placa);
  const p = prestamoActivoDelContrato(contrato.id, prestamos);
  const propia = p?.moto_original_id ? motos.find(m => m.id === p.moto_original_id) : null;
  if (propia && propia.placa !== actual?.placa) placas.push(propia.placa);
  return placas;
}

/** ¿Alguna de las placas del contrato contiene lo que se escribió en el buscador? (`q` ya en minúsculas) */
export function contratoTienePlaca<P extends PrestamoBase>(
  contrato: { id: string; moto_id: string | null },
  motos: { id: string; placa: string }[],
  prestamos: P[],
  q: string,
): boolean {
  return placasDelContrato(contrato, motos, prestamos).some(pl => pl.toLowerCase().includes(q));
}

/** Retenida por una causa propia: `prestarReemplazo` no le pisa este estado, y devolver tampoco. */
const RETENIDA_POR_CAUSA_PROPIA = ["Fiscalia", "Transito", "Garantia"] as const;
type RetenidaPorCausaPropia = typeof RETENIDA_POR_CAUSA_PROPIA[number];

export type EstadoPropiaAlDevolver = "Asignada" | "Mantenimiento" | RetenidaPorCausaPropia;

/**
 * La orden de taller de esta moto que todavía no está «Finalizado» (la más vieja), o null.
 * «Abierta» se mide igual que en Motos y en Taller: por `estado_tecnico`, no por la fecha de salida.
 */
export function ordenTallerAbierta<O extends { moto_id: string; estado_tecnico: string; fecha_ingreso: string }>(
  motoId: string, ordenes: O[],
): O | null {
  return ordenes
    .filter(o => o.moto_id === motoId && o.estado_tecnico !== "Finalizado")
    .sort((a, b) => a.fecha_ingreso.localeCompare(b.fecha_ingreso))[0] ?? null;
}

/**
 * En qué estado queda la moto PROPIA del cliente al devolver la prestada (D-119, 21-dic-2026).
 *
 * «Devolver» la marcaba siempre «Asignada» (con el cliente). Recibir la prestada no quiere decir que
 * la propia esté lista: el 21-dic la IGC58I quedó «con el cliente» con su orden «Daño en el motor»
 * abierta y la moto guardada en la empresa (pasó en 8 de 30 préstamos).
 * - Retenida por Fiscalía, Tránsito o Garantía: se queda así.
 * - Con una orden de taller abierta: «Mantenimiento». Cuando el taller la finaliza, `finalizarProceso`
 *   la pone «Asignada» sola, porque el contrato activo ya apunta a ella.
 * - Si no: «Asignada», como siempre.
 */
export function estadoPropiaAlDevolver(estadoActual: string | null | undefined, tieneOrdenAbierta: boolean): EstadoPropiaAlDevolver {
  const retenida = RETENIDA_POR_CAUSA_PROPIA.find(e => e === estadoActual);
  if (retenida) return retenida;
  return tieneOrdenAbierta ? "Mantenimiento" : "Asignada";
}

export type PagoDeAlquiler ={ contrato_id: string; tipo_registro: string | null; estado: string; fecha: string; valor: number };

/**
 * Cuánto va del alquiler de la moto prestada ($27.000/día, regla del dueño 30-jul-2026): días desde
 * que empezó (mínimo 1) × tarifa, menos los pagos `alquiler_reemplazo` del contrato desde esa fecha
 * que no estén rechazados. Los pagos por confirmar cuentan como pagados.
 *
 * Es la cuenta que vivía dentro de Inmovilizaciones (ahí se cobra y se devuelve la prestada); se
 * mudó acá sin cambiarle nada para que el recuadro del cliente diga la misma cifra.
 * No es parte de «Debe hoy» (`loQueDebe`): el alquiler se cobra aparte de la cuota del contrato.
 */
export function cuentaAlquiler(
  p: { contrato_id: string; fecha_inicio: string; fecha_fin: string | null; tarifa_dia: number },
  pagos: PagoDeAlquiler[],
  hoy: string,
): { dias: number; generado: number; pagado: number; saldo: number } {
  const hasta = p.fecha_fin ?? hoy;
  const dias = Math.max(1, Math.round(
    (new Date(hasta + "T00:00:00").getTime() - new Date(p.fecha_inicio + "T00:00:00").getTime()) / 86400000,
  ));
  const generado = dias * p.tarifa_dia;
  const pagado = pagos
    .filter(x => x.contrato_id === p.contrato_id && x.tipo_registro === "alquiler_reemplazo"
      && x.estado !== "Rechazado" && x.fecha >= p.fecha_inicio)
    .reduce((s, x) => s + x.valor, 0);
  return { dias, generado, pagado, saldo: Math.max(generado - pagado, 0) };
}
