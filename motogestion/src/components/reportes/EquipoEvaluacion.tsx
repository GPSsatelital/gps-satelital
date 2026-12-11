// EQUIPO · EVALUACIÓN (aprobada por el dueño el 18-nov, el 9-dic y el 11-dic-2026; migs 224, 229 y 241).
//
// La hoja «CARTERA RESUMEN EVALUACIÓN» que el dueño llenaba a mano, sacada de las fotos de cada
// noche: una semana, una columna por supervisor, las mismas filas de los PDF del 18 y el 25-nov.
// Las cuentas las hace la base (`evaluacion_semana`); esta pantalla solo las pinta, y el informe
// impreso sale de las MISMAS filas (`FILAS`), así pantalla y papel no pueden decir cosas distintas.
// Solo ADMIN_PRINCIPAL y ADMIN (D-093).
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Download, FileText, RotateCw, ChevronDown } from "lucide-react";
import { card, plata } from "./ResumenReportes";
import { ListBox, ItemLista } from "../ListaEstandar";
import { useEvaluacionSemanal, NUEVAS_241, type Evaluacion, type FilaEvaluacion } from "../../hooks/useEvaluacionSemanal";

const muted: CSSProperties = { fontSize: 12, color: "var(--muted2)" };
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const dia = (iso: string) => Number(iso.slice(8, 10));
const mes = (iso: string) => MESES[Number(iso.slice(5, 7)) - 1];
const masDias = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** «16–22 nov» · «30 nov–6 dic» */
export function semanaCorta(lunes: string) {
  const dom = masDias(lunes, 6);
  return mes(lunes) === mes(dom) ? `${dia(lunes)}–${dia(dom)} ${mes(lunes)}` : `${dia(lunes)} ${mes(lunes)}–${dia(dom)} ${mes(dom)}`;
}
/** «Semana del 16 al 22 de nov» · «Semana del 30 de nov al 6 de dic» */
function semanaLarga(lunes: string) {
  const dom = masDias(lunes, 6);
  return mes(lunes) === mes(dom) ? `Semana del ${dia(lunes)} al ${dia(dom)} de ${mes(lunes)}` : `Semana del ${dia(lunes)} de ${mes(lunes)} al ${dia(dom)} de ${mes(dom)}`;
}
const diaSemana = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "short" }).replace(".", "");
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);

// ── Las filas de la hoja ──────────────────────────────────────────────────────────────────────────

type Fila =
  | { tipo: "grupo"; q: string }
  | {
      tipo: "dato"; n: string; q: string; x?: string;
      v: (f: FilaEvaluacion) => number | null;
      sub?: (f: FilaEvaluacion) => string;
      esPlata?: boolean; malo?: boolean; menosEsMejor?: boolean; conFlecha?: boolean; sep?: boolean;
      /** Fila azul (mig 241): lo que la foto del domingo no alcanzó a ver. No sale si la base no la da. */
      azul?: boolean;
    }
  | { tipo: "pct" }
  /** El % si se cuentan las transferencias que entraron después (mig 241). Aproximado. */
  | { tipo: "pct_si" };

const FILAS: Fila[] = [
  { tipo: "dato", n: "1", q: "Vehículos asignados", x: "abajo: en la calle · guardadas", v: f => f.asig, sub: f => `${f.calle} · ${f.guard}` },
  { tipo: "dato", n: "", q: "Les tocaba pagar esta semana", x: "la base del %", v: f => f.base },
  { tipo: "dato", n: "2", q: "Pagaron completo", x: "el domingo quedaron al día", v: f => f.comp },
  { tipo: "dato", n: "3", q: "Pagaron parcial", x: "abonaron, pero siguen debiendo", v: f => f.parc },
  { tipo: "dato", n: "", q: "↳ transferencia que entró después", x: "cuántas motos · por cuánto", v: f => f.parc_sc, sub: f => (f.parc_sc ? plata(f.parc_sc_plata ?? 0) : ""), azul: true },
  { tipo: "dato", n: "4", q: "No pagaron", x: "ni un peso en la semana", v: f => f.nop },
  { tipo: "dato", n: "", q: "↳ transferencia que entró después", x: "de antes de la semana: las de la semana ya cuentan como parcial", v: f => f.nop_sc, sub: f => (f.nop_sc ? plata(f.nop_sc_plata ?? 0) : ""), azul: true, sep: true },
  { tipo: "pct" },
  { tipo: "pct_si" },
  { tipo: "dato", n: "5", q: "Vehículos inmovilizados", x: "entraron a guardar esta semana", v: f => f.inmov, sub: f => `siguen ${f.siguen}` },
  { tipo: "dato", n: "6", q: "Inmovilizados de semanas anteriores", x: "ya guardados el domingo anterior", v: f => f.ant },
  { tipo: "dato", n: "7", q: "Reentregados durante la semana", x: "volvieron a la calle", v: f => f.reent },
  { tipo: "dato", n: "8", q: "Pagos por confirmar", x: "solo se sabe en la semana en curso", v: f => f.pend, sep: true },
  { tipo: "dato", n: "10", q: "Vehículos que pasan a liquidación", x: "liquidaciones abiertas esa semana", v: f => f.liq },
  { tipo: "dato", n: "11", q: "Clientes referidos", x: "los trajo él y recibieron moto", v: f => f.ref },
  { tipo: "dato", n: "12", q: "Visitas realizadas", x: "las que hizo y anotó en la app", v: f => f.vis },
  { tipo: "dato", n: "13", q: "Terminaciones de contratos", x: "terminaron de pagar", v: f => f.term },
  { tipo: "grupo", q: "Recolección de la semana" },
  { tipo: "dato", n: "", q: "Debieron recogerse", x: "para recoger el domingo anterior o en la semana", v: f => f.rec_pas },
  { tipo: "dato", n: "", q: "Se recogieron", x: "la moto quedó guardada", v: f => f.rec_rec },
  { tipo: "dato", n: "", q: "Pagaron y salieron de Recolección", v: f => f.rec_pag },
  { tipo: "dato", n: "", q: "Les dieron plazo extra", v: f => f.rec_plazo },
  { tipo: "dato", n: "", q: "No se recogieron", x: "el domingo seguían en la calle debiendo", v: f => f.rec_no, malo: true, menosEsMejor: true, conFlecha: true },
  { tipo: "dato", n: "", q: "↳ transferencia que entró después", x: "cuántas · por cuánto", v: f => f.rec_no_tarde, sub: f => (f.rec_no_tarde ? plata(f.rec_no_tarde_plata ?? 0) : ""), azul: true },
  { tipo: "dato", n: "", q: "↳ y con ella pagaban toda la deuda", x: "el domingo el sistema todavía no lo sabía", v: f => f.rec_no_cubre, azul: true },
  { tipo: "dato", n: "", q: "Lo que deben esas motos", x: "cuotas + acuerdo + deudas", v: f => f.rec_plata, esPlata: true },
  { tipo: "dato", n: "", q: "Hasta 7 días en mora", x: "de las que no se recogieron", v: f => f.rec_b1 },
  { tipo: "dato", n: "", q: "8 a 14 días en mora", v: f => f.rec_b2 },
  { tipo: "dato", n: "", q: "15 a 30 días en mora", v: f => f.rec_b3 },
  { tipo: "dato", n: "", q: "Más de 30 días en mora", v: f => f.rec_b4, sep: true },
  { tipo: "grupo", q: "Cómo cerró la semana" },
  { tipo: "dato", n: "", q: "Quedaron debiendo", x: "parcial + no pagaron", v: f => f.parc + f.nop },
  { tipo: "dato", n: "", q: "Lo que deben las que quedaron en mora", x: "cuotas + acuerdo + deudas", v: f => f.plata, esPlata: true },
];

