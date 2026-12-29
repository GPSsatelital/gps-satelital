import type { NominaCobrador, GestionNomina, MotoSinGestion } from "./nominaCobradores";
import { VALOR_CICLO, VALOR_ATRASADO, VALOR_RETENCION, VALOR_REFERIDO, PCT_ATRASADO, EXTRA_RETENCION, DESDE_D122, totalesPorGrupo, TEXTO_SIN_GESTION } from "./nominaCobradores";

// EL DESPRENDIBLE DE NÓMINA DE UN COBRADOR — pedido textual del dueño (22-ago): "debe ser un
// documento detallado para que cada cobrador o subadmin pueda verificar bien qué le están
// pagando". Por eso va renglón por renglón: placa · cliente · qué gestión · fecha · valor.
// El cobrador lo revisa contra su semana, y las firmas dejan constancia de la entrega.
//
// Colores en hex a propósito, NUNCA var(--…): se abre en ventana aparte, sin el CSS de la app.

function cop(n: number) {
  return `$${Math.round(n).toLocaleString("es-CO")}`;
}

function fechaCorta(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("es-CO", { weekday: "short", day: "2-digit", month: "short" });
}

function fechaLarga(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" });
}

const TIPO_LABEL: Record<GestionNomina["tipo"], string> = {
  ciclo: "Ciclo a tiempo",
  ciclo_atrasado: `Ciclo atrasado (${PCT_ATRASADO}%)`,
  prorrateo: "Prorrateo (primer cobro)",
  retencion: "Retención",
  cuota_convenio: `Convenio de retenida (${PCT_ATRASADO}%)`,
  visita: "Visita domiciliaria",
  referido: "Referido propio (lo trajo)",
  ya_pagada: "Semana ya pagada",
};

/**
 * La fila de las retenciones en los totales. Se suma lo que vale cada una y no «N × $17.500»: desde el
 * 14-dic (D-122) una retención por una semana que ya había cubierto otra vale solo $10.000.
 */
function filaRetenciones(nomina: NominaCobrador): string {
  const rs = nomina.renglones.filter(r => r.tipo === "retencion");
  if (rs.length === 0) return "";
  const suma = rs.reduce((s, r) => s + r.valor, 0);
  const n = rs.length;
  const nombre = `${n} retenci${n === 1 ? "ón" : "ones"}`;
  const todas = rs.every(r => r.valor === VALOR_RETENCION);
  const cuantas10 = rs.filter(r => r.valor === EXTRA_RETENCION).length;
  const texto = todas ? `${nombre} × ${cop(VALOR_RETENCION)}`
    : `${nombre} (${cuantas10} a ${cop(EXTRA_RETENCION)}: su semana ya la había cubierto otra retención)`;
  return `<tr><td>${texto}</td><td class="num">${cop(suma)}</td></tr>`;
}

/**
 * El HTML del desprendible. Vive aparte de `generarDesprendibleNomina` para poder PROBARLO:
 * abrir una ventana e imprimir no se puede verificar en una prueba, pero el papel que firma el
 * cobrador sí — y es plata. (15-sep-2026)
 */
