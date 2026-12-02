// LA HISTORIA DE CADA DEUDA — lo que muestra la pestaña Deudas de Cartera y de la Ficha del cliente.
//
// Por qué existe (dueño, 1-dic-2026): la pestaña solo mostraba las deudas `pendiente`. Cuando una
// deuda «pasaba a otro lado» (entraba a un acuerdo, se pagaba o se quitaba) desaparecía de la vista
// y no quedaba rastro de lo que le pasó: 105 contratos vivos con deudas veían la pestaña vacía.
//
// 🔴 SOLO LO SEGURO (decisión del dueño, 1-dic): la base NO guarda con qué pago se pagó cada deuda
// (el pago dice «$30.000 a deudas», no a cuál) ni la fecha en que quedó pagada. Esta historia NO lo
// adivina por el orden del motor: dice solo lo que la base tiene escrito.
//
// No es una cuenta nueva: «por cobrar hoy» es la suma de lo que les falta a las deudas `pendiente`,
// la misma que la pestaña mostraba antes y la misma de `loQueDebe().deudas`.

import type { Deuda } from "../hooks/useDeudas";
import type { Convenio } from "../hooks/useConvenios";

/** Un renglón de `contratos_auditoria` sobre deudas: «Deuda: …» (cambio a mano) o «Deuda ELIMINADA». */
export type NotaDeuda = {
  id: string;
  contrato_id: string;
  /** De cuál deuda es (mig 231). Las notas de antes no lo dicen: quedan en null. */
  deuda_id: string | null;
  campo: string;
  valor_anterior: string | null;
  valor_nuevo: string | null;
  created_at: string;
  editado_por: string | null;
};

export const ETIQUETA_CONCEPTO: Record<string, string> = {
  tarifa_atrasada: "Tarifa atrasada",
  daño_vehiculo: "Daño al vehículo",
  prestamo_repuesto: "Préstamo de repuestos",
  prestamo_eventualidad: "Préstamo por eventualidad",
  fotomulta: "Fotomulta",
  multa_recoleccion: "Multa por recolección",
  migracion: "Saldo del sistema viejo",
  lavada: "Lavada",
  alquiler_reemplazo: "Alquiler de la moto prestada",
  saldo_liquidacion: "Saldo de liquidación",
  base_inicial: "Base inicial",
  multa: "Multa",
  otro: "Otro",
};

export function etiquetaConcepto(concepto: string): string {
  return ETIQUETA_CONCEPTO[concepto] ?? concepto.replace(/_/g, " ");
}

export const esNotaDeQuitada = (n: NotaDeuda) => n.campo === "Deuda ELIMINADA";
// «Deuda: …» las escribe la app al editar; otras como «Deuda nueva» o «Deuda «migracion»
// (corrección a mano)» son de correcciones hechas con SQL. Todas son cambios a mano.
export const esNotaDeCambio = (n: NotaDeuda) => n.campo.startsWith("Deuda") && !esNotaDeQuitada(n);

// ── Las quitadas ─────────────────────────────────────────────────────────────────────────────
// La deuda ya no existe: lo único que queda es el renglón que escribe el disparador de la mig 189,
// con este formato exacto:
//   «lavada — Lavada del vehículo al recibirlo · pendiente $15.000 de $15.000 · estaba pendiente · creada el 16/11/2026»

export type DeudaQuitada = {
  nota: NotaDeuda;
  /** El texto completo, por si el formato no se pudo leer. */
  texto: string;
  concepto: string | null;
  descripcion: string | null;
  pendiente: number | null;
  monto: number | null;
  estaba: string | null;
  /** dd/mm/aaaa, tal como lo escribió la base. */
  creadaEl: string | null;
};

const pesos = (s: string) => Number(s.replace(/\./g, ""));