const COMO_SE_CONTO: Array<[string, string]> = [
  ["Asignados", "motos a cargo del supervisor la noche que cierra la semana: las de la calle y las guardadas. Cada moto una vez, aunque tenga dos contratos."],
  ["Les tocaba pagar", "las que andan en la calle y esa semana tenían día de pago, o venían debiendo del domingo anterior. Las que estrenaban moto y todavía no les tocaba su primer pago no entran."],
  ["Pagaron completo", "de las que les tocaba, las que el domingo en la noche quedaron al día."],
  ["Parcial / No pagaron", "las que el domingo seguían debiendo: parcial si abonaron algo en la semana; no pagaron si no entró ni un peso."],
  ["% cumplimiento", "pagaron completo ÷ les tocaba pagar. Verde desde la meta, amarillo de 70 a la meta, rojo por debajo de 70."],
  ["Inmovilizados", "motos que entraron a guardar en la semana, una vez por placa; «siguen» = todavía guardadas el domingo."],
  ["Reentregados", "motos que pasaron de guardadas a la calle."],
  ["Pagos por confirmar", "pagos que hoy siguen sin confirmar. El sistema no anota cuándo se confirma cada pago, así que en una semana pasada no se puede saber cuántos había."],
  ["Debieron recogerse", "estaban para recoger (más de 3 días en mora, sin plazo extra) el domingo anterior, o entraron a Recolección de lunes a sábado."],
  ["No se recogieron", "de esas, las que el domingo en la noche seguían en la calle y todavía para recoger. Los días y la deuda son los del contrato que está en la calle."],
  ["Transferencia que entró después", "transferencias de los que el domingo seguían debiendo que la foto de esa noche no tenía: se registraron o se confirmaron después de la foto, o siguen sin confirmar. Solo transferencias: el efectivo de campo no cuenta. El sistema no anota la hora en que se confirma un pago, así que en semanas viejas pueden faltar algunas."],
  ["Si se cuentan esas transferencias", "el % si contaran como completas las que, con esa transferencia, cubrían la semana y el acuerdo que debían esa noche. Es aproximado: el % oficial no cambia."],
  ["Pagaban toda la deuda", "de las que no se recogieron, las que con esa transferencia cubrían todo lo que debían el domingo."],
  ["Semanas seguidas", "cuántos domingos seguidos, hasta esta semana, la moto quedó en la lista de las que no se recogieron. Se cuenta desde la semana del 12 de octubre, la primera que tiene la foto de su domingo anterior: «7+» quiere decir que viene de antes y no se puede medir más atrás."],
  ["Pasan a liquidación", "vehículos con una liquidación abierta esa semana (las anuladas no cuentan)."],
  ["Referidos / Visitas", "clientes que trajo el supervisor y recibieron su moto esa semana / las visitas que hizo y anotó en la app."],
  ["Terminaciones", "contratos que terminaron de pagar todas sus semanas con un pago."],
  ["Total", "la suma de los supervisores. Las motos sin supervisor van aparte y no entran."],
];

// ── Columnas y totales ────────────────────────────────────────────────────────────────────────────

const CLAVES = ["asig", "calle", "guard", "base", "comp", "parc", "nop", "inmov", "siguen", "ant", "reent", "liq", "ref", "vis", "term",
  "plata", "recoger", "rec_pas", "rec_rec", "rec_pag", "rec_plazo", "rec_no", "rec_otro", "rec_plata", "rec_b1", "rec_b2", "rec_b3", "rec_b4"] as const;

/** Columnas = los supervisores con motos esa semana. Los demás (sin supervisor, o quien solo hizo una visita) van aparte. */
function columnas(ev: Evaluacion) {
  const sup = ev.supervisores.filter(f => f.id && (f.asig > 0 || f.base > 0 || f.rec_pas > 0));
  const total = { id: "__total__", nombre: "TOTAL", rol: null } as FilaEvaluacion;
  for (const k of CLAVES) total[k] = sup.reduce((s, f) => s + f[k], 0);
  total.pend = sup.every(f => f.pend === null) ? null : sup.reduce((s, f) => s + (f.pend ?? 0), 0);
  for (const k of NUEVAS_241) total[k] = sup.every(f => f[k] === null) ? null : sup.reduce((s, f) => s + (f[k] ?? 0), 0);
  const sinSup = ev.supervisores.find(f => !f.id) ?? null;
  const otros = ev.supervisores.filter(f => f.id && !sup.includes(f) && (f.vis > 0 || f.ref > 0 || f.liq > 0 || f.term > 0));
  return { sup, total, sinSup, otros };
}