export function htmlDesprendibleNomina(
  nomina: NominaCobrador,
  nombreCobrador: string,
  desde: string,
  hasta: string,
  quienPagaNombre: string,
  /**
   * EL REVERSO (15-sep-2026): las motos asignadas que NO generaron gestión, con su motivo.
   * Va en el papel y no solo en la pantalla porque el desprendible es lo que el cobrador firma
   * y con lo que reclama: si solo dice lo que se le paga, no puede discutir lo que NO se le pagó.
   */
  extra?: { sinGestion?: MotoSinGestion[]; motosAsignadas?: number },
) {
  const sinGestion = extra?.sinGestion ?? [];
  const motosAsignadas = extra?.motosAsignadas ?? 0;
  const filas = nomina.renglones.map(r => `
    <tr>
      <td class="placa">${r.placa}</td>
      <td style="color:#64748b;font-size:10.5px">${r.grupo}</td>
      <td style="text-transform:uppercase">${r.cliente}</td>
      <td>${TIPO_LABEL[r.tipo]}${r.porque ? `<div class="detalle">${r.porque}</div>` : ""}</td>
      <td>${fechaCorta(r.fecha)}</td>
      <td class="num">${cop(r.valor)}</td>
    </tr>`).join("");

  // De qué portafolio sale la plata: cada gestión la paga el grupo dueño de la moto.
  const porGrupo = totalesPorGrupo(nomina.renglones);

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<title>Nómina ${nombreCobrador} — semana del ${desde}</title>
<style>
  @page { size: letter; margin: 12mm; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 12px; color: #0f172a; padding: 26px; }
  @media print { body { padding: 0; } }
  h1 { font-size: 18px; margin-bottom: 2px; }
  .sub { font-size: 12px; color: #64748b; margin-bottom: 4px; }
  .semana { font-size: 13px; font-weight: bold; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th { background: #f1f5f9; text-align: left; padding: 5px 8px; border: 1px solid #e2e8f0; font-size: 11px; text-transform: uppercase; color: #475569; }
  td { padding: 4px 8px; border: 1px solid #e2e8f0; }
  tr { page-break-inside: avoid; }
  thead { display: table-header-group; }
  .placa { font-weight: bold; letter-spacing: 0.5px; }
  .num { text-align: right; font-weight: bold; white-space: nowrap; }
  .totales { width: 100%; max-width: 380px; margin-left: auto; border-collapse: collapse; margin-bottom: 14px; }
  .totales td { border: none; padding: 3px 8px; }
  .totales .num { font-size: 12px; }
  .total-final td { border-top: 2px solid #0f172a; font-size: 15px; font-weight: bold; padding-top: 6px; }
  .conteo { font-size: 11.5px; color: #475569; margin: -12px 0 16px; }
  .no-pago-titulo { font-size: 12.5px; font-weight: bold; color: #92400e; margin: 4px 0 6px; }
  .motivo { background: #fffbeb; font-size: 11px; font-weight: bold; color: #92400e; text-transform: uppercase; }
  .detalle { font-size: 10.5px; color: #64748b; text-transform: none; margin-top: 1px; }
  .regla { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; font-size: 11px; color: #334155; line-height: 1.55; margin-bottom: 10px; }
  .cierre { page-break-inside: avoid; break-inside: avoid; }
  .firmas { display: flex; gap: 40px; margin-top: 40px; }
  .firmas > div { flex: 1; text-align: center; }
  .linea { border-top: 1px solid #0f172a; padding-top: 6px; font-weight: bold; text-transform: uppercase; }
  .rol { color: #64748b; font-weight: normal; font-size: 11px; }
</style>
</head>
<body>
  <h1>Liquidación de nómina — ${nombreCobrador.toUpperCase()}</h1>
  <div class="sub">Club de Moteros · Cartagena · Nómina de cobradores</div>
  <div class="semana">Semana del ${fechaLarga(desde)} al ${fechaLarga(hasta)}</div>
  ${motosAsignadas > 0 ? `<div class="conteo">${motosAsignadas} motos asignadas · ${motosAsignadas - sinGestion.length} con gestión · ${sinGestion.length} sin gestión</div>` : ""}

  <table>
    <thead>
      <tr><th>Placa</th><th>Grupo</th><th>Cliente</th><th>Gestión</th><th>Cuándo</th><th style="text-align:right">Valor</th></tr>
    </thead>
    <tbody>${filas}</tbody>
  </table>

  <table class="totales">
    ${nomina.ciclosATiempo > 0 ? `<tr><td>${nomina.ciclosATiempo} ciclo${nomina.ciclosATiempo === 1 ? "" : "s"} a tiempo × ${cop(VALOR_CICLO)}</td><td class="num">${cop(nomina.ciclosATiempo * VALOR_CICLO)}</td></tr>` : ""}
    ${nomina.prorrateos > 0 ? `<tr><td>${nomina.prorrateos} prorrateo${nomina.prorrateos === 1 ? "" : "s"} × ${cop(VALOR_CICLO)}</td><td class="num">${cop(nomina.prorrateos * VALOR_CICLO)}</td></tr>` : ""}
    ${nomina.ciclosAtrasados > 0 ? `<tr><td>${nomina.ciclosAtrasados} ciclo${nomina.ciclosAtrasados === 1 ? "" : "s"} atrasado${nomina.ciclosAtrasados === 1 ? "" : "s"} × ${cop(VALOR_ATRASADO)}</td><td class="num">${cop(nomina.ciclosAtrasados * VALOR_ATRASADO)}</td></tr>` : ""}
    ${nomina.cuotasConvenio > 0 ? `<tr><td>${nomina.cuotasConvenio} semana${nomina.cuotasConvenio === 1 ? "" : "s"} de convenio de retenida × ${cop(VALOR_ATRASADO)}</td><td class="num">${cop(nomina.cuotasConvenio * VALOR_ATRASADO)}</td></tr>` : ""}
    ${filaRetenciones(nomina)}
    ${nomina.yaPagadas > 0 ? `<tr><td>${nomina.yaPagadas} semana${nomina.yaPagadas === 1 ? "" : "s"} que ya se había${nomina.yaPagadas === 1 ? "" : "n"} pagado × ${cop(0)}</td><td class="num">${cop(0)}</td></tr>` : ""}
    ${nomina.referidos > 0 ? `<tr><td>${nomina.referidos} referido${nomina.referidos === 1 ? "" : "s"} propio${nomina.referidos === 1 ? "" : "s"} × ${cop(VALOR_REFERIDO)}</td><td class="num">${cop(nomina.referidos * VALOR_REFERIDO)}</td></tr>` : ""}
    <tr class="total-final"><td>TOTAL A PAGAR</td><td class="num">${cop(nomina.total)}</td></tr>
  </table>

  ${porGrupo.length > 0 ? `<table class="totales" style="margin-top:-6px">
    <tr><td colspan="2" style="font-size:10.5px;color:#64748b;text-transform:uppercase;font-weight:bold">De qué portafolio sale</td></tr>
    ${porGrupo.map(g => `<tr><td>${g.grupo}</td><td class="num">${cop(g.total)}</td></tr>`).join("")}
  </table>` : ""}

  ${sinGestion.length > 0 ? `
  <div class="no-pago-titulo">No se pagó — ${sinGestion.length} moto${sinGestion.length === 1 ? "" : "s"} de las asignadas</div>
  <table>
    <thead>
      <tr><th>Placa</th><th>Grupo</th><th>Cliente</th><th style="text-align:right">Valor</th></tr>
    </thead>
    <tbody>${
      // Agrupadas por motivo, y las que no tienen cliente al final: son las que no son gestión.
      [...new Set(sinGestion.map(f => f.motivo))]
        .sort((a, b) => Number(a === "sin_contrato") - Number(b === "sin_contrato"))
        .map(mv => {
          const lista = sinGestion.filter(f => f.motivo === mv);
          // El motivo va UNA vez, en la fila que encabeza el grupo. Repetirlo en cada renglón
          // llenaba el papel de la misma frase cinco veces seguidas.
          return `<tr><td colspan="4" class="motivo">${lista.length} · ${TEXTO_SIN_GESTION[mv]}</td></tr>` +
            lista.map(f => `
              <tr>
                <td class="placa">${f.placa}</td>
                <td style="color:#64748b;font-size:10.5px">${f.grupo}</td>
                <td style="text-transform:uppercase">${f.cliente}${f.detalle ? `<div class="detalle">${f.detalle}</div>` : ""}</td>
                <td class="num" style="color:#94a3b8">${cop(0)}</td>
              </tr>`).join("");
        }).join("")
    }</tbody>
  </table>` : ""}

  <div class="regla">
    <strong>Cómo se paga.</strong> Cada ciclo del cliente cobrado a tiempo vale ${cop(VALOR_CICLO)}
    (el semanal cada semana, el quincenal cada 15 días, el mensual al mes; el prorrateo del arranque
    vale completo). Un ciclo que entra atrasado vale el ${PCT_ATRASADO}% (${cop(VALOR_ATRASADO)}). El cliente con
    convenio debe su semana y la cuota del convenio como UN solo paquete: el ciclo se paga cuando el
    paquete completo entra (si una parte llegó tarde, vale el ${PCT_ATRASADO}%; mientras falte algo, no se paga) —
    las cuotas del convenio no se pagan por separado, y las adelantadas dejan cubiertas las semanas
    que vienen. Una moto retenida cuyo cliente sigue pagando su convenio vale el ${PCT_ATRASADO}% por semana.
    ${desde >= DESDE_D122
      ? `Retener una moto vale ${cop(VALOR_RETENCION)}: ${cop(EXTRA_RETENCION)} por el trabajo de guardarla y
    ${cop(VALOR_CICLO)} por la semana más vieja que debía el cliente, como si la hubiera pagado. Cuando el
    cliente la pague, esa semana sale en ${cop(0)}: ya se pagó. Las demás se pagan cuando el cliente las
    complete. Si se retiene otra vez por la misma semana, vale ${cop(EXTRA_RETENCION)}. Una semana que ya
    se pagó en una nómina cerrada no se vuelve a pagar. Con moto prestada, la semana del cliente es de su
    moto propia.`
      : `Retener una moto vale ${cop(VALOR_RETENCION)} (${cop(VALOR_CICLO)} + $10.000 por el trabajo de
    guardarla), una sola vez, la semana en que se retiene.`} Una moto en mora que ni pagó ni se retuvo
    no genera pago: no hubo gestión. Traer un cliente nuevo (referido propio) vale ${cop(VALOR_REFERIDO)}, una sola vez, en la semana en que ese cliente recibe su moto.
  </div>

  <div class="cierre">
    <div class="firmas">
      <div><div class="linea">${quienPagaNombre.toUpperCase()}<div class="rol">Quien cierra — Club de Moteros</div></div></div>
      <div><div class="linea">${nombreCobrador.toUpperCase()}<div class="rol">Supervisor — revisé el detalle y estoy de acuerdo</div></div></div>
    </div>
  </div>
</body>
</html>`;

  return html;
}

export function generarDesprendibleNomina(
  ...args: Parameters<typeof htmlDesprendibleNomina>
) {
  const ventana = window.open("", "_blank", "width=820,height=900");
  if (!ventana) return;
  ventana.document.write(htmlDesprendibleNomina(...args));
  ventana.document.close();
  ventana.focus();
  setTimeout(() => ventana.print(), 400);
}

// ── EL COMPROBANTE DEL PAGO DEL 15 Y EL 30 (D-057, parte 4) ─────────────────────────────────────
// El desprendible de cada semana dice "revisé y estoy de acuerdo"; este papel es el de la PLATA: qué
// semanas cerradas se le pagan al supervisor ese día y cuánto en total, con su firma de recibido.

export type PagoQuincenalPapel = {
  cobradorNombre: string;
  fecha: string;
  total: number;
  semanas: Array<{ semana_lunes: string; total: number }>;
  observacion?: string | null;
};

function textoSemanaPapel(lunes: string) {
  const d = new Date(lunes.slice(0, 10) + "T12:00:00");
  const fin = new Date(d); fin.setDate(fin.getDate() + 6);
  const f = (x: Date) => x.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
  return `Semana del ${f(d)} al ${f(fin)}`;
}

export function htmlComprobantePagoNomina(pago: PagoQuincenalPapel, quienPagaNombre: string): string {
  const filas = pago.semanas
    .slice().sort((a, b) => a.semana_lunes.localeCompare(b.semana_lunes))
    .map(s => `<tr><td>${textoSemanaPapel(s.semana_lunes)}</td><td class="num">${cop(Number(s.total))}</td></tr>`).join("");
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<title>Pago de nómina ${pago.cobradorNombre} — ${pago.fecha}</title>
<style>
  @page { size: letter; margin: 12mm; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 12px; color: #0f172a; padding: 26px; }
  @media print { body { padding: 0; } }
  h1 { font-size: 18px; margin-bottom: 2px; }
  .sub { font-size: 12px; color: #64748b; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th { background: #f1f5f9; text-align: left; padding: 5px 8px; border: 1px solid #e2e8f0; font-size: 11px; text-transform: uppercase; color: #475569; }
  td { padding: 6px 8px; border: 1px solid #e2e8f0; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .total td { font-weight: bold; font-size: 14px; background: #f8fafc; }
  .nota { font-size: 11px; color: #475569; line-height: 1.5; margin-bottom: 40px; }
  .firmas { display: flex; gap: 40px; margin-top: 50px; }
  .firmas > div { flex: 1; }
  .linea { border-top: 1px solid #0f172a; padding-top: 6px; font-weight: bold; text-transform: uppercase; }
  .rol { font-weight: normal; font-size: 11px; color: #64748b; text-transform: none; }
</style>
</head>
<body>
  <h1>Pago de nómina</h1>
  <div class="sub">${pago.cobradorNombre.toUpperCase()} · pagado el ${fechaLarga(pago.fecha)}</div>
  <table>
    <thead><tr><th>Semana cerrada</th><th style="text-align:right">Valor</th></tr></thead>
    <tbody>${filas}</tbody>
    <tr class="total"><td>TOTAL PAGADO</td><td class="num">${cop(pago.total)}</td></tr>
  </table>
  ${pago.observacion ? `<div class="nota"><strong>Observación:</strong> ${pago.observacion}</div>` : ""}
  <div class="nota">Cada semana ya fue revisada y firmada por el supervisor el miércoles de su cierre (el detalle
  de cada pago está en su desprendible). Este papel deja constancia de la entrega del dinero.</div>
  <div class="firmas">
    <div><div class="linea">${quienPagaNombre.toUpperCase()}<div class="rol">Quien paga — Club de Moteros</div></div></div>
    <div><div class="linea">${pago.cobradorNombre.toUpperCase()}<div class="rol">Supervisor — recibí conforme</div></div></div>
  </div>
</body>
</html>`;
}

export function imprimirComprobantePagoNomina(...args: Parameters<typeof htmlComprobantePagoNomina>) {
  const ventana = window.open("", "_blank", "width=820,height=900");
  if (!ventana) return;
  ventana.document.write(htmlComprobantePagoNomina(...args));
  ventana.document.close();
  ventana.focus();
  setTimeout(() => ventana.print(), 400);
}