export function leerQuitada(nota: NotaDeuda): DeudaQuitada {
  const texto = nota.valor_anterior ?? "";
  const m = texto.match(/^(.+?) — (.*) · pendiente \$([\d.]+) de \$([\d.]+) · estaba (\S+) · creada el (\d{2}\/\d{2}\/\d{4})$/);
  if (!m) return { nota, texto, concepto: null, descripcion: null, pendiente: null, monto: null, estaba: null, creadaEl: null };
  return {
    nota, texto,
    concepto: m[1],
    descripcion: m[2] === "(sin descripción)" ? "" : m[2],
    pendiente: pesos(m[3]),
    monto: pesos(m[4]),
    estaba: m[5],
    creadaEl: m[6],
  };
}

// ── Los grupos ───────────────────────────────────────────────────────────────────────────────

export type DeudasAgrupadas = {
  porCobrar: Deuda[];
  enAcuerdo: Deuda[];
  rodadas: Deuda[];
  pagadas: Deuda[];
  quitadas: DeudaQuitada[];
  /** Lo que se le cobra hoy en deudas sueltas: lo que les falta a las `pendiente`. */
  totalPorCobrar: number;
  /** Cambios a mano de antes de la mig 231: no dicen de cuál deuda son. */
  cambiosSinDeuda: NotaDeuda[];
};

const masVieja = (a: { created_at: string }, b: { created_at: string }) => a.created_at.localeCompare(b.created_at);
const masNueva = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);

export function agruparDeudas(deudas: Deuda[], notas: NotaDeuda[]): DeudasAgrupadas {
  const porCobrar = deudas.filter(d => d.estado === "pendiente").sort(masVieja);
  const ids = new Set(deudas.map(d => d.id));
  return {
    porCobrar,
    enAcuerdo: deudas.filter(d => d.estado === "en_convenio").sort(masNueva),
    rodadas: deudas.filter(d => d.estado === "rodada").sort(masNueva),
    pagadas: deudas.filter(d => d.estado === "pagada").sort(masNueva),
    quitadas: notas.filter(esNotaDeQuitada).sort(masNueva).map(leerQuitada),
    totalPorCobrar: porCobrar.reduce((s, d) => s + Number(d.monto_pendiente), 0),
    // Una nota con deuda_id de una deuda que ya no está (se quitó después) también va acá: su
    // deuda no tiene fila donde mostrarla.
    cambiosSinDeuda: notas.filter(n => esNotaDeCambio(n) && (!n.deuda_id || !ids.has(n.deuda_id))).sort(masNueva),
  };
}

// ── La historia de una deuda ─────────────────────────────────────────────────────────────────

export type PasoHistoria = {
  /** ISO con hora si la hay. null = la base no guarda cuándo pasó. */
  fecha: string | null;
  tipo: "nacio" | "cambio" | "acuerdo" | "estado";
  titulo: string;
  detalle?: string;
};

const fmtPesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;

const NOMBRE_CAMPO: Record<string, string> = {
  "Deuda: concepto": "Motivo",
  "Deuda: descripción": "Descripción",
  "Deuda: monto original": "Valor",
  "Deuda: monto pendiente": "Lo que le falta",
};

/** «Valor: $390.000 → $219.000» — en palabras, con los montos en pesos. */
export function textoCambio(n: NotaDeuda): string {
  const nombre = NOMBRE_CAMPO[n.campo] ?? n.campo.replace(/^Deuda: /, "");
  const esPlata = n.campo === "Deuda: monto original" || n.campo === "Deuda: monto pendiente";
  const esConcepto = n.campo === "Deuda: concepto";
  const ver = (v: string | null) => {
    if (v == null || v === "") return "(vacío)";
    if (esPlata && /^\d+(\.\d+)?$/.test(v)) return fmtPesos(Number(v));
    if (esConcepto) return etiquetaConcepto(v);
    return `«${v.trim()}»`;
  };
  return `${nombre}: ${ver(n.valor_anterior)} → ${ver(n.valor_nuevo)}`;
}

function textoAcuerdo(cv: Convenio): string {
  switch (cv.estado) {
    case "activo": return `Va ${cv.cuotas_pagadas} de ${cv.numero_cuotas} cuotas`;
    case "cumplido": return "El acuerdo se cumplió";
    case "incumplido": return "El acuerdo se incumplió";
    case "renovado": return "El acuerdo se renovó";
    case "rodado": return "El acuerdo se pasó al final del contrato";
    default: return "";
  }
}