/** La base da las filas azules (mig 241). Sin ella no se pintan. */
const hayAzul = (cols: FilaEvaluacion[]) => cols.some(f => f.comp_si !== null);
const pctSi = (f: FilaEvaluacion) => pct(f.comp + (f.comp_si ?? 0), f.base);

type NoRecogida = Evaluacion["no_recogidas"][number];
/** «7+» cuando viene de antes de la primera semana que se puede medir. */
const semanasTxt = (x: NoRecogida) => (x.seguidas === null ? null : `${x.seguidas}${x.seguidas_mas ? "+" : ""}`);
const pagabaTodo = (x: NoRecogida) => (x.tarde ?? 0) > 0 && x.debe !== null && (x.tarde ?? 0) >= x.debe;
/** Por supervisor y, dentro, primero las que llevan más semanas seguidas sin recoger (mejora 2 del 11-dic). */
function ordenarNoRecogidas(lista: NoRecogida[], nombreDe: Map<string, string>) {
  return lista.slice().sort((a, b) => (nombreDe.get(a.sup ?? "-") ?? "~").localeCompare(nombreDe.get(b.sup ?? "-") ?? "~")
    || (b.seguidas ?? 0) - (a.seguidas ?? 0) || (b.dias_mora ?? 0) - (a.dias_mora ?? 0) || (b.debe ?? 0) - (a.debe ?? 0));
}

function tono(p: number | null, meta: number) {
  if (p === null) return null;
  return p >= meta ? ["var(--ok-soft)", "var(--ok-ink)"] : p >= 70 ? ["var(--warn-soft)", "var(--warn-ink)"] : ["var(--bad-soft)", "var(--bad-ink)"];
}

function Flecha({ ahora, antes, menosEsMejor }: { ahora: number | null; antes: number | null | undefined; menosEsMejor?: boolean }) {
  if (ahora === null || antes === null || antes === undefined) return null;
  if (ahora === antes) return <span aria-label="igual que la semana anterior" style={{ color: "var(--muted2)", fontWeight: 600 }}> =</span>;
  const sube = ahora > antes;
  const mejor = sube !== !!menosEsMejor;
  return <span aria-label={mejor ? "mejor que la semana anterior" : "peor que la semana anterior"} style={{ color: mejor ? "var(--ok-ink)" : "var(--bad-ink)", fontWeight: 600 }}> {sube ? "↑" : "↓"}</span>;
}

function PillPct({ p, meta, grande }: { p: number | null; meta: number; grande?: boolean }) {
  const t = tono(p, meta);
  if (!t) return <span style={muted}>—</span>;
  return <span style={{ display: "inline-block", padding: grande ? "2px 10px" : "1px 8px", borderRadius: 8, background: t[0], color: t[1], fontWeight: 600, fontSize: grande ? 18 : 13 }}>{p} %</span>;
}

// ── El informe impreso (ventana de imprimir del navegador → «Guardar como PDF») ────────────────────

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const placaHtml = (p: string) => `<span class="placa">${esc(p)}</span>`;

function htmlInforme(ev: Evaluacion, prev: Evaluacion | null, enBlanco: boolean) {
  const { sup, total } = columnas(ev);
  const cols = [...sup, total];
  const prevPorId = new Map((prev?.supervisores ?? []).map(f => [f.id ?? "-", f]));
  const prevTot = prev ? columnas(prev).total : null;
  const antesDe = (f: FilaEvaluacion) => (f.id === "__total__" ? prevTot : prevPorId.get(f.id ?? "-")) ?? null;
  const conFlechas = !enBlanco && !ev.en_curso && !!prev;
  const fl = (a: number | null, b: number | null | undefined, menos?: boolean) => {
    if (!conFlechas || a === null || b === null || b === undefined) return "";
    if (a === b) return ' <span class="fl">=</span>';
    const mejor = (a > b) !== !!menos;
    return ` <span class="fl ${mejor ? "sube" : "baja"}">${a > b ? "↑" : "↓"}</span>`;
  };
  const celda = (contenido: string, tot: boolean) => `<td class="${tot ? "tot" : ""}">${contenido}</td>`;
  const azul = !enBlanco && hayAzul(cols);
  const filas = FILAS.map(fila => {
    if (fila.tipo === "grupo") return `<tr class="grp"><td colspan="${cols.length + 2}">${esc(fila.q)}</td></tr>`;
    if (fila.tipo === "pct") {
      return `<tr${azul ? "" : ' class="sep"'}><td class="n0">9</td><td class="q"><b>% cumplimiento</b><span class="x">pagaron completo ÷ les tocaba · meta ${ev.meta} %</span></td>`
        + cols.map(f => {
          if (enBlanco) return celda("", f.id === "__total__");
          const p = pct(f.comp, f.base);
          const a = antesDe(f); const pa = a ? pct(a.comp, a.base) : null;
          const t = p === null ? "" : p >= ev.meta ? "ok" : p >= 70 ? "wa" : "ba";
          return celda(p === null ? "—" : `<span class="pc ${t}">${p} %</span>${fl(p, pa)}${conFlechas && pa !== null ? `<span class="sub">antes ${pa} %</span>` : ""}`, f.id === "__total__");
        }).join("") + "</tr>";
    }
    if (fila.tipo === "pct_si") {
      if (!azul) return "";
      return `<tr class="tr sep"><td class="n0"></td><td class="q">↳ si se cuentan esas transferencias<span class="x">aproximado · el % oficial no cambia</span></td>`
        + cols.map(f => {
          const p = pctSi(f);
          const t = p === null ? "" : p >= ev.meta ? "ok" : p >= 70 ? "wa" : "ba";
          return celda(p === null ? "—" : `<span class="pc ${t}">${p} %</span><span class="sub">${f.comp_si ? `+${f.comp_si} completan` : "no cambia"}</span>`, f.id === "__total__");
        }).join("") + "</tr>";
    }
    if (fila.azul && !azul) return "";
    const clases = [fila.azul ? "tr" : "", fila.sep ? "sep" : ""].filter(Boolean).join(" ");
    return `<tr${clases ? ` class="${clases}"` : ""}><td class="n0">${esc(fila.n)}</td><td class="q">${fila.malo ? `<b class="malo">${esc(fila.q)}</b>` : esc(fila.q)}${fila.x ? `<span class="x">${esc(fila.x)}</span>` : ""}</td>`
      + cols.map(f => {
        if (enBlanco) return celda("", f.id === "__total__");
        const v = fila.v(f);
        const a = antesDe(f);
        const va = a ? fila.v(a) : null;
        const txt = v === null ? "—" : fila.esPlata ? plata(v) : String(v);
        const extra = fila.conFlecha ? fl(v, va, fila.menosEsMejor) + (conFlechas && va !== null ? `<span class="sub">antes ${va}</span>` : "") : "";
        return celda(`${fila.malo ? `<b class="malo">${txt}</b>` : txt}${extra}${fila.sub ? `<span class="sub">${esc(fila.sub(f))}</span>` : ""}`, f.id === "__total__");
      }).join("") + "</tr>";
  }).join("");
  const anchoCol = (69 / cols.length).toFixed(1);
  const tabla = `<table class="t"><colgroup><col style="width:3%"><col style="width:28%">${cols.map(() => `<col style="width:${anchoCol}%">`).join("")}</colgroup>`
    + `<tr><th></th><th class="q">Qué se cuenta</th>${cols.map(f => `<th class="${f.id === "__total__" ? "tot" : ""}">${esc(f.nombre.toUpperCase())}</th>`).join("")}</tr>${filas}</table>`;

  const nombreDe = new Map(ev.supervisores.map(f => [f.id ?? "-", f.nombre.toUpperCase()]));
  const noRecogidas = ordenarNoRecogidas(ev.no_recogidas, nombreDe);
  const semCelda = (x: NoRecogida) => {
    const sg = semanasTxt(x);
    if (sg === null) return "—";
    const c = x.seguidas_mas ? "ba" : (x.seguidas ?? 0) >= 3 ? "wa" : (x.seguidas ?? 0) === 2 ? "gr" : "";
    return c ? `<span class="pc ${c}">${sg}</span>` : sg;
  };
  const trCelda = (x: NoRecogida) => ((x.tarde ?? 0) > 0 ? `${plata(x.tarde ?? 0)}${pagabaTodo(x) ? ' <span class="pc ok">pagaba todo</span>' : ""}` : "—");
  const lista = enBlanco
    ? Array.from({ length: 22 }, () => "<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>").join("")
    : noRecogidas.map(x => `<tr><td>${placaHtml(x.placa)}</td><td class="izq">${esc(nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR")}</td><td>${x.dias_mora ?? "—"}</td><td>${x.debe === null ? "—" : plata(x.debe)}</td><td>${semCelda(x)}</td><td>${trCelda(x)}</td><td></td><td></td></tr>`).join("");
  const tablaLista = `<h2>No se recogieron${enBlanco ? "" : ` (${ev.no_recogidas.length})`}</h2>`
    + (enBlanco ? "" : `<p class="nota">Por supervisor; primero las que llevan más semanas seguidas en esta lista («7+»: viene de antes de la semana del 12 de octubre, hasta donde se puede medir). Transferencia que entró después = plata que la foto del domingo todavía no tenía.</p>`)
    + `<table class="lst"><colgroup><col style="width:10%"><col style="width:16%"><col style="width:7%"><col style="width:10%"><col style="width:8%"><col style="width:15%"><col style="width:18%"><col style="width:16%"></colgroup>`
    + `<tr><th>Placa</th><th class="izq">Supervisor</th><th>En mora</th><th>Debía</th><th>Semanas seguidas</th><th>Transferencia que entró después</th><th class="izq">¿Por qué no se recogió?</th><th class="izq">¿Cuándo se recoge?</th></tr>${lista}</table>`;

  const otrasListas = enBlanco ? "" : [
    ["Entraron a guardar", ev.inmovilizadas.map(x => `<tr><td>${placaHtml(x.placa)}</td><td class="izq">${esc(nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR")}</td><td class="izq">${esc(diaSemana(x.fecha))}</td><td class="izq">${x.sigue ? "sigue guardada" : "ya salió"}</td></tr>`)],
    ["Volvieron a la calle", ev.reentregas.map(x => `<tr><td>${placaHtml(x.placa)}</td><td class="izq">${esc(nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR")}</td><td class="izq">${esc(diaSemana(x.fecha))}</td><td class="izq">debía ${x.debia === null ? "—" : plata(x.debia)} · debe ${x.debe === null ? "—" : plata(x.debe)}</td></tr>`)],
    ["Pasan a liquidación", ev.liquidaciones.map(x => `<tr><td>${x.placa ? placaHtml(x.placa) : "—"}</td><td class="izq">${esc(nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR")}</td><td class="izq">${esc(diaSemana(x.fecha))}</td><td class="izq">${esc(String(x.numero))}</td></tr>`)],
    ["Referidos que recibieron moto", ev.referidos.map(x => `<tr><td>${x.placa ? placaHtml(x.placa) : "—"}</td><td class="izq">${esc(nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR")}</td><td class="izq">${esc(diaSemana(x.fecha))}</td><td></td></tr>`)],
  ].filter(([, f]) => (f as string[]).length > 0).map(([t, f]) => `<h2>${esc(t as string)} (${(f as string[]).length})</h2><table class="lst2">${(f as string[]).join("")}</table>`).join("");

  const titulo = enBlanco ? "Semana del ______ al ______" : semanaLarga(ev.lunes);
  const estado = enBlanco ? "Formato para llenar a mano" : ev.en_curso ? `En curso: cifras de la noche del ${diaSemana(ev.corte)}, aproximadas. Se cierra el domingo.`
    : ev.completa ? `Foto del domingo ${dia(ev.domingo)} de ${mes(ev.domingo)} en la noche` : `Sin foto del domingo: cifras de la noche del ${diaSemana(ev.corte)}`;
  const defs = enBlanco ? "" : `<h2>Cómo se contó cada fila</h2><div class="def">${COMO_SE_CONTO.map(([a, b]) => `<p><b>${esc(a)}:</b> ${esc(b)}</p>`).join("")}</div>`;
  const css = `@page{size:A4;margin:10mm 11mm 9mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#0f172a;font-size:11px;line-height:1.35;margin:0}
h1{font-size:20px;margin:0}h2{font-size:13px;margin:12px 0 4px}.top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;border-bottom:2px solid #0f172a;padding-bottom:6px;margin-bottom:8px}
.der{text-align:right;color:#334155}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border-bottom:1px solid #cbd5e1;padding:3px 4px;text-align:right;vertical-align:top}
th{font-size:10px;color:#334155}th.q,td.q,.izq{text-align:left}.n0{color:#64748b;text-align:center}.x,.sub{display:block;color:#64748b;font-size:9px;font-weight:400}
.tot{background:#f1f5f9;font-weight:700}.sep td{border-bottom:2px solid #94a3b8}.grp td{background:#e2e8f0;font-weight:700;text-align:left}.malo{color:#991b1b}
.pc{display:inline-block;padding:0 5px;border-radius:4px;font-weight:700}.ok{background:#dcfce7;color:#166534}.wa{background:#fef3c7;color:#92400e}.ba{background:#fee2e2;color:#991b1b}
.fl{font-weight:700}.sube{color:#166534}.baja{color:#991b1b}.placa{display:inline-block;background:#FFD100;border:1.5px solid #111;border-radius:4px;font-weight:700;padding:0 5px;color:#111;white-space:nowrap}
.lst td,.lst th{text-align:center}.lst td{height:20px}.lst2 td{text-align:left}.def p{margin:2px 0}tr{page-break-inside:avoid}
.tr td{background:#f0f9ff}.tr td.q{color:#075985;padding-left:10px}.tr td.tot{background:#e0f2fe}.gr{background:#e2e8f0;color:#334155}.nota{margin:0 0 4px;color:#64748b;font-size:9px}`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Evaluación de supervisores · ${esc(enBlanco ? "formato" : semanaCorta(ev.lunes))}</title><style>${css}</style></head><body>`
    + `<div class="top"><div><h1>Cartera · resumen de evaluación</h1><div>${esc(titulo)}</div></div><div class="der">${esc(estado)}<br>Meta: ${ev.meta} % pagaron completo</div></div>`
    + tabla + tablaLista + otrasListas + defs + "</body></html>";
}

function imprimir(html: string) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
  return true;
}

// ── La pantalla ───────────────────────────────────────────────────────────────────────────────────

const botonSec: CSSProperties = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 40, padding: "0 14px", borderRadius: 10,
  border: "1px solid var(--line2)", background: "transparent", color: "var(--text)", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit",
};

function Chip({ children, fondo, tinta }: { children: ReactNode; fondo: string; tinta: string }) {
  return <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 8, background: fondo, color: tinta, fontSize: 11, fontWeight: 500, lineHeight: 1.4 }}>{children}</span>;
}

/** Semanas seguidas en la lista y la transferencia que entró después (mig 241). */
function ChipsNoRecogida({ x }: { x: NoRecogida }) {
  const sg = semanasTxt(x);
  const n = x.seguidas ?? 0;
  const [fondo, tinta] = x.seguidas_mas ? ["var(--bad-soft)", "var(--bad-ink)"] : n >= 3 ? ["var(--warn-soft)", "var(--warn-ink)"] : ["var(--soft2)", "var(--muted2)"];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {sg !== null && <Chip fondo={fondo} tinta={tinta}>{n === 1 && !x.seguidas_mas ? "1 semana" : `${sg} semanas seguidas`}</Chip>}
      {(x.tarde ?? 0) > 0 && (pagabaTodo(x)
        ? <Chip fondo="var(--ok-soft)" tinta="var(--ok-ink)">Transferencia después {plata(x.tarde ?? 0)} · pagaba todo</Chip>
        : <Chip fondo="var(--accent-soft)" tinta="var(--accent-ink)">Transferencia después {plata(x.tarde ?? 0)}</Chip>)}
    </div>
  );
}

function Caja({ titulo, n, children, vacio }: { titulo: string; n: number; children: ReactNode; vacio: string }) {
  return (
    <section style={{ flex: "1 1 320px", minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8, alignContent: "start" }}>
      <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "var(--text)", textAlign: "left" }}>{titulo} <span style={{ ...muted, fontWeight: 500 }}>· {n}</span></h3>
      {n === 0 ? <p style={{ ...muted, margin: 0, textAlign: "left" }}>{vacio}</p> : children}
    </section>
  );
}

export default function EquipoEvaluacion({ isMobile, puedeDescargar }: { isMobile: boolean; puedeDescargar: boolean }) {
  const [lunes, setLunes] = useState<string | null>(null);
  const { semanas, actual: ev, anterior: prev, cargando, error, reintentar } = useEvaluacionSemanal(true, lunes);
  const [sinVentana, setSinVentana] = useState(false);
  const fichas = useRef<HTMLDivElement | null>(null);

  // Por defecto, la última semana cerrada (la que va en curso todavía no dice cómo terminó).
  useEffect(() => {
    if (lunes || !semanas || semanas.length === 0) return;
    setLunes((semanas.find(s => s.completa) ?? semanas[0]).lunes);
  }, [semanas, lunes]);
  // Las fichas van de la más vieja a la más nueva: se abre mostrando las más nuevas.
  useEffect(() => { if (fichas.current) fichas.current.scrollLeft = fichas.current.scrollWidth; }, [semanas]);

  const datos = useMemo(() => (ev ? columnas(ev) : null), [ev]);
  const prevPorId = useMemo(() => new Map((prev?.supervisores ?? []).map(f => [f.id ?? "-", f])), [prev]);
  const prevTot = useMemo(() => (prev ? columnas(prev).total : null), [prev]);
  const nombreDe = useMemo(() => new Map((ev?.supervisores ?? []).map(f => [f.id ?? "-", f.nombre])), [ev]);
  // La base las entrega por el código del supervisor; acá van por su nombre, como las columnas.
  const noRecogidas = useMemo(() => ordenarNoRecogidas(ev?.no_recogidas ?? [], nombreDe), [ev, nombreDe]);
  const conFlechas = !!ev && !ev.en_curso && !!prev;
  const antesDe = (f: FilaEvaluacion) => (conFlechas ? ((f.id === "__total__" ? prevTot : prevPorId.get(f.id ?? "-")) ?? null) : null);
  const semanaEnCurso = semanas?.find(s => !s.completa && s.lunes === semanas[0]?.lunes) ?? null;

  const descargar = (enBlanco: boolean) => {
    if (!ev) return;
    setSinVentana(!imprimir(htmlInforme(ev, prev, enBlanco)));
  };

  if (error) {
    return (
      <div role="status" style={{ ...card, padding: 16, display: "grid", gap: 8, justifyItems: "start", textAlign: "left" }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--bad-ink)" }}>No se pudo traer la evaluación.</div>
        <div style={muted}>Revisa la conexión y vuelve a intentar.</div>
        <button onClick={reintentar} style={botonSec}><RotateCw size={16} aria-hidden="true" />Volver a intentar</button>
      </div>
    );
  }
  if (semanas && semanas.length === 0) {
    return <div style={{ ...card, padding: 16, textAlign: "left", ...muted }}>Todavía no hay fotos de la cartera para evaluar.</div>;
  }

  const estado = !ev ? "" : ev.en_curso ? `Va en curso: cifras de la noche del ${diaSemana(ev.corte)}, aproximadas. Se cierra el domingo.`
    : ev.completa ? `Foto del domingo ${dia(ev.domingo)} de ${mes(ev.domingo)} en la noche.` : `Sin foto del domingo: cifras de la noche del ${diaSemana(ev.corte)}.`;

  const valor = (fila: Extract<Fila, { tipo: "dato" }>, f: FilaEvaluacion) => {
    const v = fila.v(f);
    if (v === null) return <span style={muted}>—</span>;
    return fila.esPlata ? plata(v) : v;
  };

  return (
    // minmax(0, 1fr): sin esto la tabla ancha estira la columna de la grilla y saca los botones del borde.
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12, textAlign: "left" }}>
      {/* Las semanas y los botones */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <div ref={fichas} role="group" aria-label="Semana" style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "thin", flex: "1 1 320px", minWidth: 0, paddingBottom: 2 }}>
          {(semanas ?? []).slice().reverse().map(s => {
            const activa = s.lunes === lunes;
            const enCurso = s === semanaEnCurso;
            return (
              <button key={s.lunes} onClick={() => setLunes(s.lunes)} aria-pressed={activa}
                style={{
                  flexShrink: 0, minHeight: 36, padding: "0 12px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
                  border: `1px ${enCurso && !activa ? "dashed" : "solid"} ${activa ? "var(--accent-line)" : "var(--line2)"}`,
                  background: activa ? "var(--accent-soft)" : "transparent", color: activa ? "var(--accent-ink)" : "var(--text)",
                  fontSize: 13, fontWeight: activa ? 600 : 500,
                }}>
                {semanaCorta(s.lunes)}{enCurso ? " · en curso" : ""}
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flex: isMobile ? "1 1 100%" : "0 0 auto" }}>
          {puedeDescargar && (
            <button onClick={() => descargar(false)} disabled={!ev} style={{ ...botonSec, flex: isMobile ? "1 1 140px" : undefined, opacity: ev ? 1 : 0.6 }}>
              <Download size={16} aria-hidden="true" />Descargar informe
            </button>
          )}
          <button onClick={() => descargar(true)} disabled={!ev} style={{ ...botonSec, flex: isMobile ? "1 1 140px" : undefined, opacity: ev ? 1 : 0.6 }}>
            <FileText size={16} aria-hidden="true" />Formato en blanco
          </button>
        </div>
      </div>
      {sinVentana && <div role="status" style={{ ...muted, color: "var(--warn-ink)" }}>El navegador bloqueó la ventana del informe. Permite las ventanas emergentes de esta página y vuelve a intentar.</div>}

      {cargando || !ev || !datos ? (
        <div role="status" style={{ ...card, padding: 16, ...muted }}>Cargando la evaluación…</div>
      ) : (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", alignItems: "baseline" }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>{semanaLarga(ev.lunes)}</div>
            <div style={{ ...muted, color: ev.en_curso ? "var(--warn-ink)" : "var(--muted2)" }}>{estado} Meta: {ev.meta} % pagaron completo.</div>
          </div>

          {isMobile
            ? <TarjetasCelular ev={ev} cols={[...datos.sup, datos.total]} antesDe={antesDe} />
            : <TablaEscritorio ev={ev} cols={[...datos.sup, datos.total]} antesDe={antesDe} conFlechas={conFlechas} valor={valor} />}

          {(datos.sinSup || datos.otros.length > 0) && (
            <div style={{ ...muted, lineHeight: 1.5 }}>
              {datos.sinSup && datos.sinSup.asig > 0 && <div>Sin supervisor: {datos.sinSup.asig} motos ({datos.sinSup.guard} guardadas). No entran en el total.</div>}
              {datos.otros.map(o => (
                <div key={o.id!}>
                  <span style={{ textTransform: "uppercase" }}>{o.nombre}</span> (sin motos esa semana):{" "}
                  {[o.vis && `${o.vis} visitas`, o.ref && `${o.ref} referidos`, o.liq && `${o.liq} liquidaciones`, o.term && `${o.term} terminaciones`].filter(Boolean).join(" · ")}. No entra en el total.
                </div>
              ))}
            </div>
          )}

          {/* Las listas de la hoja */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            <Caja titulo="No se recogieron" n={ev.no_recogidas.length} vacio="Ninguna: todas las que estaban para recoger se recogieron, pagaron o tienen plazo.">
              <ListBox isMobile={isMobile} maxHeightVh={48}>
                {noRecogidas.map(x => (
                  <ItemLista key={x.placa} placa={x.placa} titulo={nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR"}
                    subtitulo={`${x.dias_mora ?? "—"} días en mora`}
                    right={<span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{x.debe === null ? "—" : plata(x.debe)}</span>}
                    extra={x.seguidas !== null || (x.tarde ?? 0) > 0 ? <ChipsNoRecogida x={x} /> : undefined}
                    rielColor={(x.dias_mora ?? 0) > 14 ? "var(--bad)" : "var(--warn)"} />
                ))}
              </ListBox>
            </Caja>
            <Caja titulo="Entraron a guardar" n={ev.inmovilizadas.length} vacio="Ninguna esta semana.">
              <ListBox isMobile={isMobile} maxHeightVh={48}>
                {ev.inmovilizadas.map(x => (
                  <ItemLista key={x.placa} placa={x.placa} titulo={nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR"}
                    subtitulo={`${diaSemana(x.fecha)} · ${x.sigue ? "sigue guardada" : "ya salió"}`} />
                ))}
              </ListBox>
            </Caja>
            <Caja titulo="Volvieron a la calle" n={ev.reentregas.length} vacio="Ninguna esta semana.">
              <ListBox isMobile={isMobile} maxHeightVh={40}>
                {ev.reentregas.map((x, i) => (
                  <ItemLista key={`${x.placa}-${i}`} placa={x.placa} titulo={nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR"}
                    subtitulo={`${diaSemana(x.fecha)} · debía ${x.debia === null ? "—" : plata(x.debia)} · debe ${x.debe === null ? "—" : plata(x.debe)}`} />
                ))}
              </ListBox>
            </Caja>
            <Caja titulo="Pasan a liquidación" n={ev.liquidaciones.length} vacio="Ninguna esta semana.">
              <ListBox isMobile={isMobile} maxHeightVh={40}>
                {ev.liquidaciones.map(x => (
                  <ItemLista key={String(x.numero)} placa={x.placa ?? undefined} titulo={nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR"}
                    subtitulo={`${String(x.numero)} · ${diaSemana(x.fecha)}`} />
                ))}
              </ListBox>
            </Caja>
            <Caja titulo="Referidos que recibieron moto" n={ev.referidos.length} vacio="Ninguno esta semana.">
              <ListBox isMobile={isMobile} maxHeightVh={40}>
                {ev.referidos.map((x, i) => (
                  <ItemLista key={`${x.placa ?? "-"}-${i}`} placa={x.placa ?? undefined} titulo={nombreDe.get(x.sup ?? "-") ?? "SIN SUPERVISOR"} subtitulo={diaSemana(x.fecha)} />
                ))}
              </ListBox>
            </Caja>
          </div>

          <details style={{ ...card, padding: "12px 16px" }}>
            <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "var(--text)", display: "flex", alignItems: "center", gap: 6, listStyle: "none" }}>
              <ChevronDown size={16} aria-hidden="true" />Cómo se contó cada fila
            </summary>
            <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
              {COMO_SE_CONTO.map(([a, b]) => <p key={a} style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: "var(--muted2)" }}><b style={{ color: "var(--text)", fontWeight: 600 }}>{a}:</b> {b}</p>)}
            </div>
          </details>
        </>
      )}
    </div>
  );
}

// ── Computador: la tabla de la hoja ───────────────────────────────────────────────────────────────

function TablaEscritorio({ ev, cols, antesDe, conFlechas, valor }: {
  ev: Evaluacion; cols: FilaEvaluacion[]; antesDe: (f: FilaEvaluacion) => FilaEvaluacion | null; conFlechas: boolean;
  valor: (fila: Extract<Fila, { tipo: "dato" }>, f: FilaEvaluacion) => ReactNode;
}) {
  const td = (tot: boolean, sep?: boolean): CSSProperties => ({
    padding: "6px 8px", textAlign: "right", verticalAlign: "top", fontVariantNumeric: "tabular-nums", fontSize: 13, color: "var(--text)",
    borderBottom: `1px solid ${sep ? "var(--line2)" : "var(--line)"}`, background: tot ? "var(--soft2)" : undefined, fontWeight: tot ? 600 : 400,
  });
  const sub: CSSProperties = { display: "block", fontSize: 11, fontWeight: 400, color: "var(--muted2)" };
  const qCol: CSSProperties = { position: "sticky", left: 0, background: "var(--card)", textAlign: "left", padding: "6px 8px", verticalAlign: "top", fontSize: 13, fontWeight: 400, color: "var(--text)", minWidth: 200 };
  const azul = hayAzul(cols);
  const qAzul: CSSProperties = { background: "var(--accent-soft2)", color: "var(--accent-ink)", paddingLeft: 16 };
  const tdAzul = (tot: boolean): CSSProperties => ({ background: tot ? "var(--accent-soft)" : "var(--accent-soft2)", color: "var(--accent-ink)" });
  return (
    <div style={{ ...card, padding: 0, overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 200 + cols.length * 100 }}>
        <thead>
          <tr>
            <th scope="col" style={{ ...qCol, ...muted, fontWeight: 500, borderBottom: "1px solid var(--line2)" }}>Qué se cuenta</th>
            {cols.map(f => (
              <th key={f.id ?? "-"} scope="col" style={{ ...td(f.id === "__total__", true), fontSize: 11, fontWeight: 600, color: "var(--muted2)", textTransform: "uppercase", whiteSpace: "normal", lineHeight: 1.3 }}>{f.nombre}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FILAS.map((fila, i) => {
            if (fila.tipo === "grupo") {
              return <tr key={i}><th scope="colgroup" colSpan={cols.length + 1} style={{ textAlign: "left", padding: "8px 8px 6px", fontSize: 12, fontWeight: 600, color: "var(--muted2)", background: "var(--soft)", position: "sticky", left: 0 }}>{fila.q}</th></tr>;
            }
            if (fila.tipo === "pct") {
              return (
                <tr key={i}>
                  <th scope="row" style={{ ...qCol, borderBottom: `1px solid ${azul ? "var(--line)" : "var(--line2)"}` }}>
                    <span style={{ fontWeight: 600 }}>9. % cumplimiento</span><span style={sub}>pagaron completo ÷ les tocaba · meta {ev.meta} %</span>
                  </th>
                  {cols.map(f => {
                    const p = pct(f.comp, f.base);
                    const a = antesDe(f); const pa = a ? pct(a.comp, a.base) : null;
                    return (
                      <td key={f.id ?? "-"} style={td(f.id === "__total__", !azul)}>
                        <PillPct p={p} meta={ev.meta} /><Flecha ahora={p} antes={pa} />
                        {conFlechas && pa !== null && <span style={sub}>antes {pa} %</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            }
            if (fila.tipo === "pct_si") {
              if (!azul) return null;
              return (
                <tr key={i}>
                  <th scope="row" style={{ ...qCol, ...qAzul, borderBottom: "1px solid var(--line2)" }}>
                    <span>↳ si se cuentan esas transferencias</span><span style={sub}>aproximado · el % oficial no cambia</span>
                  </th>
                  {cols.map(f => (
                    <td key={f.id ?? "-"} style={{ ...td(f.id === "__total__", true), ...tdAzul(f.id === "__total__") }}>
                      <PillPct p={pctSi(f)} meta={ev.meta} />
                      <span style={sub}>{f.comp_si ? `+${f.comp_si} completan` : "no cambia"}</span>
                    </td>
                  ))}
                </tr>
              );
            }
            if (fila.azul && !azul) return null;
            return (
              <tr key={i}>
                <th scope="row" style={{ ...qCol, ...(fila.azul ? qAzul : {}), borderBottom: `1px solid ${fila.sep ? "var(--line2)" : "var(--line)"}` }}>
                  <span style={{ color: fila.malo ? "var(--bad-ink)" : fila.azul ? "var(--accent-ink)" : "var(--text)", fontWeight: fila.malo ? 600 : 400 }}>{fila.n ? `${fila.n}. ` : ""}{fila.q}</span>
                  {fila.x && <span style={sub}>{fila.x}</span>}
                </th>
                {cols.map(f => {
                  const a = antesDe(f);
                  return (
                    <td key={f.id ?? "-"} style={{ ...td(f.id === "__total__", fila.sep), color: fila.malo ? "var(--bad-ink)" : "var(--text)", fontWeight: fila.malo || f.id === "__total__" ? 600 : 400, ...(fila.azul ? tdAzul(f.id === "__total__") : {}) }}>
                      {valor(fila, f)}
                      {fila.conFlecha && <Flecha ahora={fila.v(f)} antes={a ? fila.v(a) : null} menosEsMejor={fila.menosEsMejor} />}
                      {fila.conFlecha && a && <span style={sub}>antes {fila.v(a)}</span>}
                      {fila.sub && <span style={sub}>{fila.sub(f)}</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Celular: una tarjeta por supervisor ────────────────────────────────────────────────────────────

function TarjetasCelular({ ev, cols, antesDe }: { ev: Evaluacion; cols: FilaEvaluacion[]; antesDe: (f: FilaEvaluacion) => FilaEvaluacion | null }) {
  const par = (l: ReactNode, v: ReactNode, malo?: boolean, azul?: boolean) => (
    <>
      <span style={{ fontSize: 12, color: malo ? "var(--bad-ink)" : azul ? "var(--accent-ink)" : "var(--muted2)", minWidth: 0, paddingLeft: azul ? 8 : 0 }}>{l}</span>
      <span style={{ fontSize: 13, textAlign: "right", fontVariantNumeric: "tabular-nums", color: malo ? "var(--bad-ink)" : azul ? "var(--accent-ink)" : "var(--text)", fontWeight: malo ? 600 : 500 }}>{v}</span>
    </>
  );
  const azul = hayAzul(cols);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {cols.map(f => {
        const p = pct(f.comp, f.base);
        const a = antesDe(f); const pa = a ? pct(a.comp, a.base) : null;
        const total = f.id === "__total__";
        return (
          <section key={f.id ?? "-"} style={{ ...card, padding: 12, background: total ? "var(--soft2)" : "var(--card)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: "var(--text)", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{total ? "Todo el equipo" : f.nombre}</span>
              <PillPct p={p} meta={ev.meta} grande /><Flecha ahora={p} antes={pa} />
            </div>
            <div style={{ ...muted, marginBottom: 8 }}>{pa !== null ? `antes ${pa} % · ` : ""}meta {ev.meta} %</div>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: "6px 12px", alignItems: "baseline" }}>
              {par("Asignados (calle · guardadas)", `${f.asig} (${f.calle} · ${f.guard})`)}
              {par("Les tocaba pagar", f.base)}
              {par("Completo · parcial · no", `${f.comp} · ${f.parc} · ${f.nop}`)}
              {azul && par("↳ transferencia que entró después", `${(f.parc_sc ?? 0) + (f.nop_sc ?? 0)} · ${plata((f.parc_sc_plata ?? 0) + (f.nop_sc_plata ?? 0))}`, false, true)}
              {azul && par("↳ si se cuentan esas transferencias", `${pctSi(f) ?? "—"} %`, false, true)}
              {par("Inmovilizados (siguen) · de antes", `${f.inmov} (${f.siguen}) · ${f.ant}`)}
              {par("Reentregados", f.reent)}
              {f.pend !== null && par("Pagos por confirmar", f.pend)}
              {par("Liquidación · referidos · visitas · terminaciones", `${f.liq} · ${f.ref} · ${f.vis} · ${f.term}`)}
              {par("Debieron recogerse → recogidas · pagaron · plazo", `${f.rec_pas} → ${f.rec_rec} · ${f.rec_pag} · ${f.rec_plazo}`)}
              {par(<>No se recogieron<Flecha ahora={f.rec_no} antes={a ? a.rec_no : null} menosEsMejor /></>, `${f.rec_no} · ${plata(f.rec_plata)}`, true)}
              {azul && par("↳ con transferencia que entró después", `${f.rec_no_tarde ?? 0} · ${plata(f.rec_no_tarde_plata ?? 0)}`, false, true)}
              {azul && par("↳ y con ella pagaban toda la deuda", f.rec_no_cubre ?? 0, false, true)}
              {par("Por días en mora (≤7 · 8-14 · 15-30 · >30)", `${f.rec_b1} · ${f.rec_b2} · ${f.rec_b3} · ${f.rec_b4}`)}
              {par("Quedaron debiendo", `${f.parc + f.nop} · ${plata(f.plata)}`)}
            </div>
          </section>
        );
      })}
    </div>
  );
}