export function historiaDeDeuda(
  d: Deuda,
  ctx: { convenio: Convenio | null; notas: NotaDeuda[]; nombre: (id: string | null) => string | null },
): PasoHistoria[] {
  const pasos: PasoHistoria[] = [];
  const quien = ctx.nombre(d.registrado_por);
  pasos.push({
    fecha: d.created_at,
    tipo: "nacio",
    titulo: quien ? `La anotó ${quien}` : "Se anotó",
    detalle: [etiquetaConcepto(d.concepto), d.descripcion?.trim()].filter(Boolean).join(" · "),
  });

  for (const n of ctx.notas.filter(x => x.deuda_id === d.id && esNotaDeCambio(x)).sort(masVieja)) {
    const q = ctx.nombre(n.editado_por);
    pasos.push({ fecha: n.created_at, tipo: "cambio", titulo: q ? `La cambió ${q}` : "Se cambió a mano", detalle: textoCambio(n) });
  }

  if (d.convenio_id) {
    const cv = ctx.convenio;
    pasos.push(cv
      ? { fecha: null, tipo: "acuerdo", titulo: `Entró al acuerdo N.º ${cv.numero_convenio}`, detalle: [`El acuerdo se firmó el ${fmtDia(cv.created_at)}`, textoAcuerdo(cv)].filter(Boolean).join(" · ") }
      : { fecha: null, tipo: "acuerdo", titulo: "Entró a un acuerdo", detalle: "El acuerdo ya no está en la lista" });
  }

  pasos.push({ fecha: null, tipo: "estado", ...estadoActual(d) });
  return pasos;
}

function estadoActual(d: Deuda): { titulo: string; detalle?: string } {
  const monto = Number(d.monto), falta = Number(d.monto_pendiente);
  switch (d.estado) {
    case "pendiente":
      return falta < monto
        ? { titulo: `Le falta ${fmtPesos(falta)} de ${fmtPesos(monto)}`, detalle: `Ya abonó ${fmtPesos(monto - falta)}` }
        : { titulo: `Le falta todo: ${fmtPesos(falta)}` };
    case "en_convenio":
      return { titulo: "Se paga con las cuotas del acuerdo", detalle: `Entró por ${fmtPesos(falta)}` };
    case "pagada":
      return { titulo: "Pagada completa", detalle: `Valía ${fmtPesos(monto)}` };
    case "rodada":
      return { titulo: "Se pasó a semanas al final del contrato", detalle: `Valía ${fmtPesos(monto)}` };
    default:
      return { titulo: d.estado };
  }
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** «5 ago 2026» — día local de Colombia (ver la nota de `fmtFechaCorta` sobre las 7 pm del día anterior). */
export function fmtDia(iso: string): string {
  const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  if (isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

/** «5 ago 2026, 10:11 a. m.» — con hora, para la historia. */
export function fmtDiaHora(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return `${fmtDia(iso)}, ${d.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}`;
}

// ── El aviso al editar o quitar ──────────────────────────────────────────────────────────────
// Caso que lo motivó: JAIRO MARIMON (RLI14H). La deuda valía $390.000, había abonado $380.000 y le
// faltaban $10.000; al corregirla se escribió $219.000 en las dos casillas y quedó debiendo
// $219.000. La ventana no mostraba lo abonado. Si fue a propósito o no, lo decide quien edita:
// esto solo lo pone a la vista y avisa — no bloquea.

/** Lo que la deuda ya tiene abonado: su valor menos lo que le falta. */
export function yaAbonado(d: Pick<Deuda, "monto" | "monto_pendiente">): number {
  return Math.max(Number(d.monto) - Number(d.monto_pendiente), 0);
}

/** Cuánto de lo ya abonado desaparece con el cambio. 0 = no se le borra nada. */
export function abonoQueSePierde(d: Pick<Deuda, "monto" | "monto_pendiente">, nuevoMonto: number, nuevoPendiente: number): number {
  const despues = Math.max(nuevoMonto - nuevoPendiente, 0);
  return Math.max(yaAbonado(d) - despues, 0);
}
