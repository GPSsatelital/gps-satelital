import React, { useMemo, useState, useEffect, useRef } from "react";
import ImgPrivada from "../components/ImgPrivada";
import type { ViewKey } from "../App";
import {
  usePagos,
  calcularAplicacion,
  calcularCuotaDia,
  generarFolio,
  esPagoDeCaja,
  fechaDeCaja,
  saldoAFavorDe,
  APLICADO_LO_REPARTE_LA_BD,
  repartoDelPago,
  type MetodoPago,
  type PagoEstado,
  type AplicadoPago,
  type Aplicado,
} from "../hooks/usePagos";
import { useContratos, diasDesdeUltimoPago, corteMigracionContrato, empalmePendiente, infoFinContrato } from "../hooks/useContratos";
import PanelEmpalme from "../components/PanelEmpalme";
import PanelGuardadoMoto from "../components/PanelGuardadoMoto";
import { useClientes } from "../hooks/useClientes";
import { useMotos, type GrupoMoto } from "../hooks/useMotos";
import { useGrupos } from "../hooks/useGrupos";
import { problemaNombreGrupo } from "../utils/grupos";
import { usePrestamos } from "../hooks/usePrestamos";
import { RecuadroPrestada } from "../components/MarcaPrestada";
import { etiquetaPrestada } from "../components/marcasPrestamo";
import { contratoTienePlaca } from "../utils/prestamoReemplazo";
import { useDeudas, type ConceptoDeuda, type Deuda } from "../hooks/useDeudas";
import { useConvenios } from "../hooks/useConvenios";
import { useIngresosNoIdentificados, normalizarRef } from "../hooks/useIngresosNoIdentificados";
import { useCuentasBancarias, cuentasDelGrupo, textoCuentas } from "../hooks/useCuentasBancarias";
import AvisoEnvio from "../components/AvisoEnvio";
import { useSubadmins } from "../hooks/useSubadmins";
import { SIN_SUPERVISOR, nombreDelFiltro, opcionesSupervisor, supervisorDelContrato } from "../utils/supervisorCartera";
import { useGestiones, type TipoGestion } from "../hooks/useGestiones";
import { useEnvioMensaje } from "../hooks/useEnvioMensaje";
import { claveParaBalde, baldeDeContrato, diasTexto, varsEstadoCuenta, motivoEstadoCuenta, lineaLegible, type ResultadoEnvio } from "../utils/mensajeria";
import { useAjustes } from "../hooks/useAjustes";
import { rastroSaldoFavor } from "../utils/saldoFavor";
import { rastroDeCubrimiento, fraseDeFechas } from "../utils/cubrimientoPago";
import { calendarioDelLibro } from "../utils/libroSemanas";
import { useDatosLibro } from "../hooks/useDatosLibro";
import { CalendarDays } from "lucide-react";

// Las DOS cifras de días que llevan los mensajes de mora y recolección, cada una con su palabra
// adentro (Meta no deja poner "días" fuera de la variable sin que quede "1 días"):
//   dias    = desde su último pago registrado — el cliente lo reconoce, pero un abono parcial la reinicia.
//   vencida = lo que lleva vencida la cuota — esa no la mueve un abono, y es la que manda para recoger.
// `dias` va vacío si nunca registró un pago: no se puede nombrar un último pago que no existe, así
// que la tubería bloquea el mensaje y pide gestionarlo por llamada.
function varsDeDias(c: { ultimoPagoFecha: string | null; diasSinPago: number; diasMora: number }) {
  return {
    dias: c.ultimoPagoFecha && c.diasSinPago < 999 ? diasTexto(c.diasSinPago) : "",
    vencida: diasTexto(c.diasMora),
  };
}
import { useAuth } from "../contexts/AuthContext";
import { useScope } from "../contexts/SubadminScopeContext";
import { useBackGuard } from "../contexts/BackNav";
import MoneyInput from "../components/MoneyInput";
import ModalConvenio from "../components/ModalConvenio";
import { generarHTMLEstadoCuenta, armarTextoEstadoCuenta, generarHTMLEstadoCuentaDetallado, type DatosEstadoCuenta, type DatosDetallado } from "../hooks/useDocumentos";
import ModalRecoleccion from "../components/ModalRecoleccion";
import ModalConfirmarPago from "../components/ModalConfirmarPago";
import SelectorCuentaBanco from "../components/SelectorCuentaBanco";
import ModalAmpliarConvenio from "../components/ModalAmpliarConvenio";
import ModalPartituraConvenio from "../components/ModalPartituraConvenio";
import ModalResolverTiempoFueraServicio from "../components/ModalResolverTiempoFueraServicio";
import { useUbicaciones } from "../hooks/useUbicaciones";
import { tiempoGuardadoPendiente, tramosDePrestamos, tramoDeRetencion } from "../utils/tiempoGuardado";
import { amortizarPartitura, plataAlConvenio } from "../utils/partituraConvenio";
import Placa from "../components/Placa";
import FotoCliente from "../components/FotoCliente";
import TicketTermico, { type TicketData } from "../components/TicketTermico";
import { useMensajesWhatsapp } from "../hooks/useMensajesWhatsapp";
import {
  calcularEstadoCartera as calcularEstadoCarteraCiclo,
  etiquetaSemanaDeMas,
  cuotaConvenioDelPeriodo,
  proximaCuotaConvenio,
  cuotaAcuerdoEnFecha,
  faltaDelAcuerdo,
  fechaProximoPago,
  loQueDebe,
  type LoQueDebe,
  calcularProrrateoInicial,
  calcularAhorroAplicado,
  tarifaPagadaPeriodoActual,
  ahorroPeriodoExacto,
  huecoCuotasHoy,
  desgloseExigible,
  cajasExigidasHasta,
  estaEnProrrateo,
  esDiaDePago,
  inicioPeriodoActual,
  proximoDiaPago,
  formatDiaPago,
  diaPagoPorConfirmar,
  totalPagadoPeriodoActual,
  inicioVentanaPagosISO,
  valorPeriodoReal,
  diasEnMora,
  diaPagoFrase,
  vaARecoleccion,
  MOTO_GUARDADA_NO_SE_RECOLECTA,
  abonadoDesdeLaFirma,
  type ContratoCiclo,
} from "../utils/cicloPago";
import { marcaDeFirma } from "../utils/convenioFirmas";
import { faltaElegirCuenta } from "../utils/cuentasDelDia";
import { desglosarBase, motivoNoSePuedeTrasladar } from "../utils/excedenteBase";
import { deudasYAcuerdos } from "../utils/cuentaLiquidacion";
import { useAbonosBase } from "../hooks/useAbonosBase";
import { hoyISO, hoyDate, hoyMasDias, fechaISO, fmtFechaLarga } from "../utils/fecha";
import FirmaHuellaEfectivo from "../components/FirmaHuellaEfectivo";
import { useEfectivoFirmaHuella } from "../hooks/useEfectivoFirmaHuella";
import { exigeFirmaHuella } from "../utils/firmaHuellaEfectivo";
import { Chip, Badge, Btn, type BadgeTone } from "../components/atomos";
import { ItemLista } from "../components/ListaEstandar";
import DeudasConHistoria from "../components/DeudasConHistoria";
import { yaAbonado, abonoQueSePierde } from "../utils/historiaDeudas";
import MontoOculto, { GrupoMontoOculto } from "../components/MontoOculto";

// ─── Styles ───────────────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 14,
  border: "1px solid var(--line2)",
  outline: "none",
  fontSize: 14,
  boxSizing: "border-box",
};
const labelStyle: React.CSSProperties = {
  marginBottom: 6,
  fontSize: 14,
  fontWeight: 600,
  color: "var(--muted2)",
};
const card: React.CSSProperties = {
  background: "var(--card)",
  borderRadius: 16,
  padding: 16,
  boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
  boxSizing: "border-box",
};
const primaryBtn: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--accent) 0%, var(--ok2) 100%)",
  color: "#0f172a",
  border: "none",
  borderRadius: 8,
  padding: "10px 16px",
  fontWeight: 600,
  cursor: "pointer",
  fontSize: 13,
};
const secondaryBtn: React.CSSProperties = {
  background: "var(--soft)",
  color: "var(--muted2)",
  border: "none",
  borderRadius: 8,
  padding: "10px 16px",
  fontWeight: 600,
  cursor: "pointer",
  fontSize: 13,
};

function miniBtn(bg: string, color: string): React.CSSProperties {
  return {
    background: bg,
    color,
    border: "none",
    borderRadius: 999,
    padding: "6px 12px",
    fontWeight: 700,
    fontSize: 12,
    cursor: "pointer",
  };
}

function formatDate(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-CO");
}

function fmt(n: number) {
  return Math.round(n).toLocaleString("es-CO");
}

// ─── Badges ───────────────────────────────────────────────────────────────────
function PagoBadge({ estado }: { estado: PagoEstado }) {
  const tone: Record<PagoEstado, BadgeTone> = {
    Confirmado: "ok",
    Pendiente: "warn",
    Rechazado: "bad",
  };
  return <Badge tone={tone[estado]}>{estado}</Badge>;
}

type EstadoCartera = "al-dia" | "gabela" | "mora";

// Estilo/etiqueta por estado de cartera — fuente ÚNICA para el badge y la franja del detalle
// (antes la franja usaba otra función que no contaba el convenio → decía "Gabela" mientras
// el badge decía "Al día").
const ESTADO_CARTERA_STYLE: Record<EstadoCartera, { bg: string; color: string; label: string }> = {
  "al-dia": { bg: "var(--ok-soft)", color: "var(--ok-ink)", label: "● Al día" },
  gabela: { bg: "var(--warn-soft)", color: "var(--warn-ink)", label: "▲ Gabela" },
  mora: { bg: "var(--bad-soft)", color: "var(--bad-ink)", label: "✕ Mora" },
};

const ESTADO_CARTERA_TONE: Record<EstadoCartera, BadgeTone> = {
  "al-dia": "ok",
  gabela: "warn",
  mora: "bad",
};

function EstadoBadge({ estado }: { estado: EstadoCartera }) {
  return <Badge tone={ESTADO_CARTERA_TONE[estado]}>{ESTADO_CARTERA_STYLE[estado].label}</Badge>;
}

function InfoBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      style={{
        background: highlight ? "var(--accent-soft2)" : "var(--soft2)",
        borderRadius: 12,
        padding: "10px 14px",
        border: highlight ? "1px solid var(--accent-line)" : "1px solid var(--line)",
      }}
    >
      <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ marginTop: 4, fontSize: 15, fontWeight: 700, color: highlight ? "var(--accent-ink)" : "var(--text)" }}>{value}</div>
    </div>
  );
}

// ─── Day-of-week logic ────────────────────────────────────────────────────────
const DIAS_LABEL = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const MESES_LABEL = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];

function fmtFecha(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return `${DIAS_LABEL[d.getDay()]} ${d.getDate()} ${MESES_LABEL[d.getMonth()]}`;
}

type EstadoCuenta = {
  formaPago: string;
  diaPago: string;
  ultimoPago: string | null;
  pagadoHasta: string | null;
  proximoPago: string;
  diasEstado: number;
  etiqueta: "Adelantado" | "Al día" | "Gabela" | "Mora";
  colorEtiqueta: string;
  bgEtiqueta: string;
};

function calcEstadoCuenta(
  contrato: ContratoCiclo,
  pagosConfirmados: Array<{ fecha: string; valor: number }>,
): EstadoCuenta {
  const hoy = hoyDate();
  const hoyStr = hoyISO();
  const formaPago = contrato.forma_pago;
  const fechaEntrega = contrato.fecha_entrega ?? null;

  const sorted = [...pagosConfirmados].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const ultimoPago = sorted[0]?.fecha ?? null;

  if (formaPago === "Diario") {
    if (!ultimoPago) {
      // Contrato diario nuevo sin pagos: al día hasta mañana
      return { formaPago, diaPago: "Diario", ultimoPago: null, pagadoHasta: null, proximoPago: hoyStr, diasEstado: 0, etiqueta: "Al día", colorEtiqueta: "var(--ok-ink)", bgEtiqueta: "var(--ok-soft)" };
    }
    const ultimo = new Date(ultimoPago + "T00:00:00");
    const diasDesde = Math.floor((hoy.getTime() - ultimo.getTime()) / 86400000);
    const pagadoHasta = ultimoPago;
    const manana = new Date(hoy); manana.setDate(manana.getDate() + 1);
    const proximoPago = manana.toISOString().slice(0, 10);
    if (diasDesde === 0) return { formaPago, diaPago: "Diario", ultimoPago, pagadoHasta, proximoPago, diasEstado: 0, etiqueta: "Al día", colorEtiqueta: "var(--ok-ink)", bgEtiqueta: "var(--ok-soft)" };
    if (diasDesde === 1) return { formaPago, diaPago: "Diario", ultimoPago, pagadoHasta, proximoPago, diasEstado: 1, etiqueta: "Gabela", colorEtiqueta: "var(--warn-ink)", bgEtiqueta: "var(--warn-soft)" };
    return { formaPago, diaPago: "Diario", ultimoPago, pagadoHasta, proximoPago: hoyStr, diasEstado: diasDesde, etiqueta: "Mora", colorEtiqueta: "var(--bad-ink)", bgEtiqueta: "var(--bad-soft)" };
  }

  const d = inicioPeriodoActual(contrato, hoy);
  const inicioPeriodo = d.toISOString().slice(0, 10);
  const prox = proximoDiaPago(contrato, d);
  const proximoPago = prox.toISOString().slice(0, 10);

  // Mismo criterio que calcularEstadoCartera (fuente única): período real del contrato
  // + prepago de víspera, y comparando el MONTO contra la cuota — antes cualquier abono
  // parcial (o un pago del período anterior hecho esta semana) marcaba "Al día".
  const desdeISO = inicioVentanaPagosISO(contrato, hoy);
  const pagadoPeriodo = sorted.filter(p => p.fecha >= desdeISO).reduce((acc, p) => acc + p.valor, 0);
  const pagoPeriodo = sorted.find(p => p.fecha >= desdeISO);
  if (pagoPeriodo && pagadoPeriodo >= valorPeriodoReal(contrato)) {
    const pagadoHasta = new Date(prox);
    pagadoHasta.setDate(pagadoHasta.getDate() - 1);
    return {
      formaPago, diaPago: formatDiaPago(contrato), ultimoPago: pagoPeriodo.fecha,
      pagadoHasta: pagadoHasta.toISOString().slice(0, 10),
      proximoPago, diasEstado: 0,
      etiqueta: "Al día", colorEtiqueta: "var(--ok-ink)", bgEtiqueta: "var(--ok-soft)",
    };
  }

  // Si el contrato fue entregado después del inicio del período → aún no vence el primer cobro
  if (fechaEntrega && fechaEntrega >= inicioPeriodo) {
    return {
      formaPago, diaPago: formatDiaPago(contrato), ultimoPago: null, pagadoHasta: null,
      proximoPago, diasEstado: 0,
      etiqueta: "Al día", colorEtiqueta: "var(--ok-ink)", bgEtiqueta: "var(--ok-soft)",
    };
  }

  const diasDesde = Math.floor((hoy.getTime() - d.getTime()) / 86400000);
  const etiqueta = diasDesde === 0 ? "Al día" : diasDesde === 1 ? "Gabela" : "Mora";
  const colorEtiqueta = diasDesde <= 1 ? "var(--warn-ink)" : "var(--bad-ink)";
  const bgEtiqueta = diasDesde <= 1 ? "var(--warn-soft)" : "var(--bad-soft)";
  return {
    formaPago, diaPago: formatDiaPago(contrato), ultimoPago,
    pagadoHasta: ultimoPago ? (() => {
      const u = new Date(ultimoPago + "T00:00:00");
      const siguienteDesdeUltimo = proximoDiaPago(contrato, u);
      siguienteDesdeUltimo.setDate(siguienteDesdeUltimo.getDate() - 1);
      return siguienteDesdeUltimo.toISOString().slice(0, 10);
    })() : null,
    proximoPago: inicioPeriodo,
    diasEstado: diasDesde,
    etiqueta: etiqueta as EstadoCuenta["etiqueta"],
    colorEtiqueta, bgEtiqueta,
  };
}

// ─── Panel de recibo ─────────────────────────────────────────────────────────
type DatosRecibo = {
  /** Para anotar la gestión del envío (mig 133). Null solo si el pago quedó sin contrato. */
  contratoId: string | null;
  folio: string;
  fecha: string;
  clienteNombre: string;
  clienteTel: string;
  clienteWhatsapp: string;
  placa: string;
  grupo: string;
  valor: number;
  metodo: string;
  estado: "Confirmado" | "Pendiente";
  // Detalle de cuenta — para que el cliente sepa exactamente cuánto le falta.
  debiaTotal: number;
  aplicadoTarifa: number;
  aplicadoDeuda: number;
  aplicadoConvenio: number;
  aplicadoSaldoFavor: number;
  pendienteDespues: number;
  convenioAbonado: number | null;
  convenioRestante: number | null;
};

// Traduce el recibo de pago (diseño de pantalla) al ticket térmico compacto para imprimir.
function ticketPagoData(datos: DatosRecibo): TicketData {
  const m = (n: number) => `$ ${Math.round(n).toLocaleString("es-CO")}`;
  const lineas: TicketData["lineas"] = [{ label: "Debía en total", valor: m(datos.debiaTotal) }];
  if (datos.aplicadoTarifa > 0) lineas.push({ label: "A la cuota", valor: m(datos.aplicadoTarifa) });
  if (datos.aplicadoDeuda > 0) lineas.push({ label: "A deuda", valor: m(datos.aplicadoDeuda) });
  if (datos.aplicadoConvenio > 0) lineas.push({ label: "A convenio", valor: m(datos.aplicadoConvenio) });
  if (datos.aplicadoSaldoFavor > 0) lineas.push({ label: "Saldo a favor", valor: m(datos.aplicadoSaldoFavor) });
  lineas.push({ label: "Le queda pendiente", valor: m(datos.pendienteDespues), fuerte: true });
  if (datos.convenioAbonado != null) {
    lineas.push({ label: "Abonó al convenio", valor: m(datos.convenioAbonado) });
    lineas.push({ label: "Falta del convenio", valor: m(datos.convenioRestante ?? 0) });
  }
  return {
    titulo: "COMPROBANTE DE PAGO",
    grupo: datos.grupo,
    folio: datos.folio,
    fecha: datos.fecha,
    cliente: datos.clienteNombre,
    placa: datos.placa || undefined,
    montoLabel: `MONTO PAGADO (${datos.metodo})`,
    monto: datos.valor,
    lineas,
    nota: datos.estado === "Confirmado" ? "PAGO CONFIRMADO" : "Pendiente de validacion en caja",
  };
}

function ReciboPanel({ datos, onCerrar, onAviso }: {
  datos: DatosRecibo;
  onCerrar: () => void;
  /** Cómo le fue al mensaje. Se avisa hacia arriba porque el aviso flotante vive en la vista. */
  onAviso: (a: { nombre: string; r: ResultadoEnvio }) => void;
}) {
  const { enviar } = useEnvioMensaje();
  const [fase, setFase] = useState<"ver" | "whatsapp">("ver");
  const [otroNum, setOtroNum] = useState("");
  const { render } = useMensajesWhatsapp();

  function buildMsg() {
    // El desglose financiero es automático (comodín {detalle}); el envoltorio/saludo
    // del recibo lo controla la plantilla editable en Configuración.
    const detalle = "\n" + [
      `Folio: ${datos.folio}`,
      `Fecha: ${new Date(datos.fecha + "T00:00:00").toLocaleDateString("es-CO")}`,
      `Cliente: ${datos.clienteNombre}`,
      datos.placa ? `Placa: ${datos.placa}` : "",
      `Monto: $${Math.round(datos.valor).toLocaleString("es-CO")}`,
      `Método: ${datos.metodo}`,
      "",
      "*Detalle de su cuenta:*",
      `Debía en total: $${Math.round(datos.debiaTotal).toLocaleString("es-CO")}`,
      datos.aplicadoTarifa > 0 ? `→ A la cuota: $${Math.round(datos.aplicadoTarifa).toLocaleString("es-CO")}` : "",
      datos.aplicadoDeuda > 0 ? `→ A deuda: $${Math.round(datos.aplicadoDeuda).toLocaleString("es-CO")}` : "",
      datos.aplicadoConvenio > 0 ? `→ A convenio: $${Math.round(datos.aplicadoConvenio).toLocaleString("es-CO")}` : "",
      datos.aplicadoSaldoFavor > 0 ? `→ Saldo a favor: $${Math.round(datos.aplicadoSaldoFavor).toLocaleString("es-CO")}` : "",
      `Le queda pendiente: $${Math.round(datos.pendienteDespues).toLocaleString("es-CO")}`,
      datos.convenioAbonado != null ? `Abonó hoy al convenio: $${Math.round(datos.convenioAbonado).toLocaleString("es-CO")}` : "",
      datos.convenioAbonado != null ? `Le falta del convenio: $${Math.round(datos.convenioRestante ?? 0).toLocaleString("es-CO")}` : "",
      "",
      datos.estado === "Confirmado"
        ? "✅ PAGO CONFIRMADO. ¡Gracias por su pago!"
        : "⏳ Pago recibido, pendiente de validación en caja.",
    ].filter(Boolean).join("\n");
    const texto = render("recibo", {
      nombre: datos.clienteNombre.toUpperCase(),
      valor: `$${Math.round(datos.valor).toLocaleString("es-CO")}`,
      folio: datos.folio,
      fecha: new Date(datos.fecha + "T00:00:00").toLocaleDateString("es-CO"),
      detalle,
    });
    return texto;
  }

  function abrirWA(numero: string) {
    const m = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
    // Dos momentos distintos (corrección del dueño, 8-sep): si el pago aún está PENDIENTE (una
    // transferencia reportada) lo que va es el ACUSE — "lo recibimos, lo estamos verificando" —;
    // el RECIBO solo cuando quedó confirmado. Por ZALA sale la plantilla con sus variables y, como
    // texto dentro de la ventana de 24 h, el detalle completo (el desglose no cabe en Meta).
    const pendiente = datos.estado === "Pendiente";
    void enviar({
      contratoId: datos.contratoId,
      telefono: numero,
      clave: pendiente ? "acuse_comprobante" : "recibo",
      vars: pendiente
        ? { nombre: datos.clienteNombre.toUpperCase(), valor: m(datos.valor), placa: datos.placa }
        : {
            folio: datos.folio,
            fecha: new Date(datos.fecha + "T00:00:00").toLocaleDateString("es-CO"),
            nombre: datos.clienteNombre.toUpperCase(),
            placa: datos.placa,
            valor: m(datos.valor),
            pendiente: m(datos.pendienteDespues),
          },
      textoLibre: buildMsg(),
      resultado: pendiente ? "Acuse de comprobante recibido" : "Recibo de pago enviado por WhatsApp",
    }).then(r => onAviso({ nombre: datos.clienteNombre.toUpperCase(), r }));
  }

  const telRegistrado = datos.clienteWhatsapp || datos.clienteTel;

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 90, padding: "0 0 0 0" }}
      onClick={onCerrar}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 480, background: "var(--card)", borderRadius: "20px 20px 0 0", padding: 24, maxHeight: "85dvh", overflowY: "auto" }}
      >
        {/* Encabezado (no se imprime) */}
        <div className="recibo-no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)" }}>🧾 Recibo de pago</div>
          <button onClick={onCerrar} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--faint)" }}>✕</button>
        </div>

        {/* Ticket — esto es lo único que se imprime (ver #recibo-ticket / @media print más abajo) */}
        <div id="recibo-ticket">
          <div style={{ textAlign: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", letterSpacing: 0.5 }}>CLUB MOTEROS CARTAGENA</div>
            {datos.grupo && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{datos.grupo}</div>}
            <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 4 }}>Comprobante de pago</div>
            {/* Misma jerarquía que el ticket impreso: la placa manda. */}
            {datos.placa && (
              <div style={{ marginTop: 8 }}>
                <Placa placa={datos.placa} grupo={datos.grupo} size="lg" />
              </div>
            )}
          </div>

          <div style={{ background: "var(--soft2)", borderRadius: 14, padding: "14px 16px", marginBottom: 16, display: "grid", gap: 8 }}>
            {[
              ["Folio",    datos.folio],
              ["Fecha",    new Date(datos.fecha + "T00:00:00").toLocaleDateString("es-CO")],
              ["Cliente",  datos.clienteNombre],
              ["Monto",    `$${Math.round(datos.valor).toLocaleString("es-CO")}`],
              ["Método",   datos.metodo],
            ].map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--line)", paddingBottom: 6 }}>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>{l}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", textTransform: l === "Cliente" ? "uppercase" : "none" }}>{v}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 2 }}>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>Estado</span>
              <span style={{ padding: "4px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700,
                background: datos.estado === "Confirmado" ? "var(--ok-soft)" : "var(--warn-soft)",
                color: datos.estado === "Confirmado" ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                {datos.estado === "Confirmado" ? "✅ Confirmado" : "⏳ Pendiente validación"}
              </span>
            </div>
          </div>

          <div style={{ background: "var(--soft2)", borderRadius: 14, padding: "14px 16px", marginBottom: 16, display: "grid", gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", marginBottom: 2 }}>Detalle de su cuenta</div>
            {[
              ["Debía en total",       `$${Math.round(datos.debiaTotal).toLocaleString("es-CO")}`],
              datos.aplicadoTarifa > 0 ? ["→ A la cuota", `$${Math.round(datos.aplicadoTarifa).toLocaleString("es-CO")}`] : null,
              datos.aplicadoDeuda > 0 ? ["→ A deuda", `$${Math.round(datos.aplicadoDeuda).toLocaleString("es-CO")}`] : null,
              datos.aplicadoConvenio > 0 ? ["→ A convenio", `$${Math.round(datos.aplicadoConvenio).toLocaleString("es-CO")}`] : null,
              datos.aplicadoSaldoFavor > 0 ? ["→ Saldo a favor", `$${Math.round(datos.aplicadoSaldoFavor).toLocaleString("es-CO")}`] : null,
              ["Le queda pendiente",  `$${Math.round(datos.pendienteDespues).toLocaleString("es-CO")}`],
            ].filter(Boolean).map((fila) => {
              const [l, v] = fila as [string, string];
              return (
                <div key={l} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>{l}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>{v}</span>
                </div>
              );
            })}
            {datos.convenioAbonado != null && (
              <>
                <div style={{ borderTop: "1px solid var(--line)", marginTop: 4, paddingTop: 6, fontSize: 12, fontWeight: 700, color: "var(--muted2)" }}>Convenio</div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>Abonó hoy al convenio</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>${Math.round(datos.convenioAbonado).toLocaleString("es-CO")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>Le falta del convenio</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>${Math.round(datos.convenioRestante ?? 0).toLocaleString("es-CO")}</span>
                </div>
              </>
            )}
          </div>

          <div style={{ textAlign: "center", fontSize: 11, color: "var(--faint)" }}>¡Gracias por su pago!</div>
        </div>

        {/* Ticket térmico — oculto en pantalla, es lo único que se imprime (80mm, negro) */}
        <TicketTermico modo="print" datos={ticketPagoData(datos)} />

        {fase === "ver" && (
          <div className="recibo-no-print" style={{ display: "grid", gap: 10 }}>
            <button
              onClick={() => setFase("whatsapp")}
              style={{ ...primaryBtn, width: "100%", padding: "13px 16px", fontSize: 15 }}
            >
              💬 Enviar por WhatsApp
            </button>
            <button
              onClick={() => window.print()}
              style={{ ...secondaryBtn, width: "100%", padding: "13px 16px", fontSize: 15 }}
            >
              🖨️ Imprimir recibo
            </button>
          </div>
        )}

        {fase === "whatsapp" && (
          <div className="recibo-no-print" style={{ display: "grid", gap: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--muted2)", marginBottom: 2 }}>¿A qué número enviar?</div>

            {telRegistrado && (
              <button
                onClick={() => abrirWA(telRegistrado)}
                style={{ ...secondaryBtn, textAlign: "left", padding: "12px 16px" }}
              >
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Número registrado</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginTop: 2 }}>📱 {telRegistrado}</div>
              </button>
            )}

            <div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>Otro número</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={otroNum}
                  onChange={e => setOtroNum(e.target.value)}
                  placeholder="Ej: 3001234567"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <button
                  onClick={() => abrirWA(otroNum)}
                  disabled={!otroNum.trim()}
                  style={{ ...primaryBtn, opacity: !otroNum.trim() ? 0.5 : 1, whiteSpace: "nowrap" }}
                >
                  Enviar
                </button>
              </div>
            </div>

            {telRegistrado && otroNum.trim() && (
              <button
                onClick={() => { abrirWA(telRegistrado); setTimeout(() => abrirWA(otroNum), 600); }}
                style={{ ...primaryBtn, width: "100%", padding: "12px 16px" }}
              >
                Enviar a los dos números
              </button>
            )}

            <button onClick={() => setFase("ver")} style={{ ...secondaryBtn, width: "100%", fontSize: 13 }}>← Volver</button>
          </div>
        )}
      </div>
    </div>
  );
}

type TabKey = "hoy" | "contratos" | "dinero" | "historial";
type FiltroContratos = "todos" | "mora" | "gabela" | "al-dia" | "pagan-hoy" | "convenio" | "retenidos" | "empalme";

type ProtocoloStep = { paso: number; label: string; color: string; bg: string; accionRecomendada: string };
/** `dias` = días que lleva VENCIDA la cuota (`diasMora`), no días desde el último pago. El paso 4
 *  es la misma decisión que el balde Recolección del panel Hoy (`vaARecoleccion`) y tienen que
 *  coincidir: por eso llega `recolectable` ya decidido, en vez de volver a mirar solo los días.
 *  Con la moto guardada en la empresa no hay sirena, apagado ni recolección: mensajes y llamadas
 *  (decisión del dueño, 29-sep). */
function calcProtocoloStep(dias: number, recolectable: boolean, motoGuardada: boolean): ProtocoloStep {
  if (motoGuardada && dias >= 1) return { paso: 2, label: "Llamada (moto guardada)", color: "var(--warn-ink)", bg: "var(--warn-soft)", accionRecomendada: "llamada" };
  if (dias <= 0) return { paso: 1, label: "Recordatorio", color: "var(--accent)", bg: "var(--accent-soft)", accionRecomendada: "mensaje_recordatorio" };
  if (dias === 1) return { paso: 2, label: "Llamada + Sirena", color: "var(--warn-ink)", bg: "var(--warn-soft)", accionRecomendada: "llamada" };
  if (dias <= 3 || !recolectable) return { paso: 3, label: "Apagado Remoto", color: "var(--bad-ink)", bg: "var(--bad-soft)", accionRecomendada: "otro" };
  return { paso: 4, label: "RECOLECCION FISICA", color: "var(--card)", bg: "var(--bad-ink2)", accionRecomendada: "recoleccion" };
}

/** Agrupa filas por `contrato_id` conservando el orden en que llegan. Nadie modifica las listas
 *  que devuelve: se leen, se filtran o se copian. */
function agruparPorContrato<T extends { contrato_id?: string | null }>(filas: T[]): Map<string, T[]> {
  const grupos = new Map<string, T[]>();
  for (const f of filas) {
    if (!f.contrato_id) continue;
    const lista = grupos.get(f.contrato_id);
    if (lista) lista.push(f);
    else grupos.set(f.contrato_id, [f]);
  }
  return grupos;
}
const SIN_FILAS: never[] = [];

// ─── Main component ───────────────────────────────────────────────────────────
export default function CobrosView({ initialOpenForm = false, onNavigate, puedeHistorial = true, initialFilter = "" }: { initialOpenForm?: boolean; onNavigate?: (view: ViewKey, filter?: string) => void; puedeHistorial?: boolean;
  /** Abrir Cartera ya filtrada desde otra pantalla (Reportes, 2-oct-2026). Formato: "contratos:mora",
   *  "contratos:retenidos", "hoy:recoleccion"…, y opcional ";grupo:COSTA". Vacío = como siempre. */
  initialFilter?: string }) {
  const { profile, puede } = useAuth();
  const { filtrarContratos } = useScope();
  const { subadmins, nombreSubadmin } = useSubadmins();

  const { pagos, loading: loadingPagos, error: errorPagos, recargar: recargarPagos, registrarPago, leerReparto, aplicarSaldoFavor, subirComprobante, registrarCobroCampo, marcarEntregadoCaja, confirmarPago, rechazarPago, eliminarPago, pagosDelContrato } =
    usePagos();
  const { contratos: todosContratos, loading: loadingContratos, cerrarEmpalme } = useContratos();
  const { clientes } = useClientes();
  const { motos } = useMotos();
  const { paraFiltrar: paraFiltrarGrupos } = useGrupos();
  // `filtrarContratos` se crea de nuevo en cada render y al SUBADMIN le devuelve una lista nueva
  // cada vez: sin este useMemo, toda la cuenta de la cartera se rehacía con cada movimiento de la
  // pantalla. Su resultado depende solo de la lista, de las motos (de quién es cada una) y de
  // quién entró.
  const contratos = useMemo(
    () => filtrarContratos(todosContratos),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todosContratos, motos, profile?.id, profile?.role],
  );
  // Los préstamos de reemplazo también dejan la moto guardada (caso IEW64I, 3-sep): sin esto el
  // tiempo sin resolver de un préstamo no aparecía por ningún lado.
  const { prestamos } = usePrestamos();
  const { deudas, registrarDeuda, editarDeuda, eliminarDeuda } = useDeudas();
  const { buscarPorReferencia, consumirPorPago } = useIngresosNoIdentificados();
  const { cuentas: cuentasBancarias } = useCuentasBancarias();
  const { convenios, convenioPorCobrarDelContrato, totalConveniosDelContrato, guardarPartitura } = useConvenios();
  const { gestiones, registrarGestion } = useGestiones();
  // Todos los mensajes de esta pantalla salen por la tubería única (plantilla + variables, con
  // rastro real); el render del texto vive adentro de `enviar`.
  const { enviar } = useEnvioMensaje();
  // El número de la línea oficial, para decirle al funcionario a dónde debe escribir el cliente.
  const { valor: ajuste } = useAjustes();

  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  // El cobrador (SUBADMIN) arranca en "Para hacer hoy" (sus tareas del día); el resto en la
  // lista de contratos. Antes todos abrían en "Todos" y un cobrador podía no descubrir su panel.
  const [activeTab, setActiveTab] = useState<TabKey>(profile?.role === "SUBADMIN" ? "hoy" : "contratos");
  const [filtroContratos, setFiltroContratos] = useState<FiltroContratos>("todos");
  const [filtroGrupoContratos, setFiltroGrupoContratos] = useState<"todos" | GrupoMoto>("todos");
  // El supervisor elegido (D-118): lo eligen el ADMIN_PRINCIPAL y el ADMIN en la barra de arriba, o
  // llega desde Reportes ("Abrir en Cartera" de un cobrador). Filtra TODA la Cartera (números,
  // listas, por confirmar, historial), no solo la lista: es ver la Cartera como la ve él. Vive
  // mientras se está en Cartera; al salir y volver arranca en «Todos».
  const [filtroCobradorContratos, setFiltroCobradorContratos] = useState<string | null>(null);
  const puedeElegirSupervisor = profile?.role === "ADMIN_PRINCIPAL" || profile?.role === "ADMIN";
  const [modalCampoAbierto, setModalCampoAbierto] = useState(false);
  const [contratoSeleccionadoId, setContratoSeleccionadoId] = useState<string | null>(null);
  // Atrás cierra el detalle del contrato en vez de saltar de módulo.
  useBackGuard(contratoSeleccionadoId !== null, () => setContratoSeleccionadoId(null));
  const [busqueda, setBusqueda] = useState("");

  // Modal de registro rápido de pago (desde acción rápida del dashboard) — estado propio e independiente
  const [modalPago, setModalPago] = useState(initialOpenForm);
  const [modalBusqueda, setModalBusqueda] = useState("");
  const [modalContratoId, setModalContratoId] = useState<string | null>(null);
  const [modalListaAbierta, setModalListaAbierta] = useState(false);
  const [modalValor, setModalValor] = useState("");
  const [modalMetodo, setModalMetodo] = useState<MetodoPago>("Efectivo");
  // Fecha REAL en que pagó el cliente (mig 064). Por defecto hoy; se puede mover hacia atrás
  // cuando reporta tarde (transfirió el domingo y avisó el lunes). Nunca al futuro.
  const [modalFechaPago, setModalFechaPago] = useState(hoyISO());
  // N° de referencia de la transferencia (obligatorio): es lo que permite comprobar que el
  // dinero sí entró, cruzándolo contra las partidas que nadie reclamó.
  const [modalReferencia, setModalReferencia] = useState("");
  // Fecha que vino COMPROBADA del banco (por el cruce), para poder devolverla a hoy si la
  // referencia deja de cruzar — sin pisar una fecha que el funcionario haya puesto a mano.
  const [modalFechaDelBanco, setModalFechaDelBanco] = useState<string | null>(null);
  // El funcionario verificó en el extracto que esa referencia cubre a dos clientes distintos.
  const [modalRefRepetidaOk, setModalRefRepetidaOk] = useState(false);
  // El funcionario validó con la foto del comprobante un valor distinto al que muestra el banco.
  const [modalDescuadreOk, setModalDescuadreOk] = useState(false);
  // A cuál cuenta de la empresa cayó (mig 087). Sin esto la caja da un solo total por grupo y
  // COSTA, que recibe en dos cuentas, no se puede cuadrar contra cada extracto por separado.
  const [modalCuentaId, setModalCuentaId] = useState<string | null>(null);
  // Convenio activo al que se le va a agregar una deuda nueva (sin rehacerlo ni perder abonos).
  const [ampliandoConvenio, setAmpliandoConvenio] = useState<import("../hooks/useConvenios").Convenio | null>(null);
  // EL PRE-PASO DEL CONVENIO también en Cartera (caso IGC46I, 25-ago): la decisión del tiempo
  // guardado solo se preguntaba desde Inmovilizaciones; por Cartera pasaba derecho y el convenio
  // nacía cobrando las semanas que la moto pasó en la empresa.
  const { recepciones, acuerdos } = useUbicaciones();
  const [preResolverConv, setPreResolverConv] = useState(false);
  // La partitura del convenio (mig 116): el editor para escribirle la lista a los viejos.
  const [editandoPartitura, setEditandoPartitura] = useState(false);
  const [guardandoPartitura, setGuardandoPartitura] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalExito, setModalExito] = useState(false);
  const [modalComprobante, setModalComprobante] = useState<File | null>(null);
  const [modalSubiendo, setModalSubiendo] = useState(false);
  const registrandoPagoRef = useRef(false);   // anti-doble-clic al registrar (ver handleRegistrarPagoModal)
  const registrandoCampoRef = useRef(false);  // lo mismo para el cobro en la calle

  // Recibo panel
  const [reciboData, setReciboData] = useState<DatosRecibo | null>(null);

  // (El registro de pago inline del detalle se eliminó — el pago va por el modal
  //  flotante. `procesando` se conserva: lo usan muchos botones de la vista.)
  const [procesando, setProcesando] = useState(false);
  const [confirmarModalOpen, setConfirmarModalOpen] = useState(false);
  const [confirmarCampoOpen, setConfirmarCampoOpen] = useState(false);
  const [recolectandoId] = useState<string | null>(null);
  const [recoleccionModal, setRecoleccionModal] = useState<{
    contratoId: string; clienteId: string; clienteNombre: string; motoId: string | null; placa: string;
  } | null>(null);

  // Gestion form state
  const [tipoGestion, setTipoGestion] = useState<TipoGestion>("llamada");
  const [resultadoGestion, setResultadoGestion] = useState("");
  const [gestionError, setGestionError] = useState<string | null>(null);
  const [gestionExito, setGestionExito] = useState(false);

  // Deuda form state
  const [deudaConcepto, setDeudaConcepto] = useState<ConceptoDeuda>("daño_vehiculo");
  const [deudaDescripcion, setDeudaDescripcion] = useState("");
  const [deudaMonto, setDeudaMonto] = useState("");
  const [deudaError, setDeudaError] = useState<string | null>(null);
  const [deudaExito, setDeudaExito] = useState(false);

  const [mostrarFormDeuda, setMostrarFormDeuda] = useState(false);
  // Abre la ventana COMPARTIDA de convenio (ModalConvenio), la misma que usan Inmovilizaciones,
  // Cobro Diario y el wizard. Antes acá vivía un formulario propio, con otro aspecto y sin el
  // tope de cuotas.
  const [mostrarFormConvenio, setMostrarFormConvenio] = useState(false);

  // Edición inline de deuda existente
  const [deudaEditandoId, setDeudaEditandoId] = useState<string | null>(null);
  const [editConcepto, setEditConcepto] = useState<ConceptoDeuda>("daño_vehiculo");
  const [editDescripcion, setEditDescripcion] = useState("");
  const [editMonto, setEditMonto] = useState("");
  const [editMontoPendiente, setEditMontoPendiente] = useState("");
  const [editDeudaError, setEditDeudaError] = useState<string | null>(null);
  const [guardandoEditDeuda, setGuardandoEditDeuda] = useState(false);
  const [eliminandoDeuda, setEliminandoDeuda] = useState(false);
  // Cuánto de lo ya abonado borraría el cambio. Se muestra el aviso y se espera «Guardar igual».
  const [avisoAbonoPerdido, setAvisoAbonoPerdido] = useState(0);

  function abrirEdicionDeuda(d: Deuda) {
    setDeudaEditandoId(d.id);
    setEditConcepto(d.concepto);
    setEditDescripcion(d.descripcion);
    setEditMonto(String(d.monto));
    setEditMontoPendiente(String(d.monto_pendiente));
    setEditDeudaError(null);
    setAvisoAbonoPerdido(0);
  }

  async function guardarEdicionDeuda(d: Deuda, aunqueBorreAbonos = false) {
    if (guardandoEditDeuda || !profile) return;
    const nuevoMontoOriginal = Number(editMonto);
    const nuevoPendiente = Number(editMontoPendiente);
    if (!editMonto || nuevoMontoOriginal < 0 || !editMontoPendiente || nuevoPendiente < 0) {
      setEditDeudaError("Ingresa montos válidos.");
      return;
    }
    if (nuevoPendiente > nuevoMontoOriginal) {
      setEditDeudaError("El pendiente no puede ser mayor al monto original.");
      return;
    }
    // Caso JAIRO MARIMON (RLI14H): había abonado $380.000 y al corregir el valor se escribió lo
    // mismo en las dos casillas. No se bloquea (puede ser un pacto, como DPU50I): se avisa y se
    // guarda solo si confirma.
    const pierde = abonoQueSePierde(d, nuevoMontoOriginal, nuevoPendiente);
    if (pierde > 0 && !aunqueBorreAbonos) { setAvisoAbonoPerdido(pierde); return; }
    setGuardandoEditDeuda(true);
    try {
      const { error, avisoRastro } = await editarDeuda(
        d,
        { concepto: editConcepto, descripcion: editDescripcion, monto: nuevoMontoOriginal, monto_pendiente: nuevoPendiente },
        profile.id,
      );
      if (error) { setEditDeudaError(error); return; }
      setDeudaEditandoId(null);
      setAvisoAbonoPerdido(0);
      if (avisoRastro) alert(avisoRastro);
    } finally {
      setGuardandoEditDeuda(false);
    }
  }

  // El borrado queda registrado en el historial del contrato (mig 101, trigger en la BD: se
  // escribe venga de donde venga el borrado). Se le dice al funcionario para que no lo use como
  // atajo — y porque si lo que quiere es dejarla en cero, editarla conserva mejor la historia.
  async function handleEliminarDeuda(id: string, d?: { concepto: string; descripcion: string; monto: number; monto_pendiente: number }) {
    if (guardandoEditDeuda) return;
    const cual = d ? `\n\n${d.descripcion || d.concepto} — $${fmt(d.monto_pendiente)} pendiente` : "";
    // Lo abonado a una deuda que se quita no vuelve al cliente: el pago sigue diciendo «a deudas»
    // y no pasa a saldo a favor (19 deudas por cobrar tenían abonos el 1-dic-2026).
    const abonado = d ? yaAbonado(d) : 0;
    const avisoAbonos = abonado > 0
      ? `⚠️ El cliente ya abonó $${fmt(abonado)} a esta deuda. Si la quitas, esa plata NO vuelve al cliente ni pasa a saldo a favor.\n\n`
      : "";
    if (!confirm(
      `¿Eliminar esta deuda?${cual}\n\n`
      + avisoAbonos
      + "La deuda desaparece de la cartera del cliente y no se puede deshacer.\n\n"
      + "Queda registrado en el historial del contrato: qué deuda era, de cuánto, quién la borró y cuándo."
    )) return;
    setGuardandoEditDeuda(true); setEliminandoDeuda(true);
    try {
      await eliminarDeuda(id);
      setDeudaEditandoId(null);
    } finally {
      setGuardandoEditDeuda(false); setEliminandoDeuda(false);
    }
  }

  // Eliminar pago (exclusivo ADMIN_PRINCIPAL) — corrige un pago mal ingresado por completo.
  const [eliminandoPagoId, setEliminandoPagoId] = useState<string | null>(null);
  async function handleEliminarPago(p: typeof pagos[number]) {
    if (eliminandoPagoId) return;
    if (!profile || !puedeEliminarPago) return;
    if (!confirm(`¿Eliminar este pago de $${fmt(p.valor)} (${p.metodo}, ${fmtFechaLarga(p.fecha)})? Esta acción no se puede deshacer.`)) return;
    setEliminandoPagoId(p.id);
    try {
      await eliminarPago(p, profile.id);
    } finally {
      setEliminandoPagoId(null);
    }
  }

  // Historial filter
  const [filtroPagos, setFiltroPagos] = useState<"todos" | "Pendiente" | "Confirmado" | "Rechazado">("todos");
  const [busquedaHistorial, setBusquedaHistorial] = useState("");
  // El estado de cuenta impreso/compartido NO muestra el ahorro por defecto (decisión del cliente);
  // este toggle permite incluirlo puntualmente. En pantalla el ahorro siempre se ve.
  const [incluirAhorroDoc, setIncluirAhorroDoc] = useState(false);

  // Detail panel tabs
  const [detailTab, setDetailTab] = useState<"gestiones" | "deudas" | "convenios" | "historial">("gestiones");

  // Protocolo / Campo / Recolección state
  const [campoContratoId, setCampoContratoId] = useState<string | null>(null);
  const [campoMonto, setCampoMonto] = useState("");
  const [campoNota, setCampoNota] = useState("");
  const [campoError, setCampoError] = useState("");
  const [campoExito, setCampoExito] = useState(false);
  const [campoBusqueda, setCampoBusqueda] = useState("");
  const [campoUbicacion, setCampoUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [campoGpsEstado, setCampoGpsEstado] = useState<"idle" | "capturando" | "ok" | "error">("idle");
  const [busquedaTransferencias, setBusquedaTransferencias] = useState("");
  const [busquedaCampoConfirmar, setBusquedaCampoConfirmar] = useState("");
  const [filtroCampoConfirmar, setFiltroCampoConfirmar] = useState<"todos" | "por-entregar" | "entregado">("todos");
  const [campoFoto, setCampoFoto] = useState<File | null>(null);

  // Cartera trabaja con los Activos Y con los Suspendidos (moto retenida). Antes solo miraba los
  // Activos, así que al inmovilizar una moto el contrato DESAPARECÍA de Cartera: no se le podía
  // registrar un pago, ni una deuda, ni un convenio — justo cuando más hay que ajustarle las
  // cuentas, porque de eso depende que recupere la moto. Los suspendidos quedan marcados y NO
  // entran a las listas de trabajo del día (ver `operativos`): a quien ya le quitaron la moto no
  // se le sale a cobrar.
  const contratosActivos = useMemo(
    () => contratos.filter(c => c.estado === "Activo" || c.estado === "Suspendido"),
    [contratos],
  );

  // Índices por contrato (4-nov-2026, queja de lentitud). Antes cada contrato buscaba sus pagos,
  // gestiones y deudas recorriendo las listas COMPLETAS (5.354 pagos y 5.383 gestiones), varias
  // veces por pantalla: medido en la vista de celular, abrir Cartera congelaba la pantalla 8 s y
  // tres letras en el buscador, 4 s. Se arman una vez cuando cambia el dato y cada lista conserva
  // el orden original, así que `[0]`, `filter` y las sumas dan exactamente lo mismo que antes.
  const pagosPorContrato = useMemo(() => agruparPorContrato(pagos), [pagos]);
  const gestionesPorContrato = useMemo(() => agruparPorContrato(gestiones), [gestiones]);
  const deudasPendPorContrato = useMemo(() => agruparPorContrato(deudas.filter(d => d.estado === "pendiente")), [deudas]);
  const motoPorId = useMemo(() => new Map(motos.map(m => [m.id, m])), [motos]);
  // El día entra en la cuenta (mora, gabela, prorrateo): si la app queda abierta de un día para
  // otro, el resumen se rehace con la fecha nueva en el primer movimiento.
  const hoyClave = hoyISO();

  // ── Resumen por contrato ──────────────────────────────────────────────────
  const resumenContratos = useMemo(() => {
    const hoy = hoyDate();
    const inicioSemana = new Date(hoy);
    const dayOfWeek = hoy.getDay();
    const daysFromMon = (dayOfWeek + 6) % 7;
    inicioSemana.setDate(hoy.getDate() - daysFromMon);
    inicioSemana.setHours(0, 0, 0, 0);

    return contratosActivos.map(contrato => {
      const todosPagos = pagosPorContrato.get(contrato.id) ?? SIN_FILAS;
      const confirmados = todosPagos.filter(p => p.estado === "Confirmado");
      const pendientes = todosPagos.filter(p => p.estado === "Pendiente");

      // Solo deuda EXIGIBLE directa (pendiente). Las 'en_convenio' se pagan vía la cuota
      // del convenio — sumarlas aquí las cobraría DOBLE (deuda + convenio a la vez).
      const deudaContrato = (deudasPendPorContrato.get(contrato.id) ?? SIN_FILAS)
        .reduce((acc, d) => acc + d.monto_pendiente, 0);

      const ultimoPagoFecha = [...confirmados].sort((a,b) => b.fecha.localeCompare(a.fecha))[0]?.fecha ?? null;
      // Sin pagos nunca pero con deuda pendiente (ej. saldo de apertura migrado) → el reloj de mora
      // arranca desde la entrega (topado al corte de migración), no desde el sentinel 999 (reservado
      // para contratos genuinamente nuevos sin deuda). Evita que Recolección los ignore para siempre.
      const grupoMoto = (contrato.moto_id ? motoPorId.get(contrato.moto_id)?.grupo : null) ?? null;
      // Antes esto exigía además `deudaContrato > 0`, y por eso el cliente que recibe la moto
      // y NUNCA paga una sola cuota (sin deuda registrada) quedaba en 999 para siempre: la
      // lista de Contratos le ponía "P4: Recolección física" pero jamás entraba al grupo de
      // Recolección, así que el botón no aparecía nunca. No hace falta esa condición para
      // proteger a los contratos nuevos: quien filtra es `estadoCartera === "mora"`, que ya
      // devuelve "al-dia" mientras el contrato esté en prorrateo o al corriente.
      const diasSinPago = ultimoPagoFecha
        ? Math.floor((Date.now() - new Date(ultimoPagoFecha + "T00:00:00").getTime()) / 86400000)
        : contrato.fecha_entrega
          ? (diasDesdeUltimoPago(null, contrato.fecha_entrega, corteMigracionContrato(contrato, grupoMoto)) ?? 999)
          : 999;
      const ultimaGestion = (gestionesPorContrato.get(contrato.id) ?? SIN_FILAS)[0] ?? null;

      const pagadoEstaSemana = confirmados
        .filter(p => new Date(p.fecha + "T00:00:00") >= inicioSemana)
        .reduce((acc, p) => acc + p.valor, 0);

      const recaudadoHoy = confirmados
        .filter(p => fechaDeCaja(p) === hoyISO() && esPagoDeCaja(p))
        .reduce((acc, p) => acc + p.valor, 0);

      // La cuota del convenio es obligatoria junto al pago normal — cuenta para la mora,
      // pero solo desde el período en que se creó (no en una semana ya vencida antes).
      // 17-sep-2026: se cobra el acuerdo VENCIDO también. Antes solo miraba los 'activo' y al que
      // incumplía se le borraba la cuenta de la pantalla justo cuando había que perseguirlo.
      const convenioACobrar = convenioPorCobrarDelContrato(contrato.id);
      const cuotaConvenio = cuotaConvenioDelPeriodo(convenioACobrar, contrato, hoy);
      // Si el convenio absorbió la cuota de este período (alivio), ese período va "al día".
      const periodoCubierto = !!(convenioACobrar?.cubre_periodo_hasta && convenioACobrar.cubre_periodo_hasta >= hoyISO());

      // Se le pasa el convenio COMPLETO para que el estado cuente el acuerdo con el mismo
      // arrastre que el monto. Sin esto miraba solo los pagos de esta semana: quien había
      // abonado su cuota en semanas anteriores salía EN MORA con $0 de deuda, y entraba a la
      // cola de recolección. (DANIEL MILLAN, RLT87H: $61.000 abonados contra $33.500 de cuota.)
      // D-026: con sus deudas, para las semanas de más (ya llenó todas y todavía debe).
      const deudasPend = (deudasPendPorContrato.get(contrato.id) ?? SIN_FILAS).slice();
      const estadoCartera = calcularEstadoCarteraCiclo(contrato, confirmados, hoy, cuotaConvenio, periodoCubierto, convenioACobrar, deudasPend);
      // Días que lleva VENCIDA la cuota — distinto de `diasSinPago` (que un abono parcial reinicia).
      // Los mensajes de mora y recolección llevan las dos cifras, cada una con su palabra.
      const diasMora = diasEnMora(contrato, confirmados, hoy, cuotaConvenio, periodoCubierto, convenioACobrar, deudasPend);
      const pagadoEnPeriodoActual = totalPagadoPeriodoActual(contrato, confirmados, hoy);

      // Una sola función para todo el sistema (usePagos): la liquidación necesita esta misma
      // cuenta, y dos copias de la misma cuenta se separan solas — la lección de loQueDebe().
      const saldoAFavor = saldoAFavorDe(contrato, confirmados);
      const sinPagosNunca = confirmados.length === 0;

      return {
        ...contrato,
        pagadoEstaSemana,
        pagadoEnPeriodoActual,
        recaudadoHoy,
        estadoCartera,
        deudaContrato,
        convenioACobrar,
        cuotaConvenio,
        pendientesCount: pendientes.length,
        diasSinPago,
        diasMora,
        ultimoPagoFecha,
        ultimaGestion,
        saldoAFavor,
        sinPagosNunca,
        // Moto retenida: se le pueden seguir ajustando las cuentas, pero no entra a la gestión
        // del día ni a los contadores de estado (ver `operativos`).
        suspendido: contrato.estado === "Suspendido",
      };
    });
    // Antes faltaban las gestiones y las motos en esta lista y no se notaba porque el resumen se
    // rehacía en cada render. `convenioPorCobrarDelContrato` no va: solo lee `convenios`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contratosActivos, pagosPorContrato, deudasPendPorContrato, gestionesPorContrato, motoPorId, convenios, hoyClave]);

  // ── Helpers para el detalle del recibo ──────────────────────────────────────
  // Fuente ÚNICA de "cuánto debe AHORA" (lista, Panel Hoy, cobro en campo, recibos). Para
  // motor de cajas usa el ledger real y respeta lo que el convenio ya financió
  // (cubre_periodo_hasta) — la fórmula vieja por ventana marcaba "Debe $X" a clientes al día.
  // Todo lo que un contrato debe HOY, desglosado. Pasa por `loQueDebe` (cicloPago) — la fuente
  // ÚNICA — para que la lista, el detalle, el recibo y Cobro Diario no puedan discrepar. Antes
  // esta cuenta estaba escrita acá y en otros nueve sitios que se fueron separando.
  // La cuenta de cada contrato se hace UNA vez por versión del resumen. La lista, el panel Hoy, el
  // orden de Empalme y el detalle la piden muchas veces por pantalla, y antes la rehacían cada vez.
  // El resumen se rehace cuando cambia cualquier dato que entra en la cuenta (pagos, deudas,
  // acuerdos, el día); entonces cada fila es un objeto nuevo y lo guardado antes ya no se encuentra.
  const desgloseGuardado = useMemo(() => new WeakMap<object, LoQueDebe>(), [resumenContratos]);
  function desgloseDebe(c: typeof resumenContratos[number]): LoQueDebe {
    const guardado = desgloseGuardado.get(c);
    if (guardado) return guardado;
    const desglose = loQueDebe(
      c,
      (pagosPorContrato.get(c.id) ?? SIN_FILAS).filter(p => p.estado === "Confirmado"),
      (deudasPendPorContrato.get(c.id) ?? SIN_FILAS).slice(),
      c.convenioACobrar,
      hoyDate(),
      {
        sinPagosNunca: c.sinPagosNunca ?? true,
        // El Diario cobra la tarifa del día contra lo recaudado HOY (ver loQueDebe).
        diario: c.forma_pago === "Diario"
          ? {
              toca: calcularCuotaDia(c.tarifa_diaria ?? 27000, new Date().getDay() === 0, c.tarifa_domingo),
              pagado: c.recaudadoHoy ?? 0,
            }
          : undefined,
      },
    );
    desgloseGuardado.set(c, desglose);
    return desglose;
  }

  function calcularPendienteContrato(c: typeof resumenContratos[number]): number {
    return desgloseDebe(c).totalFalta;
  }

  // Lo abonado a un acuerdo se cuenta igual que en el cobro (`abonadoDesdeLaFirma`), no por
  // `pagos.convenio_id`: el cobro en campo y el saldo a favor lo dejan vacío aunque el motor sí
  // ponga la plata en el acuerdo. Con el filtro viejo, el «saldo» de la DPU39I decía $1.351.500
  // cuando eran $1.149.500 (14 acuerdos activos, $1.163.000 de más; 17-nov-2026).
  function sumaAbonadoConvenio(convenioId: string): number {
    const cv = convenios.find(c => c.id === convenioId);
    if (!cv) return 0;
    return abonadoDesdeLaFirma(cv, pagosDelContrato(cv.contrato_id).filter(p => p.estado === "Confirmado"));
  }

  // ── Filtro por supervisor (D-118) ─────────────────────────────────────────
  // Lo que se MUESTRA (números, listas, Hoy) sale de `resumenVista`. `resumenContratos` sigue
  // completo para lo que no debe esconderse: el detalle, el «+» y el cobro en campo, que buscan en
  // toda la cartera aunque el filtro esté puesto.
  const resumenVista = useMemo(
    () => filtroCobradorContratos
      ? resumenContratos.filter(r => supervisorDelContrato(r.moto_id, motoPorId) === filtroCobradorContratos)
      : resumenContratos,
    [resumenContratos, filtroCobradorContratos, motoPorId],
  );
  // Por confirmar e Historial son pagos: su supervisor es el de la moto de su contrato, el de HOY.
  const supervisorPorContrato = useMemo(
    () => new Map(contratos.map(c => [c.id, supervisorDelContrato(c.moto_id, motoPorId)])),
    [contratos, motoPorId],
  );
  function pagoDelSupervisor(p: { contrato_id?: string | null }): boolean {
    if (!filtroCobradorContratos) return true;
    return (p.contrato_id ? supervisorPorContrato.get(p.contrato_id) : undefined) === filtroCobradorContratos
      || (filtroCobradorContratos === SIN_SUPERVISOR && !(p.contrato_id && supervisorPorContrato.has(p.contrato_id)));
  }
  const opcionesDeSupervisor = useMemo(
    () => opcionesSupervisor(resumenContratos, motoPorId, nombreSubadmin, filtroCobradorContratos),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resumenContratos, motoPorId, subadmins, filtroCobradorContratos],
  );

  // Los que están en la calle: sobre estos se hace la gestión diaria y se cuentan los estados.
  // Un contrato suspendido no puede estar "en mora" ni "paga hoy" — ya no tiene la moto.
  const operativos = useMemo(() => resumenVista.filter(r => !r.suspendido), [resumenVista]);
  const retenidos = useMemo(() => resumenVista.filter(r => r.suspendido), [resumenVista]);

  const enMora = operativos.filter(r => r.estadoCartera === "mora");
  const enGabela = operativos.filter(r => r.estadoCartera === "gabela");
  const alDia = operativos.filter(r => r.estadoCartera === "al-dia");
  const conConvenio = operativos.filter(r => r.convenioACobrar);
  // Los que están ESPERANDO el empalme para poder recibir su cifra (9-sep-2026). Es la misma
  // cuenta que `zala.cliente.cuenta_confiable = false`: migrado, sin empalme cerrado Y SIN
  // CONVENIO. El `!convenioACobrar` no sobra — hay 69 con el empalme pendiente que YA reciben la
  // cifra porque el convenio se lo firmaron ellos mismos; meterlos aquí sería decirles a los
  // funcionarios que están bloqueados cuando no lo están.
  // Es una lista de TRABAJO, no una alerta: cerrar el empalme es lo único que le falta a esta
  // persona para que el mensaje empiece a llevarle su número. Incluye los retenidos: a esos
  // también hay que cuadrarles la cuenta, y son los que más deben.
  const conEmpalme = resumenVista.filter(r => empalmePendiente(r) && !r.convenioACobrar);
  // La plata SÍ cuenta aunque la moto esté retenida: si el cliente abonó para recuperarla, eso
  // entró a la caja igual y el recaudo del día tiene que reflejarlo.
  const recaudadoHoyTotal = resumenVista.reduce((acc, r) => acc + r.recaudadoHoy, 0);
  const recaudadoSemanaTotal = resumenVista.reduce((acc, r) => acc + r.pagadoEstaSemana, 0);
  // ── Pagan Hoy ─────────────────────────────────────────────────────────────
  const paganHoyDiario = useMemo(() =>
    operativos.filter(c => c.forma_pago === "Diario"),
    [operativos]);

  const paganHoyPeriodico = useMemo(() =>
    operativos.filter(c => {
      if (c.forma_pago === "Diario") return false;
      return esDiaDePago(c, new Date());
    }), [operativos]);

  const totalPaganHoy = paganHoyDiario.length + paganHoyPeriodico.length;

  // ── Panel HOY: tareas del día agrupadas por urgencia (sin duplicar) ─────────
  const hoyISOPanel = hoyISO();
  // Lo que ya se hizo hoy, apuntado una vez: el panel Hoy lo pregunta por cada tarjeta, por cada
  // botón y al ordenar, y antes cada pregunta recorría las 5.383 gestiones.
  const gestionesDeHoy = useMemo(() => {
    const hechas = new Set<string>();
    for (const g of gestiones) if (g.fecha === hoyISOPanel) hechas.add(`${g.contrato_id}|${g.tipo}`);
    return hechas;
  }, [gestiones, hoyISOPanel]);
  function gestionHechaHoy(contratoId: string, tipo: TipoGestion): boolean {
    return gestionesDeHoy.has(`${contratoId}|${tipo}`);
  }

  // Antes de recolectar, el protocolo exige haber intentado (sin respuesta) mensaje, llamada
  // y sirena — registrados durante la racha de mora actual (desde el último pago confirmado).
  // El sistema asume "sin respuesta" porque el cliente sigue sin pagar. El apagado remoto NO
  // es requisito. Ver plan Fase 0.
  function pasosPreviosRecoleccion(contratoId: string): { completo: boolean; faltan: string[] } {
    const ultimoPago = (pagosPorContrato.get(contratoId) ?? SIN_FILAS)
      .filter(p => p.estado === "Confirmado")
      .map(p => p.fecha)
      .sort((a, b) => b.localeCompare(a))[0] ?? "0000-00-00";
    const gs = (gestionesPorContrato.get(contratoId) ?? SIN_FILAS).filter(g => g.fecha >= ultimoPago);
    const tieneMensaje = gs.some(g => g.tipo === "mensaje_recordatorio" || g.tipo === "whatsapp");
    const tieneLlamada = gs.some(g => g.tipo === "llamada");
    const tieneSirena  = gs.some(g => g.tipo === "sirena");
    const faltan: string[] = [];
    if (!tieneMensaje) faltan.push("mensaje");
    if (!tieneLlamada) faltan.push("llamada");
    if (!tieneSirena)  faltan.push("sirena");
    return { completo: faltan.length === 0, faltan };
  }

  // Conciliación: cobros en campo que YO registré hoy (efectivo a entregar a caja)
  const misCobrosCampoHoy = useMemo(() => {
    if (!profile) return { total: 0, count: 0, pendienteEntregar: 0 };
    // Por fecha de CAJA: es la plata que este funcionario tiene que entregar hoy.
    const mios = pagos.filter(p => p.tipo_registro === "campo" && fechaDeCaja(p) === hoyISOPanel && p.registrado_por === profile.id);
    const total = mios.reduce((acc, p) => acc + p.valor, 0);
    const pendienteEntregar = mios.filter(p => !p.entregado_caja).reduce((acc, p) => acc + p.valor, 0);
    return { total, count: mios.length, pendienteEntregar };
  }, [pagos, profile, hoyISOPanel]);

  const hoyISOPlazo = hoyISO();
  // Contratos con un "plazo extra" vigente (fecha_limite aún no vencida) — no deben ir a Recolección
  const contratosConPlazoVigente = useMemo(() => {
    const set = new Set<string>();
    const porContrato = new Map<string, string>(); // contrato_id -> fecha_limite más reciente
    gestiones
      .filter(g => g.tipo === "plazo_extra" && g.plazo_extra_fecha_limite)
      .forEach(g => {
        const actual = porContrato.get(g.contrato_id);
        if (!actual || g.plazo_extra_fecha_limite! > actual) porContrato.set(g.contrato_id, g.plazo_extra_fecha_limite!);
      });
    porContrato.forEach((fechaLimite, contratoId) => {
      if (fechaLimite >= hoyISOPlazo) set.add(contratoId);
    });
    return set;
  }, [gestiones, hoyISOPlazo]);

  // Su moto está guardada en la empresa (taller, garantía, fiscalía, tránsito) y no anda en una
  // prestada: no hay nada que recoger ni que apagar (decisión del dueño, 29-sep).
  function motoGuardadaSinPrestada(c: typeof resumenContratos[number]): boolean {
    const estadoMoto = motos.find(m => m.id === c.moto_id)?.estado ?? "";
    return MOTO_GUARDADA_NO_SE_RECOLECTA.includes(estadoMoto)
      && !prestamos.some(p => p.contrato_id === c.id && p.estado === "activo");
  }

  // UNA regla para la cola de Recolección y el paso 4 del protocolo (`vaARecoleccion`, cicloPago).
  function vaARecoleccionHoy(c: typeof resumenContratos[number]): boolean {
    return vaARecoleccion({
      estado: c.estadoCartera,
      diasMora: c.diasMora,
      plazoVigente: contratosConPlazoVigente.has(c.id),
      estadoMoto: motos.find(m => m.id === c.moto_id)?.estado,
      conPrestada: prestamos.some(p => p.contrato_id === c.id && p.estado === "activo"),
    });
  }

  function protocoloDe(c: typeof resumenContratos[number]): ProtocoloStep | null {
    return c.estadoCartera === "mora" ? calcProtocoloStep(c.diasMora, vaARecoleccionHoy(c), motoGuardadaSinPrestada(c)) : null;
  }

  const panelHoy = useMemo(() => {
    const idsPaganHoy = new Set([...paganHoyDiario, ...paganHoyPeriodico].map(c => c.id));
    const recoleccion: typeof resumenContratos = [];
    const mora: typeof resumenContratos = [];
    const gabela: typeof resumenContratos = [];
    const paganHoy: typeof resumenContratos = [];
    // `operativos`, no `resumenContratos`: al que ya le retuvieron la moto no se le sale a cobrar
    // ni se le manda a recolectar de nuevo. Su cuenta se ajusta desde la pestaña Contratos.
    operativos.forEach(c => {
      // Recolección: más de 3 días con la CUOTA VENCIDA (decisión del dueño, 9-sep-2026).
      // Antes contaba `diasSinPago` (días desde el último pago), y como el de lunes ya lleva 9 días
      // desde el pago anterior cuando entra en mora el miércoles, caía en recolección el PRIMER día:
      // 137 en la cola en vez de 64. La cuenta correcta es `diasMora`, que es la que respeta el
      // protocolo (mensaje → llamada → apagado o recolección) y no la reinicia un abono parcial.
      // Si tiene un plazo extra vigente, se queda en Mora — no se puede recolectar durante ese margen.
      // Tampoco va la moto guardada sin prestada (decisión del 29-sep): todo vive en `vaARecoleccion`.
      if (vaARecoleccionHoy(c)) recoleccion.push(c);
      else if (c.estadoCartera === "mora") mora.push(c);
      else if (c.estadoCartera === "gabela") gabela.push(c);
      else if (idsPaganHoy.has(c.id)) paganHoy.push(c);
    });
    return { recoleccion, mora, gabela, paganHoy };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operativos, paganHoyDiario, paganHoyPeriodico, contratosConPlazoVigente, motos, prestamos]);

  const totalTareasHoy = panelHoy.recoleccion.length + panelHoy.mora.length + panelHoy.gabela.length + panelHoy.paganHoy.length;

  async function tareaMensaje(c: typeof resumenContratos[number]) {
    if (!profile) return;
    const cliente = clientes.find(cl => cl.id === c.cliente_id);
    const moto = motos.find(m => m.id === c.moto_id);
    // El mensaje lo decide la tarjeta: Recolección → aviso de recolección, Mora → mora, Gabela →
    // día de gracia, Pagan hoy → día de pago (D-092). Plantilla editable en Config.
    const clave = claveParaBalde(baldeDeContrato(panelHoy.recoleccion.some(x => x.id === c.id), c.estadoCartera));
    // Una sola tubería para todos los botones de mensaje (useEnvioMensaje): manda plantilla +
    // variables y anota la gestión con el estado REAL. Antes se anotaba "enviado" sin saber si la
    // persona presionó enviar en WhatsApp.
    const r = await enviar({
      contratoId: c.id,
      telefono: cliente?.whatsapp || cliente?.telefono,
      clave,
      vars: {
        nombre: (cliente?.nombre ?? "").toUpperCase(),
        placa: moto?.placa ?? "",
        // Solo la de mora las usa. `dias` va vacío si NUNCA registró un pago: el mensaje nombra
        // "su último pago registrado" y ese cliente no tiene ninguno — la tubería lo bloquea y
        // avisa que se gestione por llamada, en vez de mandarle una frase falsa.
        ...varsDeDias(c),
        dia_pago: diaPagoFrase(c),
        valor: `$${Math.round(calcularPendienteContrato(c)).toLocaleString("es-CO")}`,
      },
      tipoGestion: "mensaje_recordatorio",
      resultado: "Mensaje de recordatorio",
    });
    // El botón TIENE que decir qué pasó. Mientras el respaldo abría WhatsApp, esa ventana era la
    // señal; con el canal oficial prendido el envío ocurre por debajo y el funcionario se queda
    // mirando una pantalla que no reacciona — no sabe si mandó, si falló, o si tocó dos veces
    // (reportado por el dueño el 9-sep, al prender el interruptor). Un mensaje al cliente no puede
    // salir en silencio.
    // Sin `setTimeout` a mano: el aviso decide solo cuánto dura. El rojo NO se va hasta que lo
    // cierren — un fallo que se desvanece deja al funcionario creyendo que el mensaje salió.
    setAvisoEnvio({ nombre: (cliente?.nombre ?? "el cliente").toUpperCase(), r });
  }
  async function tareaLlamar(c: typeof resumenContratos[number]) {
    if (!profile) return;
    const cliente = clientes.find(cl => cl.id === c.cliente_id);
    const tel = (cliente?.telefono || cliente?.whatsapp || "").replace(/\D/g, "");
    if (tel.length >= 7) window.open(`tel:${tel}`, "_self");
    await registrarGestion(c.id, "llamada", "Llamada realizada", profile.id);
  }
  async function tareaSirena(c: typeof resumenContratos[number]) {
    if (!profile) return;
    await registrarGestion(c.id, "sirena", "Sirena activada (3 seg, vehículo detenido)", profile.id);
  }
  // Abre el formulario combinado de recolección (recepción con fotos + suspender +
  // multa, todo en un solo guardado) — reemplaza el confirm() sin evidencia de antes.
  function tareaRecoleccion(c: typeof resumenContratos[number]) {
    if (!profile || recolectandoId) return;
    const previos = pasosPreviosRecoleccion(c.id);
    if (!previos.completo) {
      alert(`Antes de recolectar debe intentar (sin respuesta del cliente): ${previos.faltan.join(", ")}. Registre esos pasos con los botones de esta misma tarjeta.`);
      return;
    }
    const cliente = clientes.find(cl => cl.id === c.cliente_id);
    const moto = motos.find(m => m.id === c.moto_id);
    setRecoleccionModal({
      contratoId: c.id,
      clienteId: c.cliente_id,
      clienteNombre: cliente?.nombre ?? "Sin nombre",
      motoId: c.moto_id ?? null,
      placa: moto?.placa ?? "Sin placa",
    });
  }

  // ── Filtrar lista ─────────────────────────────────────────────────────────
  const listaFiltrada = useMemo(() => {
    let base: typeof resumenContratos;
    if (filtroContratos === "gabela") base = enGabela;
    else if (filtroContratos === "mora") base = enMora;
    else if (filtroContratos === "al-dia") base = alDia;
    else if (filtroContratos === "pagan-hoy") base = [...paganHoyDiario, ...paganHoyPeriodico];
    else if (filtroContratos === "convenio") base = conConvenio;
    else if (filtroContratos === "retenidos") base = retenidos;
    else if (filtroContratos === "empalme") base = conEmpalme;
    else base = resumenVista;  // "Todos" SÍ los incluye: no se pueden esconder, hay que poder ajustarles la cuenta

    if (filtroGrupoContratos !== "todos") {
      base = base.filter(c => motos.find(m => m.id === c.moto_id)?.grupo === filtroGrupoContratos);
    }

    const q = busqueda.toLowerCase();
    const filtrada = !q ? base : base.filter(c => {
      const cliente = clientes.find(cl => cl.id === c.cliente_id);
      return (
        (cliente?.nombre ?? "").toLowerCase().includes(q) ||
        contratoTienePlaca(c, motos, prestamos, q)
      );
    });
    // El que más días lleva en mora, de primero (pedido del dueño, 9-sep-2026). Antes salía en
    // orden de creación del contrato y los Al día tapaban a los atrasados. `sort` es estable, así
    // que los que no están en mora (diasMora = 0) conservan el orden que traían.
    // Las RETENIDAS van al final aunque sean las que más días acumulan: a esas no se les sale a
    // cobrar (la moto ya está en el patio, se gestionan desde Inmovilizaciones) y si se quedaran
    // arriba, los 59 retenidos taparían justamente a los que sí se pueden cobrar hoy.
    // En "Empalme" manda la PLATA, no los días: es una lista de trabajo y se empieza por el que
    // más tiene en juego. En el resto manda la mora, y las retenidas van al final.
    if (filtroContratos === "empalme") {
      return [...filtrada].sort((a, b) => calcularPendienteContrato(b) - calcularPendienteContrato(a));
    }
    return [...filtrada].sort((a, b) => {
      if (a.suspendido !== b.suspendido) return a.suspendido ? 1 : -1;
      return b.diasMora - a.diasMora;
    });
  }, [filtroContratos, filtroGrupoContratos, resumenVista, enMora, enGabela, alDia, conConvenio, retenidos, conEmpalme, paganHoyDiario, paganHoyPeriodico, busqueda, clientes, motos, prestamos]);

  // ── Contrato seleccionado ─────────────────────────────────────────────────
  const contratoDetalle = contratoSeleccionadoId
    ? resumenContratos.find(c => c.id === contratoSeleccionadoId) ?? null
    : null;

  const clienteDetalle = contratoDetalle ? clientes.find(cl => cl.id === contratoDetalle.cliente_id) : null;
  const motoDetalle = contratoDetalle ? motos.find(m => m.id === contratoDetalle.moto_id) : null;

  const pagosContrato = contratoSeleccionadoId
    ? pagosDelContrato(contratoSeleccionadoId).slice(0, 10)
    : [];
  // Las fechas del libro de semanas (9-oct): saltan las semanas en que la moto estuvo guardada y se
  // rodaron, y usan el mismo calendario de la mora. Mientras llegan, las pagadas no dicen fecha.
  const datosLibro = useDatosLibro(contratoSeleccionadoId);

  // 🔴 El rastro se arma con TODOS los pagos, no con los 10 que la lista muestra: el FIFO tiene
  // que arrancar desde el primero o le atribuiría el crédito al pago equivocado.
  const rastroSaldo = contratoSeleccionadoId && contratoDetalle
    ? rastroSaldoFavor(contratoDetalle, pagosDelContrato(contratoSeleccionadoId).filter(p => p.estado === "Confirmado"))
    : { usos: {}, generadores: {}, saldoHoy: 0 };

  // QUÉ SEMANA CUBRIÓ CADA PAGO (pedido del dueño, 24-sep). Mismo criterio que el rastro del
  // saldo: se rebobina con TODOS los pagos, no con los 10 que la lista muestra. Si el rebobinado
  // no cierra contra el contrato, `confiable` viene en false y no se muestra fecha alguna —
  // decir "cubrió del 8 al 14" cuando no es cierto sería peor que no decir nada.
  const cubrimiento = contratoSeleccionadoId && contratoDetalle
    ? (() => {
        const cal = calendarioDelLibro(contratoDetalle, hoyDate(), datosLibro ?? {});
        return rastroDeCubrimiento(contratoDetalle, pagosDelContrato(contratoSeleccionadoId).filter(p => p.estado === "Confirmado"),
          { fechaDe: cal.fechaDe, valorCaja: cal.valorCaja });
      })()
    : { porPago: {}, confiable: false, descuadre: 0 };

  // Solo deuda EXIGIBLE (pendiente): lo 'en_convenio' se muestra en la pestaña Convenio
  // (saldo del convenio) — aquí duplicaría el cobro en tab Deudas, estado de cuenta y meta.
  const deudasContrato = contratoSeleccionadoId
    ? deudas.filter(d => d.contrato_id === contratoSeleccionadoId && d.estado === "pendiente")
    : [];
  // La pestaña Deudas muestra TODAS (dueño, 1-dic-2026): las que entraron a un acuerdo, las pagadas
  // y las quitadas también, cada una con su historia. Las cuentas siguen usando `deudasContrato`.
  const deudasContratoTodas = contratoSeleccionadoId ? deudas.filter(d => d.contrato_id === contratoSeleccionadoId) : [];
  const conveniosContrato = contratoSeleccionadoId ? convenios.filter(c => c.contrato_id === contratoSeleccionadoId) : [];

  // Para el editor de la partitura: también las 'en_convenio' — son precisamente las que viven
  // dentro del convenio y deben poder engancharse a su renglón (así se cierran solas al pagarse).
  const deudasParaPartitura = contratoSeleccionadoId
    ? deudas
        .filter(d => d.contrato_id === contratoSeleccionadoId && d.estado !== "pagada")
        .sort((a, b) => (a.estado === "en_convenio" ? -1 : 1) - (b.estado === "en_convenio" ? -1 : 1))
    : [];

  const totalConvenios = contratoSeleccionadoId ? totalConveniosDelContrato(contratoSeleccionadoId) : 0;
  const esAdmin = profile?.role === "ADMIN" || profile?.role === "ADMIN_PRINCIPAL";
  const esSecretaria = profile?.role === "SECRETARIA" || profile?.role === "ADMIN_PRINCIPAL";
  const esSubadmin = profile?.role === "SUBADMIN";
  // Registrar pago normal: secretaria y admins (no subadmin). Cobro en campo: admins y subadmin (no secretaria pura).
  // Acciones de plata → permiso por persona (rol como techo). Defaults calzan con el
  // comportamiento actual: registrar=SEC+ADMIN, confirmar/cerrar caja=SEC, eliminar=AP.
  const puedePagoNormal = puede("registrar_efectivo");
  const puedeConfirmarPago = puede("confirmar_transferencia");
  const puedeEliminarPago = puede("eliminar_pago");
  // Registrar deudas: permiso por persona (la llave se sigue llamando «editar_deuda»). Editarlas o
  // borrarlas: solo el ADMIN_PRINCIPAL (D-106, mig 240; la base lo frena igual). Borrar la multa para
  // entregar la moto y editar el valor hacían perder lo que el cliente ya había abonado.
  const puedeRegistrarDeuda = puede("editar_deuda");
  const puedeCorregirDeuda = profile?.role === "ADMIN_PRINCIPAL";
  const puedeAplicarSaldo = puede("aplicar_saldo_favor");
  // Mover el excedente de la base es su propio permiso (mig 156): la base es sagrada y quien
  // aplica saldo a favor no necesariamente puede sacar plata de ahí.
  const puedeMoverExcedente = puede("mover_excedente_base");
  const { abonos: abonosBase, trasladarExcedenteASaldo } = useAbonosBase();
  const [excedenteModal, setExcedenteModal] = useState<{ contratoId: string; clienteId: string; disponible: number; saldoActual: number } | null>(null);
  const [excedenteMonto, setExcedenteMonto] = useState("");
  const [excedenteErr, setExcedenteErr] = useState<string | null>(null);
  const [excedenteProc, setExcedenteProc] = useState(false);
  const puedeCrearConvenio = puede("crear_convenio");
  const puedeRecolectar = puede("recolectar_moto");
  const puedeCobroCampo = esAdmin || esSubadmin;
  const [saldoExito, setSaldoExito] = useState(false);
  /** Qué pasó con el último mensaje enviado desde un botón suelto. Ver `tareaMensaje`. */
  const [avisoEnvio, setAvisoEnvio] = useState<{ nombre: string; r: ResultadoEnvio } | null>(null);
  // Qué saldo se acaba de aplicar y a qué contrato. Sirve para NO volver a ofrecer el botón
  // mientras la pantalla todavía muestra el saldo viejo: la aplicación tarda unos segundos en
  // reflejarse (el servidor reparte y el aviso vuelve), y en ese rato el funcionario veía el saldo
  // intacto y lo aplicaba otra vez — así se duplicó el de DRO38I el 9-sep-2026. Se limpia solo
  // cuando el dato cambia, no con un reloj: si el refresco demora 10 segundos, el botón sigue
  // guardado 10 segundos.
  const [saldoAplicado, setSaldoAplicado] = useState<{ contratoId: string; monto: number } | null>(null);
  const [fabOpen, setFabOpen] = useState(false);
  type FiltroHoy = "todos" | "recoleccion" | "mora" | "gabela" | "pagan-hoy";
  const [filtroHoy, setFiltroHoy] = useState<FiltroHoy>("todos");
  // Llegar ya filtrada (desde Reportes). Sin filtro no toca nada: Cartera abre como siempre.
  useEffect(() => {
    if (!initialFilter) return;
    const partes = Object.fromEntries(initialFilter.split(";").map(x => { const i = x.indexOf(":"); return [x.slice(0, i), x.slice(i + 1)]; }));
    const CONTRATOS: FiltroContratos[] = ["todos", "mora", "gabela", "al-dia", "pagan-hoy", "convenio", "retenidos", "empalme"];
    const HOY: FiltroHoy[] = ["todos", "recoleccion", "mora", "gabela", "pagan-hoy"];
    if (partes.contratos && (CONTRATOS as string[]).includes(partes.contratos)) {
      setActiveTab("contratos");
      setFiltroContratos(partes.contratos as FiltroContratos);
    } else if (partes.hoy && (HOY as string[]).includes(partes.hoy)) {
      setActiveTab("hoy");
      setFiltroHoy(partes.hoy as FiltroHoy);
    }
    // Cualquier nombre de grupo bien escrito (mig 217): se revisa la forma y no la lista, porque la
    // lista puede no haber llegado todavía cuando se abre Cartera desde Reportes.
    if (partes.grupo && problemaNombreGrupo(partes.grupo) === null) {
      setFiltroGrupoContratos(partes.grupo as GrupoMoto);
    }
    setFiltroCobradorContratos(partes.cobrador || null);
  }, [initialFilter]);
  const [busquedaHoy, setBusquedaHoy] = useState("");
  // El acuerdo del panel de detalle: activo O incumplido. El incumplido tiene que VERSE —
  // es el que hay que cobrar — y se pinta distinto más abajo (17-sep-2026).
  const convenioActual = contratoSeleccionadoId ? convenioPorCobrarDelContrato(contratoSeleccionadoId) : null;
  // Se venció sin terminar de pagarse. Pinta el recuadro en rojo y cambia el rótulo: el mismo
  // cuadro que antes decía "Activo" fijo ahora tendría que mentir en estos casos.
  const convenioRoto = convenioActual?.estado === "incumplido";

  const gestionesContrato = contratoSeleccionadoId
    ? gestiones.filter(g => g.contrato_id === contratoSeleccionadoId).slice(0, 5)
    : [];

  const esDomingo = new Date().getDay() === 0;

  // Detectar si está en período de prorrateo (contrato nuevo que nunca ha recibido un pago).
  // Se mantiene en prorrateo sin importar los días de mora — el monto adeudado no
  // salta a una semana completa hasta que se salde ese primer período.
  const enProrrateo = !!contratoDetalle
    && estaEnProrrateo(contratoDetalle, contratoDetalle.sinPagosNunca ?? true);

  const cuotaPactada = contratoDetalle
    ? (contratoDetalle.forma_pago === "Diario"
        ? calcularCuotaDia(contratoDetalle.tarifa_diaria ?? 27000, esDomingo, contratoDetalle.tarifa_domingo)
        : enProrrateo
          ? calcularProrrateoInicial(contratoDetalle)
          : valorPeriodoReal(contratoDetalle))
    : 27000;

  const pagadoEnPeriodo = contratoDetalle?.forma_pago === "Diario"
    ? (contratoDetalle?.recaudadoHoy ?? 0)
    : (contratoDetalle?.pagadoEnPeriodoActual ?? 0);
  const cuotaPendiente = contratoDetalle?.motor_v2 && contratoDetalle.forma_pago !== "Diario"
    ? huecoCuotasHoy(contratoDetalle, hoyDate())
    : Math.max(cuotaPactada - pagadoEnPeriodo, 0);

  // Desglose por fecha (motor de cajas): qué períodos debe, de qué fecha, y el próximo pago.
  const desg = contratoDetalle?.motor_v2 && contratoDetalle.forma_pago !== "Diario"
    ? desgloseExigible(contratoDetalle, hoyDate()) : null;

  // ── Modal de pago: cálculos independientes ────────────────────────────────
  const modalContrato = modalContratoId
    ? resumenContratos.find(c => c.id === modalContratoId) ?? null
    : null;
  const modalCliente = modalContrato ? clientes.find(cl => cl.id === modalContrato.cliente_id) : null;
  // El efectivo de la oficina exige la firma, la huella y la foto del cliente (D-065, mig 215).
  const modalFirmaHuella = useEfectivoFirmaHuella(modalCliente, modalPago && exigeFirmaHuella(modalMetodo));
  const modalMoto = modalContrato ? motos.find(m => m.id === modalContrato.moto_id) : null;
  const modalPagos = modalContratoId ? pagosDelContrato(modalContratoId).slice(0, 8) : [];

  const modalEnProrrateo = !!modalContrato
    && modalContrato.forma_pago !== "Diario"
    && !!modalContrato.fecha_entrega
    && (modalContrato.sinPagosNunca ?? true);
  const modalCuotaPactada = modalContrato
    ? (modalContrato.forma_pago === "Diario"
        ? calcularCuotaDia(modalContrato.tarifa_diaria ?? 27000, esDomingo, modalContrato.tarifa_domingo)
        : modalEnProrrateo
          ? calcularProrrateoInicial(modalContrato)
          : valorPeriodoReal(modalContrato))
    : 0;
  const modalPagadoPeriodo = modalContrato?.forma_pago === "Diario"
    ? (modalContrato?.recaudadoHoy ?? 0)
    : (modalContrato?.pagadoEnPeriodoActual ?? 0);
  const modalCuotaPendiente = modalContrato
    ? (modalContrato.motor_v2 && modalContrato.forma_pago !== "Diario"
        ? huecoCuotasHoy(modalContrato, hoyDate())
        : Math.max(modalCuotaPactada - modalPagadoPeriodo, 0))
    : 0;
  const modalMonto = Number(modalValor) || 0;
  const modalDesglose: AplicadoPago = modalContrato
    ? (() => {
        const a = calcularAplicacion(modalMonto, modalCuotaPendiente, 0, modalContrato.deudaContrato, desgloseDebe(modalContrato).acuerdo?.falta ?? 0);
        a.ahorro = calcularAhorroAplicado(modalContrato, a.tarifa, modalEnProrrateo,
          tarifaPagadaPeriodoActual(modalContrato, pagos.filter(p => p.contrato_id === modalContrato.id), hoyDate()));
        return a;
      })()
    : { tarifa: 0, baseInicial: 0, deuda: 0, convenio: 0, ahorro: 0, saldo: 0 };

  function cerrarModalPago() {
    setModalPago(false); setModalBusqueda(""); setModalContratoId(null); setModalListaAbierta(false);
    setModalValor(""); setModalMetodo("Efectivo"); setModalError(null); setModalExito(false);
    setModalComprobante(null); setModalSubiendo(false); setModalFechaPago(hoyISO()); setModalReferencia("");
    setModalFechaDelBanco(null); setModalRefRepetidaOk(false); setModalDescuadreOk(false);
    setModalCuentaId(null);
  }

  /** La referencia y la fecha del banco pertenecen a UN cliente: cambiar de cliente las invalida. */
  function limpiarDatosTransferencia() {
    setModalReferencia(""); setModalFechaPago(hoyISO()); setModalFechaDelBanco(null);
    setModalRefRepetidaOk(false); setModalDescuadreOk(false);
    // La cuenta también: el cliente nuevo puede ser de otro grupo, y dejarla pegada marcaría
    // su plata en una cuenta que ni siquiera es de su portafolio.
    setModalCuentaId(null);
  }

  /** Otro pago (no rechazado) ya usó esta misma referencia: el mismo dinero respaldando dos cobros. */
  function pagoConMismaReferencia(ref: string) {
    const r = normalizarRef(ref);
    if (r.length < 3) return null;
    return pagos.find(p => p.estado !== "Rechazado" && p.referencia && normalizarRef(p.referencia) === r) ?? null;
  }

  // Cruce vigente del modal. REGLA DEL NEGOCIO: una referencia va casada a UN solo valor —
  // un movimiento del banco es uno solo, por un monto exacto. Si el valor que se registra no
  // es idéntico al del extracto, ahí hay algo raro y el funcionario tiene que validarlo con
  // la foto del comprobante antes de pasar (no es un "abono parcial" de esa transferencia).
  const modalCruce = modalMetodo === "Transferencia" ? buscarPorReferencia(modalReferencia) : null;
  const modalCruceCalza = !!modalCruce && Math.round(modalMonto) === Math.round(modalCruce.monto);
  // La fecha del banco solo se adopta si el valor calza, o si el funcionario ya validó el
  // descuadre con el comprobante (ahí igual está comprobado que ESE dinero entró ese día).
  const modalCruceCubre = !!modalCruce && (modalCruceCalza || modalDescuadreOk);
  const modalFechaEfectiva = modalMetodo === "Transferencia"
    ? (modalCruceCubre ? modalCruce!.fecha_banco : modalFechaPago)
    : hoyISO();

  /** Validaciones de la transferencia comunes a los dos botones (pedir confirmación y registrar). */
  function errorTransferencia(): string | null {
    // Defensa en profundidad: aunque la UI fuerce Transferencia, el handler lo revalida.
    if (modalMetodo === "Efectivo" && !puedePagoNormal)
      return "No tienes permiso para registrar efectivo — el efectivo lo registra la secretaria.";
    if (modalMetodo === "Efectivo" && modalFirmaHuella.bloquea)
      return `Para recibirle efectivo, primero hay que registrarle ${modalFirmaHuella.falta.texto} en el recuadro de arriba, o el dueño lo autoriza solo por hoy.`;
    if (modalMetodo !== "Transferencia") return null;
    if (!modalComprobante) return "Sube la foto del comprobante de la transferencia.";
    if (!modalReferencia.trim()) return "Escribe el N° de referencia de la transferencia.";
    if (modalCruce && !modalCruceCalza && !modalDescuadreOk)
      return `El banco recibió $ ${fmt(modalCruce.monto)} con la referencia ${modalCruce.referencia}, y estás registrando $ ${fmt(modalMonto)}. `
        + "Una referencia va casada a un solo valor: revisa la foto del comprobante y marca la casilla solo si de verdad corresponde.";
    const repetida = pagoConMismaReferencia(modalReferencia);
    if (repetida && !modalRefRepetidaOk)
      return "Esa referencia ya se usó en otro pago. Verifica en el extracto y marca la casilla si de verdad cubre a dos clientes.";
    if (modalFechaEfectiva > hoyISO() || modalFechaEfectiva < hoyMasDias(-60))
      return `La fecha del pago (${formatDate(modalFechaEfectiva)}) está fuera de rango: no puede ser futura ni de hace más de 60 días.`;
    // A CUÁL cuenta entró (15-sep-2026). Solo estorba donde de verdad hay que decidir: con una
    // sola cuenta el selector la elige solo. COSTA tiene dos y nadie estaba obligado a marcarla,
    // así que el pago se guardaba con la cuenta vacía — y ese dato no se recupera después,
    // porque el extracto no dice de quién era cada entrada.
    if (faltaElegirCuenta(cuentasDelGrupo(cuentasBancarias, modalMoto?.grupo ?? null), modalMetodo, modalCuentaId))
      return "Marca a cuál cuenta entró la transferencia. Este portafolio recibe en más de una y después no hay forma de saberlo.";
    return null;
  }

  // Sin permiso de efectivo, el modal nunca puede quedar parado en "Efectivo" — cubre
  // TODAS las puertas de entrada (botón de la tarjeta, "+", reset del cierre).
  useEffect(() => {
    if (modalPago && !puedePagoNormal && modalMetodo === "Efectivo") setModalMetodo("Transferencia");
  }, [modalPago, puedePagoNormal, modalMetodo]);

  const modalResultados = resumenContratos.filter(c => {
    const q = modalBusqueda.trim().toLowerCase();
    if (!q) return true;
    const cliente = clientes.find(cl => cl.id === c.cliente_id);
    return (cliente?.nombre ?? "").toLowerCase().includes(q) || contratoTienePlaca(c, motos, prestamos, q);
  });
  function etiquetaContrato(c: typeof resumenContratos[number]) {
    const cliente = clientes.find(cl => cl.id === c.cliente_id);
    const moto = motos.find(m => m.id === c.moto_id);
    return `${moto ? `${moto.placa} · ` : ""}${cliente?.nombre || "Sin cliente"}`;
  }

  // Valida y abre la ventana flotante de confirmación (en vez de registrar directo).
  function pedirConfirmacionModal() {
    if (!modalContratoId) { setModalError("Selecciona un contrato."); return; }
    if (!modalValor || modalMonto <= 0) { setModalError("Ingresa un valor válido."); return; }
    const errT = errorTransferencia();
    if (errT) { setModalError(errT); return; }
    setModalError(null);
    setConfirmarModalOpen(true);
  }

  async function handleRegistrarPagoModal() {
    // ANTI-DOBLE-CLIC (8-oct-2026). El candado solo se ponía mientras se subía la foto de una
    // transferencia: el EFECTIVO no tenía ninguno, y un doble toque registraba el mismo cobro dos
    // veces en el mismo segundo (BRYAN IGJ80I, YERLIS XZN23H, JONATAN IGA80I). Al borrar la copia, el
    // cliente perdía una semana que sí pagó. El `ref` frena el segundo toque en el acto (el estado
    // tarda un redibujo en llegar); el estado apaga el botón y dice "Guardando…".
    if (registrandoPagoRef.current || modalSubiendo) return;
    if (!modalContratoId) { setModalError("Selecciona un contrato."); return; }
    if (!modalValor || modalMonto <= 0) { setModalError("Ingresa un valor válido."); return; }
    // Se revalida todo aquí a propósito: este handler también se dispara desde la ventana
    // de confirmación, sin volver a pasar por pedirConfirmacionModal.
    const errT = errorTransferencia();
    if (errT) { setModalError(errT); setConfirmarModalOpen(false); return; }
    registrandoPagoRef.current = true;
    setModalSubiendo(true);
    try {
      await registrarPagoModal();
    } finally {
      registrandoPagoRef.current = false;
      setModalSubiendo(false);
    }
  }

  async function registrarPagoModal() {
    if (!modalContratoId) return;
    setModalError(null); setModalExito(false);

    let comprobanteUrl: string | undefined;
    if (modalMetodo === "Transferencia" && modalComprobante) {
      const { url, error: upErr } = await subirComprobante(modalComprobante, modalContratoId);
      if (upErr) { setModalError("Error subiendo comprobante: " + upErr); return; }
      comprobanteUrl = url ?? undefined;
    }

    const folio = generarFolio();
    // Si la referencia cruza con una partida sin dueño Y el dinero alcanza, se resuelve ANTES
    // de registrar: el pago se guarda con la fecha comprobada del banco y la partida queda
    // ligada a él (completa o dejando el remanente en la bolsa).
    const cruce = modalCruceCubre ? modalCruce : null;
    const fechaPago = modalFechaEfectiva;
    const { error, id: pagoId } = await registrarPago(
      // Motor v2: el reparto lo hace la BD al confirmar; el desglose local es solo preview.
      modalContratoId, modalMonto, modalMetodo,
      modalContrato?.motor_v2 && modalContrato.forma_pago !== "Diario" ? APLICADO_LO_REPARTE_LA_BD : modalDesglose,
      {
        folio,
        comprobanteUrl,
        // QUIÉN lo registró. Esta puerta era la única que no lo guardaba — y como por acá entra
        // casi todo, las 343 transferencias de agosto quedaron sin dueño. Para plata que llega
        // por el banco y que después alguien tiene que cuadrar contra el extracto, un pago mal
        // metido sin nadie a quien preguntarle es un hueco de control. Cobro Diario, Clientes e
        // Inmovilizaciones sí lo guardaban: acá fue un olvido, no una decisión.
        registradoPor: profile?.id,
        // Fecha REAL en que pagó. Solo la transferencia puede llevar una fecha anterior;
        // el efectivo se recibe en la mano en el momento, así que siempre es hoy.
        // Si cruzó con el banco, manda la fecha del extracto (está comprobada).
        fecha: fechaPago,
        // Y si está COMPROBADA contra el extracto, esa plata también entra a la caja de ESE día:
        // el arqueo de cada día se compara contra el extracto de ese día. Contarla hoy dejaría
        // hoy sobrando y aquel día corto para siempre. Sin cruce no se pasa nada y la caja sigue
        // siendo la de hoy, porque ahí la fecha es solo lo que dice el cliente.
        ...(cruce ? { fechaCaja: cruce.fecha_banco } : {}),
        ...(modalMetodo === "Transferencia" ? { referencia: modalReferencia.trim(), cuentaId: modalCuentaId } : {}),
        ...(modalContrato?.convenioACobrar?.id ? { convenioId: modalContrato.convenioACobrar.id } : {}),
      },
    );
    if (error) { setModalError(error); return; }
    // La partida deja de estar "sin dueño": ya se sabe de quién era. Si el pago no la cubre
    // entera, el remanente queda en la bolsa. Si esto falla, el pago YA quedó registrado —
    // hay que decirlo así para que nadie lo vuelva a registrar creyendo que se perdió.
    if (cruce && pagoId) {
      const { error: errAsig } = await consumirPorPago(cruce, pagoId, modalMonto);
      if (errAsig) {
        setConfirmarModalOpen(false);
        setModalError(
          `El pago SÍ quedó registrado — NO lo vuelvas a registrar. Lo que falló fue marcar la transferencia `
          + `del banco (ref. ${cruce.referencia}) como ya reclamada: sigue en Caja → "Dinero sin identificar". `
          + `Avísale a la secretaria. Detalle: ${errAsig}`,
        );
        return;
      }
    }
    setConfirmarModalOpen(false);

    const contrato = contratos.find(c => c.id === modalContratoId);
    const cliente = contrato ? clientes.find(cl => cl.id === contrato.cliente_id) : null;
    const moto = contrato ? motos.find(m => m.id === contrato.moto_id) : null;

    // El modal queda abierto tras una transferencia: si no se limpian, la referencia y la
    // fecha del banco del cliente anterior viajan al siguiente pago.
    setModalValor(""); setModalComprobante(null); limpiarDatosTransferencia();

    if (modalMetodo === "Efectivo") {
      // Efectivo = confirmado al instante → mostrar recibo.
      //
      // 🔴 EL RECIBO SALE DE LO QUE LA BASE GUARDÓ, no de `modalDesglose` (la vista previa).
      // Caso EDINSON (IEW58I, 11-sep): la previa decía "convenio $116.000", el motor guardó
      // "convenio $0", y el papel que se llevó el cliente era el de la previa. Si la lectura
      // falla se cae a la previa, pero es la excepción, no el camino.
      const leido = pagoId ? await leerReparto(pagoId) : { reparto: null, error: "sin id" };
      const rep = leido.reparto ?? modalDesglose;
      setModalPago(false);
      setReciboData({
        contratoId: modalContratoId ?? null,
        folio,
        fecha: hoyISO(),
        clienteNombre: cliente?.nombre ?? "",
        clienteTel: cliente?.telefono ?? "",
        clienteWhatsapp: cliente?.whatsapp ?? "",
        placa: moto?.placa ?? "",
        grupo: moto?.grupo ?? "",
        valor: modalMonto,
        metodo: "Efectivo",
        estado: "Confirmado",
        debiaTotal: modalContrato ? desgloseDebe(modalContrato).totalFalta : modalCuotaPendiente,
        aplicadoTarifa: rep.tarifa,
        aplicadoDeuda: rep.deuda,
        aplicadoConvenio: rep.convenio,
        aplicadoSaldoFavor: rep.saldo,
        pendienteDespues: Math.max((modalContrato ? desgloseDebe(modalContrato).totalFalta : modalCuotaPendiente) - modalMonto, 0),
        convenioAbonado: modalContrato?.convenioACobrar ? rep.convenio : null,
        convenioRestante: modalContrato?.convenioACobrar
          ? Math.max(modalContrato.convenioACobrar.deuda_total - sumaAbonadoConvenio(modalContrato.convenioACobrar.id) - rep.convenio, 0)
          : null,
      });
    } else {
      // Transferencia = pendiente → solo aviso, el recibo saldrá al confirmar
      setModalExito(true);
      setTimeout(() => setModalExito(false), 4000);
    }
  }

  // ── Handlers ──────────────────────────────────────────────────────────────
  // (El registro de pago inline del detalle se eliminó — ahora se cobra con el
  //  botón flotante "+". El flujo de pago vive en el modal `modalPago`.)

  async function handleAplicarSaldo() {
    if (procesando) return;
    if (!contratoSeleccionadoId || !contratoDetalle) return;
    const saldo = contratoDetalle.saldoAFavor ?? 0;
    if (saldo <= 0) return;
    if (!confirm(`¿Aplicar el saldo a favor de $${fmt(saldo)} a este contrato?`)) return;
    setProcesando(true);
    try {
      // Movimiento interno que consume el saldo y avanza la cuota (NO efectivo nuevo, NO caja diaria).
      const { error } = await aplicarSaldoFavor(
        contratoSeleccionadoId, saldo,
        // Cuánto debe HOY, de la fuente única (loQueDebe). Si es $0 el saldo no se aplica: una
        // fila que no cubre nada le trababa el crédito al cliente (mig 167).
        desgloseDebe(contratoDetalle).totalFalta,
        contratoDetalle.convenioACobrar?.id ? { convenioId: contratoDetalle.convenioACobrar.id } : undefined,
      );
      if (error) { alert(error); return; }
      setSaldoAplicado({ contratoId: contratoSeleccionadoId, monto: saldo });
      setSaldoExito(true);
      setTimeout(() => setSaldoExito(false), 6000);
    } finally {
      setProcesando(false);
    }
  }

  async function handleRegistrarDeuda() {
    if (procesando) return;
    if (!contratoSeleccionadoId || !profile) return;
    if (!deudaMonto || Number(deudaMonto) <= 0) { setDeudaError("Ingresa un monto válido."); return; }
    if (!deudaDescripcion.trim()) { setDeudaError("Ingresa una descripción."); return; }
    if (!confirm(`¿Registrar esta deuda de $${fmt(Number(deudaMonto))} (${deudaConcepto})?`)) return;
    setDeudaError(null);
    setProcesando(true);
    try {
      const { error } = await registrarDeuda(contratoSeleccionadoId, deudaConcepto, deudaDescripcion, Number(deudaMonto), profile.id);
      if (error) { setDeudaError(error); return; }
      setDeudaMonto(""); setDeudaDescripcion("");
      setDeudaExito(true); setMostrarFormDeuda(false);
      setTimeout(() => setDeudaExito(false), 3000);
    } finally {
      setProcesando(false);
    }
  }

  async function handleRegistrarGestion() {
    if (procesando) return;
    if (!contratoSeleccionadoId || !profile) return;
    setGestionError(null);
    setProcesando(true);
    try {
      const { error } = await registrarGestion(contratoSeleccionadoId, tipoGestion, resultadoGestion, profile.id);
      if (error) { setGestionError(error); return; }
      setResultadoGestion("");
      setGestionExito(true);
      setTimeout(() => setGestionExito(false), 3000);
    } finally {
      setProcesando(false);
    }
  }


  // Captura GPS del lugar del cobro
  function capturarGPSCampo() {
    if (!navigator.geolocation) { setCampoGpsEstado("error"); return; }
    setCampoGpsEstado("capturando");
    navigator.geolocation.getCurrentPosition(
      pos => { setCampoUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setCampoGpsEstado("ok"); },
      () => setCampoGpsEstado("error"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  // Abre el modal de cobro en campo para un contrato y captura GPS automáticamente
  function abrirCobroCampo(contratoId: string) {
    setContratoSeleccionadoId(null);
    setCampoContratoId(contratoId);
    setCampoMonto(""); setCampoNota(""); setCampoError(""); setCampoFoto(null);
    setCampoUbicacion(null); setCampoGpsEstado("idle");
    setModalCampoAbierto(true);
    capturarGPSCampo();
  }

  // Abre el modal de cobro en campo en modo búsqueda (sin contrato preseleccionado)
  function abrirModalCampoBusqueda() {
    setCampoContratoId(null);
    setCampoBusqueda("");
    setModalCampoAbierto(true);
  }

  function cerrarModalCampo() {
    setModalCampoAbierto(false);
    setCampoContratoId(null);
    setCampoBusqueda("");
    setCampoMonto(""); setCampoNota(""); setCampoError(""); setCampoFoto(null);
    setCampoUbicacion(null); setCampoGpsEstado("idle");
  }

  // Recibo provisional por WhatsApp al cliente
  function enviarReciboCampo(r: typeof resumenContratos[number], monto: number, folio: string) {
    const cliente = clientes.find(cl => cl.id === r.cliente_id);
    const moto = motos.find(m => m.id === r.moto_id);
    // Antes el texto estaba escrito aquí mismo, fuera de las plantillas — Meta jamás lo habría
    // aprobado y nadie podía editarlo. Ahora es la clave `recibo_campo` (Configuración), por la
    // misma tubería que todos los mensajes.
    void enviar({
      contratoId: r.id,
      telefono: cliente?.whatsapp || cliente?.telefono,
      clave: "recibo_campo",
      vars: {
        folio,
        fecha: new Date().toLocaleDateString("es-CO"),
        nombre: (cliente?.nombre ?? "").toUpperCase(),
        placa: moto?.placa ?? "",
        valor: `$${fmt(monto)}`,
      },
      resultado: "Recibo provisional de cobro en campo",
    });
  }

  // Valida y abre la ventana flotante de confirmación (en vez de registrar directo).
  function pedirConfirmacionCampo() {
    if (!campoContratoId || !campoMonto) { setCampoError("Completa el contrato y el monto"); return; }
    if (!profile) { setCampoError("Sesión no válida"); return; }
    if (Number(campoMonto) <= 0) { setCampoError("Monto inválido"); return; }
    setCampoError("");
    setConfirmarCampoOpen(true);
  }

  // Anti-doble-clic inmediato (8-oct-2026): `procesando` llega un redibujo tarde, y dos toques en el
  // mismo instante pasaban los dos (ver handleRegistrarPagoModal).
  async function handleCampoSubmit() {
    if (procesando || registrandoCampoRef.current) return;
    registrandoCampoRef.current = true;
    try { await enviarCobroCampo(); } finally { registrandoCampoRef.current = false; }
  }

  async function enviarCobroCampo() {
    if (!campoContratoId || !campoMonto) { setCampoError("Completa el contrato y el monto"); return; }
    if (!profile) { setCampoError("Sesión no válida"); return; }
    const monto = Number(campoMonto);
    if (monto <= 0) { setCampoError("Monto inválido"); return; }
    const r = resumenContratos.find(x => x.id === campoContratoId);
    if (!r) { setCampoError("Contrato no encontrado"); return; }

    const enProrrateoCampo = estaEnProrrateo(r, r.sinPagosNunca ?? true);
    const cuotaPact = r.forma_pago === "Diario"
      ? calcularCuotaDia(r.tarifa_diaria ?? 27000, esDomingo, r.tarifa_domingo)
      : enProrrateoCampo
        ? calcularProrrateoInicial(r)
        : valorPeriodoReal(r);
    const pagadoP = r.forma_pago === "Diario" ? (r.recaudadoHoy ?? 0) : (r.pagadoEnPeriodoActual ?? 0);
    const cuotaPend = r.motor_v2 && r.forma_pago !== "Diario"
      ? huecoCuotasHoy(r, hoyDate())
      : Math.max(cuotaPact - pagadoP, 0);
    const aplicado = calcularAplicacion(monto, cuotaPend, 0, r.deudaContrato, desgloseDebe(r).acuerdo?.falta ?? 0);
    aplicado.ahorro = calcularAhorroAplicado(r, aplicado.tarifa, enProrrateoCampo,
      tarifaPagadaPeriodoActual(r, pagos.filter(p => p.contrato_id === r.id), hoyDate()));
    const folio = generarFolio();

    setProcesando(true);
    try {
      // Foto opcional
      let comprobanteUrl: string | undefined;
      if (campoFoto) {
        const { url, error: upErr } = await subirComprobante(campoFoto, campoContratoId);
        if (upErr) { setCampoError(`Error subiendo foto: ${upErr}`); return; }
        comprobanteUrl = url ?? undefined;
      }
      const { error } = await registrarCobroCampo(
        campoContratoId, monto,
        r.motor_v2 && r.forma_pago !== "Diario" ? APLICADO_LO_REPARTE_LA_BD : aplicado,
        profile.id, folio, { ubicacion: campoUbicacion, comprobanteUrl },
      );
      if (error) { setCampoError(error); return; }
      setConfirmarCampoOpen(false);
      const nota = `Efectivo recuperado en campo (${folio}): $${fmt(monto)}.${campoNota.trim() ? ` ${campoNota}` : ""}${campoUbicacion ? ` [GPS ${campoUbicacion.lat.toFixed(5)},${campoUbicacion.lng.toFixed(5)}]` : ""}`;
      await registrarGestion(campoContratoId, "cobro_campo", nota, profile.id);
      enviarReciboCampo(r, monto, folio);
      setCampoExito(true);
      setTimeout(() => { setCampoExito(false); setCampoContratoId(null); setCampoMonto(""); setCampoNota(""); setCampoError(""); setCampoFoto(null); setCampoUbicacion(null); setCampoGpsEstado("idle"); }, 2500);
    } finally {
      setProcesando(false);
    }
  }

  // ── Pagos pendientes de confirmación (transferencias + cobros en campo) ─────
  const pagosPendientes = useMemo(
    () => pagos.filter(p => p.estado === "Pendiente" && pagoDelSupervisor(p)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pagos, filtroCobradorContratos, supervisorPorContrato],
  );
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);

  // Atrás cierra el overlay/modal abierto más reciente (LIFO) antes de cambiar de módulo.
  useBackGuard(fotoAmpliada !== null, () => setFotoAmpliada(null));
  useBackGuard(reciboData !== null, () => setReciboData(null));
  useBackGuard(recoleccionModal !== null, () => setRecoleccionModal(null));
  useBackGuard(confirmarModalOpen, () => setConfirmarModalOpen(false));
  useBackGuard(confirmarCampoOpen, () => setConfirmarCampoOpen(false));
  useBackGuard(modalListaAbierta, () => setModalListaAbierta(false));
  useBackGuard(modalCampoAbierto, () => setModalCampoAbierto(false));
  useBackGuard(modalPago, cerrarModalPago);
  useBackGuard(fabOpen, () => setFabOpen(false));

  // ── Historial filtrado ────────────────────────────────────────────────────
  const pagosFiltrados = useMemo(() => {
    const q = busquedaHistorial.toLowerCase().trim();
    const base = (filtroPagos === "todos" ? pagos : pagos.filter(p => p.estado === filtroPagos))
      .filter(pagoDelSupervisor)
      .filter(p => {
        if (!q) return true;
        const c = contratos.find(ct => ct.id === p.contrato_id);
        const cl = c ? clientes.find(cl => cl.id === c.cliente_id) : null;
        return (cl?.nombre ?? "").toLowerCase().includes(q)
          || (cl?.cedula ?? "").includes(q)
          || (!!c && contratoTienePlaca(c, motos, prestamos, q));
      });
    return [...base].sort((a, b) => {
      if (a.estado === "Pendiente" && b.estado !== "Pendiente") return -1;
      if (b.estado === "Pendiente" && a.estado !== "Pendiente") return 1;
      return 0;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagos, filtroPagos, busquedaHistorial, contratos, clientes, motos, prestamos, filtroCobradorContratos, supervisorPorContrato]);

  const avisoCargaPagos = errorPagos && (
    <div role="alert" style={{ marginTop: 12, marginBottom: 12, color: "var(--bad-ink)", background: "var(--bad-soft)", padding: "12px 16px", borderRadius: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
        <div style={{ fontWeight: 600 }}>No se pudieron cargar los pagos.</div>
        <div>{errorPagos} Se vuelve a intentar solo; las cifras de esta pantalla no son confiables hasta que carguen.</div>
      </div>
      <button onClick={recargarPagos} style={{ ...secondaryBtn, padding: "8px 16px" }}>Reintentar</button>
    </div>
  );

  if (loadingPagos || loadingContratos) {
    return (
      <div style={{ padding: "16px 12px", maxWidth: 1040, margin: "0 auto" }}>
        {avisoCargaPagos}
        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          {[68, 92, 80, 76].map((w, i) => <div key={i} style={{ width: w, height: 30, borderRadius: 999, background: "var(--line)", animation: "mgPulsa 1.5s ease-in-out infinite" }} />)}
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {[1, 2, 3, 4, 5].map(i => <div key={i} style={{ height: 74, borderRadius: 14, background: "var(--line)", animation: "mgPulsa 1.5s ease-in-out infinite" }} />)}
        </div>
      </div>
    );
  }

  // ── Panel de detalle del contrato ─────────────────────────────────────────
  function PanelDetalle() {
    if (!contratoDetalle) {
      return (
        <div style={{ ...card, color: "var(--muted)", textAlign: "center", padding: 40 }}>
          Selecciona un contrato de la lista para ver el detalle y registrar pagos.
        </div>
      );
    }

    const ec = calcEstadoCuenta(
      contratoDetalle,
      pagosDelContrato(contratoDetalle.id).filter(p => p.estado === "Confirmado"),
    );
    // El protocolo (mensaje→llamada→apagado→recolección) SOLO aplica si el cliente está
    // de verdad en mora (mismo criterio que el Panel Hoy). Antes se mostraba con "días
    // desde el último pago" > 0, que es > 0 aunque esté al día → salía "Paso 4 Recolección"
    // a clientes al día (ej. migrados que pagaron hace unos días).
    const protocolo = protocoloDe(contratoDetalle);
    // Con convenio: la deuda la paga el convenio → NO se suma completa (contaría doble).
    // A pagar este período = cuota pendiente + cuota del convenio. Si está al día, 0.
    // Sin convenio: cuota pendiente + deuda (esa deuda sí se cobra).
    const cvActiva = contratoDetalle.convenioACobrar;
    // La cuota PACTADA del convenio: sirve para contar cuántas lleva acumuladas. Lo que se le
    // ANUNCIA en el próximo pago es `acuerdoProximo`, más abajo (puede ser menos, o nada).
    const cuotaConvActiva = cvActiva?.cuota_por_periodo ?? 0;
    // (Lo exigido del convenio ya no se calcula aparte: el renglón del desglose usa
    // debe.acuerdo.falta — el ARRASTRE completo, la misma cifra que suma el total.)
    // Saldo del convenio = lo firmado menos lo abonado (deudaContrato ya NO lo incluye:
    // ahora solo cuenta deuda exigible 'pendiente'; lo del convenio vive en el convenio).
    const saldoConvenio = cvActiva ? Math.max(cvActiva.deuda_total - sumaAbonadoConvenio(cvActiva.id), 0) : 0;
    // (El total de esta pantalla sale de `debe.totalFalta`, más abajo — la fuente única.)
    // Si el convenio cubrió la cuota de esta semana, ese período ya no se cobra → el próximo
    // pago es cubre_periodo_hasta, que se guardó justamente como el día de pago SIGUIENTE
    // al período cubierto (ej. convenio del mié 8 → cubre_periodo_hasta = mié 15).
    const cubreHasta = cvActiva?.cubre_periodo_hasta ?? null;
    // La fecha del próximo pago, con sus dos correcciones (la cobertura del convenio y la fecha
    // que quedó atrás, caso JUAN CARLOS YAL68H): vive en cicloPago para que ZALA compare con la
    // misma función. Es la misma cuenta que antes estaba escrita acá.
    const proximoPagoFecha = fechaProximoPago(contratoDetalle, cvActiva, desg?.proximaFecha ?? ec.proximoPago, hoyDate());
    // Lo del acuerdo que se suma a ESE próximo pago. No es la cuota pactada a secas: si ya se le
    // exigió todo el acuerdo es $0, y si queda la última cuota es lo que queda (NORIS DPU45I y
    // RMZ64H, 7-nov-2026). Lo que debe hoy del acuerdo va en el cobro de hoy, no se repite acá.
    const acuerdoProximo = cuotaAcuerdoEnFecha(
      cvActiva, contratoDetalle,
      pagosDelContrato(contratoDetalle.id).filter(p => p.estado === "Confirmado"),
      hoyDate(), proximoPagoFecha,
    );
    // Lo de la semana en ese próximo pago: la misma cifra de la línea verde y de ZALA. Con el valor
    // de la semana completa, el recuadro azul decía $202.000 el lunes en que el contrato nuevo paga
    // solo su prorrateo ($109.000 en DQG99I, 7-nov-2026). Sin motor de cajas queda como estaba.
    const semanaProxima = desg?.proximoMonto ?? valorPeriodoReal(contratoDetalle);
    const proximoPagoConv = semanaProxima + acuerdoProximo; // su semana + lo del acuerdo ese día
    // El ahorro partido en «De inicio» y «Por pagos». Con el empalme CERRADO, `cerrar_empalme()`
    // (mig 043) sumó la apertura al acumulado y dejó la apertura en $0: leído tal cual, decía
    // «De inicio $0» y metía lo que traía de antes en «Por pagos» (16 contratos, $8.422.000 mal
    // rotulados; DPU50I, 7-nov-2026). Ahí «Por pagos» es lo que entró por sus pagos
    // (`aplicado_ahorro`) y «De inicio» es el resto. El total no cambia.
    const ahorroTotalDet = (contratoDetalle.ahorro_apertura ?? 0) + (contratoDetalle.ahorro_acumulado ?? 0);
    const ahorroPorPagos = contratoDetalle.empalme_cerrado
      ? pagosDelContrato(contratoDetalle.id).filter(p => p.estado === "Confirmado").reduce((s, p) => s + (p.aplicado_ahorro ?? 0), 0)
      : (contratoDetalle.ahorro_acumulado ?? 0);
    const ahorroDeInicio = contratoDetalle.empalme_cerrado ? ahorroTotalDet - ahorroPorPagos : (contratoDetalle.ahorro_apertura ?? 0);

    // "Debe pagar ahora" respetando la cobertura del convenio: si el convenio cubre hasta una
    // fecha >= hoy, las cajas de ese período ya están financiadas y NO se exigen ahora. El total
    // del bloque es SIEMPRE la suma exacta de las líneas que muestra (cajas exigibles + deuda
    // pendiente + cuota de convenio ya vigente).
    const convCubreAhora = !!(cubreHasta && cubreHasta >= hoyISO());
    const periodosDebe = desg ? (convCubreAhora ? desg.periodos.filter(p => p.fecha >= cubreHasta!) : desg.periodos) : [];
    const prorrateoDebe = desg ? (convCubreAhora ? 0 : desg.prorrateoPendiente) : 0;
    // ── LA CUENTA, de UNA sola fuente (cicloPago.loQueDebe) ──
    // Antes esta pantalla sumaba `cuotaConvExigida`, que es la cuota COMPLETA del acuerdo, sin
    // descontar lo que el cliente ya había abonado ese período: LIBINTO pagó su semana y su
    // cuota y la pantalla le seguía cobrando los mismos $100.000, mientras el estado decía
    // "al día". Ahora las tres partes (cuota, acuerdo, deudas) descuentan lo pagado igual.
    const debe = loQueDebe(
      contratoDetalle,
      pagosDelContrato(contratoDetalle.id).filter(p => p.estado === "Confirmado"),
      deudas.filter(d => d.contrato_id === contratoDetalle.id && d.estado === "pendiente"),
      cvActiva,
      hoyDate(),
      { sinPagosNunca: contratoDetalle.sinPagosNunca ?? true },
    );
    const totalDebeAhora = debe.totalFalta;
    // D-026: en semanas de más, el próximo pago es su próxima semana de más, por lo que falte.
    const cierreDet = debe.cierre;
    const proximoMostrado = cierreDet ? (cierreDet.proximaFecha ?? cierreDet.fechaVencida) : proximoPagoFecha;

    // Estado de cuenta (imprimir/WhatsApp) — usa los MISMOS valores ya calculados arriba
    // para esta pantalla (totalPendiente, deudas, convenio), nunca un cálculo aparte.
    function armarDatosEstadoCuenta(): DatosEstadoCuenta {
      const c = contratoDetalle!;
      return {
        cuotaPeriodo: valorPeriodoReal(c),
        diaPagoLabel: formatDiaPago(c),
        estadoLabel: ESTADO_CARTERA_STYLE[c.estadoCartera].label,
        debeHoy: totalDebeAhora,
        ahorroTotal: (c.ahorro_acumulado ?? 0) + (c.ahorro_apertura ?? 0),
        apertura: empalmePendiente(c) ? { viejo: c.ahorro_apertura ?? 0, nuevo: c.ahorro_acumulado ?? 0 } : null,
        // Ciclos completos: se calcula desde los pagos confirmados (funciona igual antes
        // y después de consolidar el empalme, cuando apertura y acumulado se funden).
        ahorroCiclos: (() => {
          const monto = pagos.filter(p => p.contrato_id === c.id && p.estado === "Confirmado")
            .reduce((s, p) => s + (p.aplicado_ahorro ?? 0), 0);
          const porCiclo = ahorroPeriodoExacto(c, false);
          return monto > 0 && porCiclo > 0 ? { monto, ciclos: Math.floor(monto / porCiclo) } : null;
        })(),
        deudas: deudasContrato.map(d => ({ concepto: d.concepto, pendiente: d.monto_pendiente })),
        convenio: cvActiva ? {
          total: cvActiva.deuda_total, cuota: cvActiva.cuota_por_periodo, pagadas: cvActiva.cuotas_pagadas,
          numero: cvActiva.numero_cuotas, fechaLimite: cvActiva.fecha_limite,
          // La partitura tachada (mig 116): el documento explica el convenio renglón por renglón,
          // con el MISMO conteo del motor — el papel no puede decir otra cosa que la pantalla.
          partitura: cvActiva.partitura?.length
            ? amortizarPartitura(cvActiva.partitura, plataAlConvenio(pagosContrato, cvActiva.created_at)).renglones
            : null,
        } : null,
        saldoFavor: c.saldoAFavor ?? 0,
        pagosRecientes: pagosContrato.slice(0, 5).filter(p => p.estado === "Confirmado").map(p => ({ fecha: p.fecha, valor: p.valor, metodo: p.metodo })),
        inicioContrato: c.fecha_entrega,
        finContrato: infoFinContrato(c),
        cajas: c.motor_v2 && (c.total_cajas ?? 0) > 0 ? { pagadas: c.cajas_pagadas ?? 0, total: c.total_cajas! } : null,
      };
    }

    // La hoja carta detallada. Reusa el MISMO `debe` que pinta la pantalla y el mismo desglose
    // que ya se muestra bajo cada pago del historial: el papel no puede decir otra cosa.
    function armarDatosDetallado(): DatosDetallado {
      const c = contratoDetalle!;
      const confirmados = pagosContrato.filter(p => p.estado === "Confirmado");
      const partesDe = (p: typeof confirmados[number]): string[] => {
        const out: string[] = [];
        const add = (l: string, v: number | null | undefined) => { if ((v ?? 0) > 0) out.push(`${l} $ ${fmt(v!)}`); };
        add("Días rodados", p.aplicado_prorrateo);
        add("Cuota", p.aplicado_tarifa);
        if ((p.aplicado_deuda ?? 0) > 0) {
          // Multa y lavada NO son renglones aparte: son pedazos de lo que fue a deudas.
          const dentro = [
            (p.aplicado_multa ?? 0) > 0 ? `multa $ ${fmt(p.aplicado_multa!)}` : null,
            (p.aplicado_lavada ?? 0) > 0 ? `lavada $ ${fmt(p.aplicado_lavada!)}` : null,
          ].filter(Boolean);
          out.push(`Deuda $ ${fmt(p.aplicado_deuda!)}` + (dentro.length ? ` (${dentro.join(" · ")})` : ""));
        }
        add("Convenio", p.aplicado_convenio);
        add("Base inicial", p.aplicado_base_inicial);
        add("Saldo a favor", p.aplicado_saldo_favor);
        return out;
      };
      // D-026: en semanas de más es UNA fila —su semana normal, que va a lo que debe— y el total
      // que debe va en la nota. Acuerdo y deudas no van aparte: esa plata ES la de esta fila.
      const desglose = debe.cierre
        ? [{ concepto: etiquetaSemanaDeMas(debe.cierre, c.forma_pago), ...debe.cuota,
             nota: `va a lo que debe · todavía debe $ ${fmt(debe.cierre.debeTotal)} en total` }]
        : [
        { concepto: "Cuota del período", ...debe.cuota },
        ...(debe.acuerdo ? [{ concepto: "Cuota del acuerdo", toca: debe.acuerdo.toca, pagado: debe.acuerdo.pagado, falta: debe.acuerdo.falta }] : []),
        ...(debe.deudas.toca > 0 ? [{ concepto: "Deudas registradas", ...debe.deudas }] : []),
      ];
      // Preliquidación: su ahorro, menos lo que quedaría debiendo. NO incluye daños — los valora
      // el taller y sin revisión física cualquier cifra ahí sería inventada.
      const ahorro = (c.ahorro_acumulado ?? 0) + (c.ahorro_apertura ?? 0);
      // D-023: es la cuenta de "si se fuera hoy" — su convenio de BASE no se resta (el ahorro es
      // suyo y la semana ya la cobran los días que usó). La misma función que la liquidación.
      const convPend = cvActiva
        ? deudasYAcuerdos([], [{ ...cvActiva, abonado: sumaAbonadoConvenio(cvActiva.id) }], { seVaAntes: true })
            .reduce((s2, r) => s2 + r.monto, 0)
        : 0;
      const lineas = [
        { label: "Se le devuelve su ahorro", monto: ahorro },
        ...(convPend > 0 ? [{ label: "Menos lo que queda del acuerdo", monto: -convPend }] : []),
        // D-026: en semanas de más la "cuota" es su semana que va al acuerdo y a las deudas — ya
        // están arriba (acuerdo) y abajo (deudas). Restarla aparte sería cobrarla dos veces.
        ...(!debe.cierre && debe.cuota.falta > 0 ? [{ label: "Menos la cuota corriente sin pagar", monto: -debe.cuota.falta }] : []),
        ...((debe.cierre ? debe.cierre.debeDeudas : debe.deudas.falta) > 0
          ? [{ label: "Menos sus deudas pendientes", monto: -(debe.cierre ? debe.cierre.debeDeudas : debe.deudas.falta) }] : []),
      ];
      return {
        ...armarDatosEstadoCuenta(),
        desglose,
        // La semana adelantada también va en el papel: es plata que el cliente entregó y hasta
        // ahora el documento no la nombraba (19-sep-2026).
        adelanto: debe.adelanto,
        historial: confirmados.map(p => ({
          fecha: p.fecha, valor: p.valor, metodo: p.metodo, referencia: p.referencia,
          partes: partesDe(p), ahorro: p.aplicado_ahorro ?? 0,
        })),
        // Lo que el cliente ENTREGÓ de verdad: los movimientos internos (aplicar su saldo a
        // favor, la semana adelantada de la base) ya se contaron el día que esa plata entró.
        totalPagado: confirmados.filter(esPagoDeCaja).reduce((s, p) => s + p.valor, 0),
        preliquidacion: { lineas, resultado: lineas.reduce((s, x) => s + x.monto, 0) },
      };
    }

    function imprimirDetallado() {
      if (!clienteDetalle) return;
      const html = generarHTMLEstadoCuentaDetallado(clienteDetalle, motoDetalle ?? null, armarDatosDetallado());
      const w = window.open("", "_blank", "width=760,height=900");
      if (!w) return;
      w.document.write(`<!DOCTYPE html><html><head><title>Estado de cuenta detallado</title><style>*{print-color-adjust:exact;-webkit-print-color-adjust:exact}@media print{body{margin:0}}</style></head><body>${html}</body></html>`);
      w.document.close();
      w.focus();
      w.print();
    }

    function imprimirEstadoCuenta() {
      if (!clienteDetalle) return;
      const html = generarHTMLEstadoCuenta(clienteDetalle, motoDetalle ?? null, armarDatosEstadoCuenta(), incluirAhorroDoc);
      const w = window.open("", "_blank", "width=420,height=640");
      if (!w) return;
      w.document.write(`<!DOCTYPE html><html><head><title>Estado de cuenta</title><style>*{print-color-adjust:exact;-webkit-print-color-adjust:exact}@media print{body{margin:0}}</style></head><body>${html}</body></html>`);
      w.document.close();
      w.focus();
      w.print();
    }

    // D-090 (17-nov-2026): el estado de cuenta tiene su PROPIO mensaje (`estado_cuenta`). No es un
    // cobro, y ningún otro mensaje (mora, recolección…) sale en su lugar. Si el cliente escribió a
    // la línea en las últimas 24 h le llega el texto completo; si no, el corto aprobado en Meta con
    // el botón «Ver el detalle completo» — mientras Meta no lo apruebe, no sale y se avisa claro.
    function enviarEstadoCuentaWhatsApp() {
      if (!clienteDetalle) return;
      const d = armarDatosEstadoCuenta();
      void enviar({
        contratoId: contratoDetalle?.id ?? null,
        telefono: clienteDetalle.whatsapp || clienteDetalle.telefono,
        clave: "estado_cuenta",
        vars: varsEstadoCuenta({ nombre: clienteDetalle.nombre ?? "", placa: motoDetalle?.placa, debeHoy: d.debeHoy, hoyISO: hoyISO() }),
        textoLibre: armarTextoEstadoCuenta(clienteDetalle, motoDetalle ?? null, d, incluirAhorroDoc),
        resultado: "Estado de cuenta enviado por WhatsApp",
      }).then(r => setAvisoEnvio({
        nombre: (clienteDetalle.nombre ?? "el cliente").toUpperCase(),
        r: motivoEstadoCuenta(r, lineaLegible(ajuste("zala_whatsapp"))),
      }));
    }

    // Las cuentas de pago SIEMPRE salen del grupo de SU moto: mandarle las de otro portafolio
    // haría que su plata cayera en el bolsillo equivocado y nadie sabría de quién es.
    const cuentasDelCliente = cuentasDelGrupo(cuentasBancarias, motoDetalle?.grupo);
    function enviarCuentasWhatsApp() {
      if (!clienteDetalle) return;
      if (cuentasDelCliente.length === 0) {
        alert(motoDetalle?.grupo
          ? `No hay cuentas registradas para el grupo ${motoDetalle.grupo}. Agrégalas en Configuración → Cuentas bancarias.`
          : "Este contrato no tiene moto asignada, así que no se sabe a qué grupo pertenece.");
        return;
      }
      // Por la tubería con su CLAVE (no como texto libre): así por ZALA sale la plantilla
      // `cuentas_para_pagar_v1` aunque la ventana de 24 h esté cerrada.
      void enviar({
        contratoId: contratoDetalle?.id ?? null,
        telefono: clienteDetalle.whatsapp || clienteDetalle.telefono,
        clave: "cuentas_pago",
        vars: {
          nombre: clienteDetalle.nombre,
          placa: motoDetalle?.placa ?? "",
          cuentas: textoCuentas(cuentasDelCliente),
        },
        resultado: "Cuentas para pagar enviadas por WhatsApp",
      }).then(r => setAvisoEnvio({ nombre: (clienteDetalle.nombre ?? "el cliente").toUpperCase(), r }));
    }

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? 9 : 12 }}>
        {isMobile && (
          <button onClick={() => setContratoSeleccionadoId(null)} style={{ ...secondaryBtn, fontSize: 13, padding: "6px 12px", alignSelf: "flex-start" }}>
            ← Volver
          </button>
        )}

        {/* Header */}
        <div style={{ ...card, padding: isMobile ? "12px 14px" : 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: isMobile ? 10 : 12 }}>
            {/* La cara del cliente (23-oct-2026): «que aparte del nombre siempre veamos la cara». */}
            <FotoCliente url={clienteDetalle?.foto_perfil_url} nombre={clienteDetalle?.nombre} tamano={isMobile ? 56 : 64}
              borde="var(--accent)" ampliable />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: isMobile ? 17 : 20, textTransform: "uppercase", color: "var(--text)", lineHeight: 1.15 }}>
                {clienteDetalle?.nombre || "Sin cliente"}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 10, marginTop: 6, fontSize: 13 }}>
                {motoDetalle && (
                  /* El grupo lo pinta el propio componente Placa (misma línea en toda la app).
                     Acá había además una etiqueta de color aparte y salía repetido. */
                  <button onClick={() => onNavigate?.("ficha_moto", motoDetalle.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 1 }} title="Ver ficha de la moto">
                    <Placa placa={motoDetalle.placa} grupo={motoDetalle.grupo} size="lg" />
                  </button>
                )}
                {/* Tocar el número marca desde el celular: es la pantalla donde se persigue el pago. */}
                {clienteDetalle?.telefono && (
                  <a href={`tel:${clienteDetalle.telefono}`} style={{ color: "var(--accent-ink)", fontWeight: 700, textDecoration: "none", borderBottom: "1px solid var(--accent-ink)" }} title="Llamar">
                    📞 {clienteDetalle.telefono}
                  </a>
                )}
                {clienteDetalle?.cedula && <span style={{ color: "var(--muted)" }}>CC {clienteDetalle.cedula}</span>}
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                Contrato {contratoDetalle.forma_pago ?? "semanal"} · Paga {formatDiaPago(contratoDetalle)}
                {clienteDetalle?.direccion && ` · ${clienteDetalle.direccion}`}
              </div>
              {/* Nota pedida por el dueño (29-ago): los días de los 7 migrados de RASTREADOR
                  salieron de la planilla y al menos uno estaba mal (VICTOR figuraba sábado y es
                  lunes). No se corrigen a ciegas: el funcionario los valida con el cliente y los
                  arregla desde "Editar contrato". Esta nota le dice cuáles revisar. */}
              {diaPagoPorConfirmar(contratoDetalle) && (
                <div style={{ marginTop: 6, fontSize: 11.5, lineHeight: 1.45, color: "var(--warn-ink)", background: "var(--warn-soft)", border: "1px solid var(--warn-line)", borderRadius: 10, padding: "7px 10px" }}>
                  <b>Confirmar el día de pago con el cliente.</b> Dice <b>{formatDiaPago(contratoDetalle)}</b>,
                  pero lo normal aquí es lunes o miércoles y ese dato vino de la planilla sin confirmar.
                  Si no es el correcto, cámbialo en <b>Editar contrato</b>.
                </div>
              )}
              {/* Quién responde por esta moto. El grupo ya va bajo la placa. */}
              {motoDetalle && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999, textTransform: "uppercase",
                    background: motoDetalle.subadmin_id ? "var(--indigo-soft)" : "var(--soft)",
                    color: motoDetalle.subadmin_id ? "var(--indigo-ink)" : "var(--faint)",
                  }}>
                    👤 {motoDetalle.subadmin_id ? (nombreSubadmin(motoDetalle.subadmin_id) ?? "Asignada") : "Sin asignar"}
                  </span>
                </div>
              )}
              {/* Solo en los que nacieron en el sistema. En un MIGRADO el contador arranca en el
                  día del corte, no en el primer día del contrato: decir "va 2 de 104" cuando el
                  cliente lleva año y medio pagando es mentira, y confunde más de lo que informa.
                  Decisión del dueño, 5-ago. */}
              {contratoDetalle.motor_v2 && !contratoDetalle.es_migrado && (contratoDetalle.total_cajas ?? 0) > 0 && (
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent-ink)", marginTop: 2 }}>
                  📦 Va {contratoDetalle.cajas_pagadas ?? 0} de {contratoDetalle.total_cajas} cuotas pagadas
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
              <EstadoBadge estado={contratoDetalle.estadoCartera} />
              {onNavigate && clienteDetalle && (
                <button onClick={() => onNavigate("ficha_cliente", clienteDetalle.id)} style={{ background: "none", border: "none", color: "var(--accent)", fontWeight: 700, fontSize: 12, cursor: "pointer", padding: 0 }}>
                  Ver ficha →
                </button>
              )}
            </div>
          </div>
          {/* La placa de arriba es la PRESTADA mientras dure el préstamo: el recuadro lo dice. Va
              debajo de la cabecera y no en la columna del nombre, que en el celular mide 179 px. */}
          <RecuadroPrestada contratoId={contratoDetalle.id} prestamos={prestamos} motos={motos} pagos={pagos} marginTop={12} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <button onClick={imprimirEstadoCuenta} style={{ ...secondaryBtn, fontSize: 12, padding: "7px 12px" }}>📄 Estado de cuenta</button>
            {/* El detallado es hoja carta: trae el historial COMPLETO con a qué se aplicó cada
                peso y la preliquidación. El de al lado sigue siendo el tiquete de 80mm para la
                térmica — son dos usos distintos, no se reemplazan. */}
            <button onClick={imprimirDetallado} style={{ ...secondaryBtn, fontSize: 12, padding: "7px 12px" }}>📋 Detallado</button>
            <button onClick={enviarEstadoCuentaWhatsApp} style={{ ...secondaryBtn, fontSize: 12, padding: "7px 12px", color: "var(--ok-ink)" }}>📱 Enviar por WhatsApp</button>
            <button onClick={enviarCuentasWhatsApp}
              title={cuentasDelCliente.length > 0
                ? `Le manda las ${cuentasDelCliente.length} cuenta(s) de ${motoDetalle?.grupo}`
                : "No hay cuentas registradas para el grupo de esta moto"}
              style={{ ...secondaryBtn, fontSize: 12, padding: "7px 12px", color: "var(--accent-ink)" }}>
              🏦 Cuentas para pagar
            </button>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted2)", cursor: "pointer" }} title="Si lo marcas, el ahorro sale en el impreso/compartido. Por defecto no se le muestra al cliente.">
              <input type="checkbox" checked={incluirAhorroDoc} onChange={e => setIncluirAhorroDoc(e.target.checked)} style={{ cursor: "pointer" }} />
              Incluir ahorro
            </label>
          </div>
        </div>

        {/* CONTADOR PARADO (mig 129): la moto se le entregó a otro cliente, así que su cuenta
            quedó congelada ese día. Sin este aviso el funcionario ve una deuda que no crece y
            cree que el sistema está fallando. */}
        {contratoDetalle.fecha_fin_cobro && (
          <div style={{ padding: "11px 14px", borderRadius: 12, background: "var(--soft2)", border: "1px solid var(--line2)", fontSize: 13, color: "var(--muted2)", lineHeight: 1.5 }}>
            <strong style={{ color: "var(--text)" }}>Su cuenta está congelada.</strong>{" "}
            {contratoDetalle.motivo_fin_cobro ?? "La moto se le entregó a otro cliente."}
            <div style={{ marginTop: 4 }}>
              No se le siguen sumando semanas. Lo que aparece es lo que quedó debiendo hasta ese día;
              su liquidación sale con esa cifra.
            </div>
          </div>
        )}

        {/* Empalme de migrados: revisión de cifras viejas + confirmación (mig 043) */}
        {empalmePendiente(contratoDetalle) && (
          <PanelEmpalme
            contrato={contratoDetalle}
            cliente={clienteDetalle ?? null}
            deudaApertura={contratoDetalle.deudaContrato}
            puedeCerrar={esSecretaria || esAdmin}
            onConfirmar={() => cerrarEmpalme(contratoDetalle.id)}
          />
        )}

        {/* Validar dónde se guarda la moto (post-entrega, mig 060). Quién lo ve lo decide el
            propio panel: ADMIN, ADMIN_PRINCIPAL y —desde el 10-sep— el SUBADMIN de esa moto. */}
        <PanelGuardadoMoto
          contrato={contratoDetalle}
          clienteNombre={clienteDetalle?.nombre ?? ""}
          placa={motoDetalle?.placa ?? ""}
        />

        {/* Estado de cuenta — la etiqueta/color usan estadoCartera (misma fuente que el badge),
            no la función vieja, para que no diga "Gabela" mientras el badge dice "Al día". */}
        <div style={{ ...card, padding: isMobile ? "12px 14px" : 16, background: ESTADO_CARTERA_STYLE[contratoDetalle.estadoCartera].bg, border: `1px solid ${ESTADO_CARTERA_STYLE[contratoDetalle.estadoCartera].color}44` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 13, color: "var(--muted2)", alignItems: "center" }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: ESTADO_CARTERA_STYLE[contratoDetalle.estadoCartera].color }}>{ESTADO_CARTERA_STYLE[contratoDetalle.estadoCartera].label}</span>
              {ec.ultimoPago && <span>Último: <strong>{fmtFecha(ec.ultimoPago)}</strong></span>}
              {proximoMostrado && <span>Próximo: <strong>{fmtFecha(proximoMostrado)}</strong></span>}
            </div>
            {protocolo && (
              <span style={{ fontSize: 12, fontWeight: 700, color: protocolo.color, background: protocolo.bg, borderRadius: 8, padding: "3px 10px" }}>
                Paso {protocolo.paso}: {protocolo.label}
              </span>
            )}
          </div>

          {/* LAS DOS CIFRAS DE DÍAS, dichas completas — son distintas y se confundían (regla del
              dueño, 9-sep-2026). "En mora" cuenta desde el día que le tocaba pagar su ciclo y no lo
              completó, y un abono NO la reinicia. "Último pago" cuenta desde el último abono, sea
              del monto que sea. La que manda para recolectar es la primera. */}
          {(contratoDetalle.estadoCartera === "mora" || ec.ultimoPago) && (
            <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted)", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              {contratoDetalle.estadoCartera === "mora" && (
                <span style={{ color: "var(--bad-ink)" }}>
                  En mora hace <strong>{contratoDetalle.diasMora} {contratoDetalle.diasMora === 1 ? "día" : "días"}</strong> (desde el día que le tocaba pagar)
                </span>
              )}
              {contratoDetalle.estadoCartera === "mora" && ec.ultimoPago && <span>·</span>}
              {ec.ultimoPago && contratoDetalle.diasSinPago < 999 && (
                <span>
                  Último pago hace <strong>{contratoDetalle.diasSinPago} {contratoDetalle.diasSinPago === 1 ? "día" : "días"}</strong>
                </span>
              )}
            </div>
          )}

          <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <div style={{ background: "var(--soft2)", borderRadius: 10, padding: "8px 10px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
                {contratoDetalle.forma_pago === "Diario" ? "Cuota hoy" : "Cuota período"}
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>$ {fmt(cuotaPactada)}</div>
            </div>
            <div style={{ background: "var(--soft2)", borderRadius: 10, padding: "8px 10px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
                {contratoDetalle.forma_pago === "Diario" ? "Pagado hoy" : "Pagado período"}
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>$ {fmt(pagadoEnPeriodo)}</div>
            </div>
            {/* "Al día" solo si de verdad no debe nada — incluye deuda pendiente y convenio,
                no solo la cuota de esta semana (mismo criterio que Panel Hoy y Cobro en campo). */}
            <div style={{ background: enProrrateo ? "var(--accent-soft2)" : totalDebeAhora > 0 ? "var(--bad-line)" : "var(--ok-line)", borderRadius: 10, padding: "8px 10px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
                {enProrrateo ? "Próx. pago" : "Pendiente"}
              </div>
              <div style={{ fontWeight: 700, fontSize: 20, lineHeight: 1.1, fontVariantNumeric: "tabular-nums", color: enProrrateo ? "var(--accent)" : totalDebeAhora > 0 ? "var(--bad-ink)" : "var(--ok-ink)" }}>
                {enProrrateo ? `$ ${fmt(cuotaPactada)}` : totalDebeAhora > 0 ? `$ ${fmt(totalDebeAhora)}` : "✓ Al día"}
              </div>
            </div>
          </div>

          {/* ── De dónde sale esa cifra ──
              El número de arriba solo dice CUÁNTO. El funcionario también necesita saber POR QUÉ:
              si el cliente pagó o si el sistema se equivocó. Sin esto, un "$0" se lee como una
              falla y un "$100.000" se le vuelve a cobrar a quien ya pagó (caso LIBINTO).
              Sale del MISMO objeto que el número, así que no pueden contradecirse. */}
          {!enProrrateo && (
            <div style={{ marginTop: 12, background: "var(--soft2)", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--line)" }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700, letterSpacing: 0.4, marginBottom: 8 }}>
                De dónde sale
              </div>
              {(debe.cierre
                // D-026: en semanas de más, UNA fila: su semana normal, que va a lo que debe.
                ? [{ k: etiquetaSemanaDeMas(debe.cierre, contratoDetalle.forma_pago), p: debe.cuota }]
                : [
                { k: "Cuota del período", p: debe.cuota },
                ...(debe.acuerdo ? [{ k: "Cuota del acuerdo", p: debe.acuerdo }] : []),
                ...(debe.deudas.toca > 0 ? [{ k: "Deudas", p: debe.deudas }] : []),
              ]).map((f, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, padding: "3px 0", fontSize: 13 }}>
                  <span style={{ color: "var(--muted2)", minWidth: 0 }}>{f.k}</span>
                  <span style={{ display: "flex", gap: 10, alignItems: "baseline", whiteSpace: "nowrap" }}>
                    <span style={{ color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>$ {fmt(f.p.toca)}</span>
                    <strong style={{ fontSize: 12, color: f.p.falta === 0 ? "var(--ok-ink)" : f.p.pagado > 0 ? "var(--warn-ink)" : "var(--bad-ink)" }}>
                      {f.p.toca === 0 ? "—" : f.p.falta === 0 ? "pagada" : f.p.pagado > 0 ? `abonó $ ${fmt(f.p.pagado)}` : "pendiente"}
                    </strong>
                  </span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, borderTop: "1px solid var(--line)", marginTop: 8, paddingTop: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text)" }}>Le falta por pagar</span>
                <strong style={{ fontSize: 18, fontVariantNumeric: "tabular-nums", color: totalDebeAhora > 0 ? "var(--bad-ink)" : "var(--ok-ink)" }}>
                  $ {fmt(totalDebeAhora)}
                </strong>
              </div>
              {/* D-026: lo que debe en total no se pierde de vista (regla 3): va debajo, con su
                  desglose. Ya terminó sus semanas; esto es lo que falta para liquidar por cumplimiento. */}
              {debe.cierre && (
                <div style={{ marginTop: 6, fontSize: 12, color: "var(--muted2)", lineHeight: 1.5 }}>
                  Todavía debe <strong style={{ color: "var(--text)" }}>$ {fmt(debe.cierre.debeTotal)}</strong> en total
                  {debe.cierre.debeDeudas > 0 && debe.cierre.debeAcuerdo > 0
                    ? <> (deudas $ {fmt(debe.cierre.debeDeudas)} · acuerdo $ {fmt(debe.cierre.debeAcuerdo)})</>
                    : debe.cierre.debeAcuerdo > 0 ? <> (su acuerdo)</> : <> (deudas)</>}.
                  {" "}Terminó sus semanas: paga su semana normal hasta quedar en $0.
                </div>
              )}
              {/* El saldo a favor se MUESTRA pero NO se resta (regla del dueño): se aplica a mano. */}
              {debe.saldoAFavor > 0 && (
                <div style={{ marginTop: 6, fontSize: 12, color: "var(--ok-ink)" }}>
                  Además tiene <strong>$ {fmt(debe.saldoAFavor)}</strong> a favor, sin usar.
                </div>
              )}
              {/* LA SEMANA ADELANTADA (18-sep-2026). Pregunta del dueño: "¿dónde se ve cuando hay
                  semana adelantada?". No se veía en ningún lado: vivía solo en una columna que
                  ninguna pantalla leía. El cliente había entregado esa plata y era invisible. */}
              {debe.adelanto && (
                <div style={{ marginTop: 6, fontSize: 12, color: "var(--accent-ink)" }}>
                  Y lleva <strong>$ {fmt(debe.adelanto.lleva)}</strong> adelantados de su próxima
                  cuota (de $ {fmt(debe.adelanto.de)}) — le faltarían <strong>$ {fmt(Math.max(debe.adelanto.de - debe.adelanto.lleva, 0))}</strong> para completarla.
                </div>
              )}
            </div>
          )}

          {/* Ahorro del cliente — SIEMPRE visible en pantalla (en el impreso/compartido es opcional).
              De inicio = ahorro de apertura; Por pagos = ahorro ganado pagando. */}
          <div style={{ marginTop: 12, background: "var(--soft2)", borderRadius: 10, padding: "10px 12px" }}>
            <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700, marginBottom: 6 }}>Ahorro</div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, flexWrap: "wrap" }}>
              <span style={{ color: "var(--muted2)" }}>De inicio <strong style={{ color: "var(--text)" }}>$ {fmt(ahorroDeInicio)}</strong></span>
              <span style={{ color: "var(--muted2)" }}>Por pagos <strong style={{ color: "var(--text)" }}>$ {fmt(ahorroPorPagos)}</strong></span>
              <span style={{ color: "var(--muted2)" }}>Total <strong style={{ color: "var(--ok-ink)" }}>$ {fmt(ahorroTotalDet)}</strong></span>
            </div>
          </div>

          {/* Desglose por fecha (motor de cajas): qué períodos debe y de qué fecha — para que el
              funcionario sepa de un vistazo qué cobrar. Respeta lo que el convenio ya cubre y el
              TOTAL es SIEMPRE la suma exacta de las líneas mostradas. */}
          {desg && totalDebeAhora > 0 && (
            <div style={{ marginTop: 12, background: "var(--card)", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--bad-line)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--bad-ink)", textTransform: "uppercase" }}>Debe pagar ahora</span>
                {periodosDebe.length >= 2 && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--bad-ink)", background: "var(--bad-soft)", borderRadius: 999, padding: "2px 8px" }}>🔴 {periodosDebe.length} cuotas vencidas</span>
                )}
              </div>
              <div style={{ display: "grid", gap: 3 }}>
                {prorrateoDebe > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted2)" }}>
                    <span>Prorrateo inicial</span><strong>$ {fmt(prorrateoDebe)}</strong>
                  </div>
                )}
                {/* RANGO, no una fecha suelta. Decía "Cuota Lun 3 ago": el funcionario leía
                    "3 de agosto", el cliente respondía "yo pagué el 3 de agosto" y los dos tenían
                    razón — ese pago tapó la semana ANTERIOR. La fecha sola confunde; el rango
                    deja claro que es el período que arranca ese día, no el día del pago. */}
                {periodosDebe.map((p, i) => {
                  const fin = proximoDiaPago(contratoDetalle, new Date(p.fecha + "T00:00:00"));
                  fin.setDate(fin.getDate() - 1);
                  return (
                    <div key={p.fecha} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted2)", fontWeight: i === 0 ? 700 : 400 }}>
                      <span style={{ minWidth: 0 }}>
                        {contratoDetalle.forma_pago === "Diario"
                          ? `Cuota ${fmtFecha(p.fecha)}`
                          : `Del ${fmtFecha(p.fecha)} al ${fmtFecha(fechaISO(fin))}`}
                        {p.parcial ? " (parcial)" : ""}
                        <span style={{ color: p.diasVencida > 0 ? "var(--bad-ink)" : "var(--orange)", fontWeight: 700 }}> · {p.diasVencida > 0 ? `${p.diasVencida}d vencida` : "vence hoy"}</span>
                      </span>
                      <strong style={{ flexShrink: 0 }}>$ {fmt(p.monto)}</strong>
                    </div>
                  );
                })}
                {/* D-026: en semanas de más la línea es su semana, no todas las deudas — el total de
                    abajo es esta semana, y el desglose tiene que cuadrar con él. */}
                {debe.cierre && debe.cierre.falta > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted2)", fontWeight: 700 }}>
                    <span style={{ minWidth: 0 }}>
                      {etiquetaSemanaDeMas(debe.cierre, contratoDetalle.forma_pago)}
                      {debe.cierre.fechaVencida ? ` · ${fmtFecha(debe.cierre.fechaVencida)}` : ""}
                      <span style={{ color: debe.cierre.diasVencida > 0 ? "var(--bad-ink)" : "var(--orange)" }}> · {debe.cierre.diasVencida > 0 ? `${debe.cierre.diasVencida}d vencida` : "vence hoy"}</span>
                    </span>
                    <strong style={{ flexShrink: 0 }}>$ {fmt(debe.cierre.falta)}</strong>
                  </div>
                )}
                {!debe.cierre && contratoDetalle.deudaContrato > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted2)" }}>
                    <span>Multa / deuda</span><strong>$ {fmt(contratoDetalle.deudaContrato)}</strong>
                  </div>
                )}
                {/* EL ARRASTRE COMPLETO, no una cuota suelta: el total de abajo suma todas las
                    cuotas acumuladas del convenio (loQueDebe.acuerdo.falta) — si este renglón
                    mostrara solo la del período, el desglose no cuadraría con el total (regla
                    de las cifras — caso JUAN CARLOS 24-ago: renglón $58.000, total con $232.000). */}
                {(debe.acuerdo?.falta ?? 0) > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted2)" }}>
                    <span>
                      {cuotaConvActiva > 0 && (debe.acuerdo?.falta ?? 0) > cuotaConvActiva
                        ? `Cuotas del convenio (${Math.ceil((debe.acuerdo?.falta ?? 0) / cuotaConvActiva)} acumuladas)`
                        : "Cuota del convenio"}
                    </span>
                    <strong>$ {fmt(debe.acuerdo?.falta ?? 0)}</strong>
                  </div>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--line)" }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>TOTAL A COBRAR</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: "var(--bad-ink)" }}>$ {fmt(totalDebeAhora)}</span>
              </div>
              {/* Usa `proximoPagoFecha`, NO `desg.proximaFecha` cruda: cuando el convenio se tragó
                  semanas (`cubre_periodo_hasta`), esas cajas dejan de exigirse y el próximo pago se
                  corre. Los otros 3 sitios ya lo hacían bien y este se quedó con la fecha pelada:
                  MARTHA (RLT68H) mostraba "Próximo: Lun 17" arriba y "próximo pago: Lun 10" abajo,
                  en la misma pantalla. La correcta es la del convenio. */}
              {!cierreDet && proximoPagoFecha && (
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                  Después de esto, próximo pago: <strong>{fmtFecha(proximoPagoFecha)}</strong> · $ {fmt(desg.proximoMonto + acuerdoProximo)}
                  {acuerdoProximo > 0 && <span> (cuota $ {fmt(desg.proximoMonto)} + convenio $ {fmt(acuerdoProximo)})</span>}
                </div>
              )}
              {/* La pregunta que el funcionario hace todos los días: "pero si el cliente ha estado
                  pagando, ¿por qué debe?". Casi siempre la respuesta es que va corrido desde el
                  arranque: cada pago tapa el hueco anterior y nunca el del día. Dicho acá, se
                  contesta sola. Solo en los que nacieron en el sistema: en un migrado el contador
                  arranca en el corte y la cuenta no significa lo mismo. */}
              {(() => {
                if (!contratoDetalle.motor_v2 || contratoDetalle.es_migrado) return null;
                const exigidas = cajasExigidasHasta(contratoDetalle, hoyDate());
                const pagadas = contratoDetalle.cajas_pagadas ?? 0;
                const atras = exigidas - pagadas;
                if (atras < 1 || pagadas < 1) return null;
                return (
                  <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 9, background: "var(--soft2)", border: "1px solid var(--line)", fontSize: 11.5, color: "var(--muted2)", lineHeight: 1.5 }}>
                    📌 Lleva <strong>{pagadas}</strong> de <strong>{exigidas}</strong> cuotas corridas desde que arrancó:
                    va <strong>{atras}</strong> {atras === 1 ? "atrás" : "atrasos"}. Cada pago que hace tapa el hueco
                    anterior, así que puede estar pagando completo y aun así aparecer debiendo.
                  </div>
                );
              })()}
            </div>
          )}

          {/* Al día (nada exigible ahora): solo el próximo pago y su fecha */}
          {/* D-026: al día en sus semanas de más — la próxima y lo que le tocará. */}
          {cierreDet && totalDebeAhora === 0 && cierreDet.proximaFecha && (
            <div style={{ marginTop: 12, background: "var(--ok-soft)", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--ok-line)", fontSize: 13, color: "var(--ok-ink)" }}>
              ✓ Al día · Próxima {etiquetaSemanaDeMas({ ...cierreDet, semana: cierreDet.semana + 1 }, contratoDetalle.forma_pago).toLowerCase()}:
              {" "}<strong>{fmtFecha(cierreDet.proximaFecha)}</strong> · $ {fmt(Math.min(cierreDet.debeTotal, cierreDet.valorSemana))}
            </div>
          )}
          {!cierreDet && desg && totalDebeAhora === 0 && (desg.proximaFecha || (cubreHasta && cubreHasta >= hoyISO())) && (
            <div style={{ marginTop: 12, background: "var(--ok-soft)", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--ok-line)", fontSize: 13, color: "var(--ok-ink)" }}>
              ✓ Al día · Próximo pago: <strong>{fmtFecha(proximoPagoFecha)}</strong> · $ {fmt(desg.proximoMonto + acuerdoProximo)}
              {acuerdoProximo > 0 && <span style={{ fontSize: 12 }}> (cuota $ {fmt(desg.proximoMonto)} + convenio $ {fmt(acuerdoProximo)})</span>}
            </div>
          )}

          {cvActiva ? (
            /* Contrato con convenio: se muestra "al día con convenio" + próximo pago (cuota+conv),
               y el saldo del convenio como referencia — la deuda NO se suma como si fuera aparte. */
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
              {/* El "próximo pago" solo cuando está al día. Si está en gabela/mora, lo que debe
                  AHORA ya lo muestra el recuadro "Pendiente" — no se duplica con "próximo pago". */}
              {!cierreDet && contratoDetalle.estadoCartera === "al-dia" && (
                <div style={{ background: "var(--accent-soft2)", border: "1px solid var(--accent-line)", borderRadius: 10, padding: "8px 12px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent-ink)", textTransform: "uppercase" }}>
                    Próximo pago{contratoDetalle.forma_pago !== "Diario" ? ` — ${fmtFecha(proximoPagoFecha)}` : ""}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--accent-ink)", marginTop: 2 }}>$ {fmt(proximoPagoConv)}</div>
                  {acuerdoProximo > 0 && (
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 1 }}>cuota $ {fmt(semanaProxima)} + convenio $ {fmt(acuerdoProximo)}</div>
                  )}
                </div>
              )}
              <span style={{ background: "var(--warn-soft)", color: "var(--warn-ink)", borderRadius: 8, padding: "4px 10px", fontWeight: 700, alignSelf: "flex-start" }}>
                🤝 Convenio #{cvActiva.numero_convenio} · saldo $ {fmt(saldoConvenio)} · creado {fmtFecha(cvActiva.created_at.slice(0, 10))}
              </span>
            </div>
          ) : contratoDetalle.deudaContrato > 0 ? (
            <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap", fontSize: 13 }}>
              <span style={{ background: "var(--bad-soft)", color: "var(--bad-ink)", borderRadius: 8, padding: "4px 10px", fontWeight: 700 }}>
                + Deuda: $ {fmt(contratoDetalle.deudaContrato)}
              </span>
              {totalDebeAhora > cuotaPendiente && (
                <span style={{ background: "rgba(255,255,255,0.8)", borderRadius: 8, padding: "4px 10px", fontWeight: 700, fontSize: 14, color: "var(--bad-ink)", marginLeft: "auto" }}>
                  Total: $ {fmt(totalDebeAhora)}
                </span>
              )}
            </div>
          ) : null}

          {/* EL EXCEDENTE DE LA BASE (mig 156) — lo ÚNICO de la base que se puede usar: lo que dio
              POR ENCIMA de lo exigido. Los $308.000 y el ahorro NO se tocan. Va pegado al saldo a
              favor porque ahí es donde termina, y así se ve de dónde salió. */}
          {(() => {
            const dg = desglosarBase(contratoDetalle);
            const yaMovido = abonosBase
              .filter(a => a.contrato_id === contratoDetalle.id && a.tipo === "traslado_saldo")
              .reduce((acc, a) => acc + a.monto, 0);
            const disponible = Math.max(0, dg.excedente - yaMovido);
            if (dg.excedente <= 0) return null;
            return (
              <div style={{ marginTop: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--ok-ink)", textTransform: "uppercase" }}>Dio de más en la base</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--ok-ink)" }}>$ {fmt(disponible)}{yaMovido > 0 && <span style={{ fontSize: 12, fontWeight: 600 }}> · ya pasó $ {fmt(yaMovido)}</span>}</div>
                <div style={{ fontSize: 11.5, color: "var(--ok-ink)", marginTop: 3, lineHeight: 1.45 }}>
                  Entregó $ {fmt(dg.entregado)} y debía $ {fmt(dg.requerido)}. Su base de $ {fmt(dg.guardadoIntocable)} no se toca.
                </div>
                {puedeMoverExcedente && disponible > 0 && (
                  <button
                    onClick={() => { setExcedenteModal({ contratoId: contratoDetalle.id, clienteId: contratoDetalle.cliente_id, disponible, saldoActual: contratoDetalle.saldoAFavor ?? 0 }); setExcedenteMonto(String(disponible)); setExcedenteErr(null); }}
                    style={{ marginTop: 8, background: "var(--ok-ink)", color: "var(--on-ink)", border: "none", borderRadius: 9, padding: "7px 12px", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>
                    Pasar a saldo a favor
                  </button>
                )}
              </div>
            );
          })()}

          {(contratoDetalle.saldoAFavor ?? 0) > 0 && (
            // Recuadro explicado: en época de adaptación el funcionario tiene que entender qué es
            // esta plata y qué pasa al tocar "Aplicar" — sin eso, la salida natural es registrar
            // un pago nuevo "para cuadrar", que infla la caja con dinero ya contado.
            <div style={{ marginTop: 10, background: "var(--accent-soft2)", border: "1px solid var(--accent-line)", borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase" }}>Saldo a favor</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>$ {fmt(contratoDetalle.saldoAFavor ?? 0)}</div>
                </div>
                {puedeAplicarSaldo && (() => {
                  // Este botón mueve plata: candado anti-doble-clic (regla del proyecto) MÁS la
                  // espera al refresco. `yaAplicado` es cierto mientras la pantalla siga mostrando
                  // el mismo saldo que acabamos de aplicar — o sea, mientras el dato esté viejo.
                  const yaAplicado = saldoAplicado?.contratoId === contratoSeleccionadoId
                    && saldoAplicado.monto === (contratoDetalle.saldoAFavor ?? 0);
                  const bloqueado = procesando || yaAplicado;
                  return (
                    <button onClick={handleAplicarSaldo} disabled={bloqueado} style={{
                      background: "var(--accent)", color: "#0f172a", border: "none", borderRadius: 10,
                      padding: "9px 16px", fontWeight: 700, fontSize: 13,
                      cursor: bloqueado ? "default" : "pointer", opacity: bloqueado ? 0.6 : 1,
                    }}>
                      {procesando ? "Aplicando..." : yaAplicado ? "Aplicado ✓" : "Aplicar a lo que debe"}
                    </button>
                  );
                })()}
              </div>
              <div style={{ marginTop: 8, fontSize: 11.5, lineHeight: 1.5, color: "var(--accent-ink)" }}>
                Plata que el cliente <b>ya pagó</b> y quedó guardada a su favor (esa plata <b>ya está contada
                en la caja</b> del día en que la entregó).
                {puedeAplicarSaldo
                  ? <> Al tocar <b>«Aplicar a lo que debe»</b> se descuenta de su cuota o su deuda. <b>No cobres otra vez
                      ni registres un pago nuevo</b> — ese dinero ya entró.</>
                  : <> Para usarla hay que tocar «Aplicar». <b>No registres un pago nuevo</b> con este monto: ese dinero
                      ya entró y se contaría dos veces. Si no ves el botón, pídeselo a quien tenga el permiso.</>}
              </div>
              {/* De dónde viene. Importa distinguirlo: el de apertura NO pasó por ninguna caja del
                  sistema (es de las cuentas viejas), así que la frase de arriba no aplica a esa parte. */}
              {(contratoDetalle.saldo_favor_apertura ?? 0) > 0 && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed var(--accent-line)", fontSize: 11.5, lineHeight: 1.5, color: "var(--accent-ink)" }}>
                  De ese total, <b>$ {fmt(contratoDetalle.saldo_favor_apertura ?? 0)}</b> los traía <b>de antes de este
                  contrato</b> (de las cuentas viejas, o de la liquidación de su contrato anterior — el origen exacto
                  está en la auditoría del contrato). Esa parte nunca pasó por una caja de acá.
                </div>
              )}
            </div>
          )}
          {saldoExito && (
            <div style={{ marginTop: 6, padding: "8px 10px", background: "var(--ok-soft)", borderRadius: 8, color: "var(--ok-ink)", fontWeight: 700, fontSize: 12, lineHeight: 1.45 }}>
              ✅ Listo. Se usó el saldo del cliente para cubrir lo que debía. No entró dinero nuevo, así que la caja de hoy no cambia.
            </div>
          )}

          {/* El día de corte de la cartera (pedido del dueño, 22-ago): saber qué día se hizo el
              corte. Un solo renglón a propósito — así lo pidió.
              29-ago: muestra el corte DE ESTE CONTRATO, no el del grupo. RASTREADOR tiene dos
              tandas (28 el 6-jul, 7 el 29-ago) y a los nuevos les salía la fecha de julio.
              8-oct: un contrato HECHO EN LA APP no tiene corte — mostraba el del grupo y se leía como
              si lo hubieran migrado (BRYAN, IGJ80I: "6 jul" con la moto entregada el 11-sep). Ese
              dice cuándo se entregó la moto. */}
          {motoDetalle?.grupo && contratoDetalle && (
            <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px dashed var(--line)", fontSize: 11.5, color: "var(--muted)", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {contratoDetalle.es_migrado || !contratoDetalle.fecha_entrega
                ? <>Corte de la cartera <strong>{motoDetalle.grupo}</strong>: <strong>{fmtFecha(corteMigracionContrato(contratoDetalle, motoDetalle.grupo))}</strong></>
                : <>Contrato hecho en la app · entregada el <strong>{fmtFecha(contratoDetalle.fecha_entrega)}</strong></>}
            </div>
          )}
        </div>

        {/* Sección "Registrar pago" del detalle eliminada (decisión del usuario):
            el pago ahora se hace con el botón flotante "+" (abre la ventana Cobrar
            ya cargada con este contrato). */}

        {/* Tabs secundarias */}
        <div style={card}>
          <div style={{ display: "flex", gap: 4, marginBottom: 14, borderBottom: "2px solid var(--soft)", paddingBottom: 10, flexWrap: "wrap" }}>
            {(["gestiones", "deudas", "convenios", "historial"] as const).map(t => (
              <button
                key={t}
                onClick={() => setDetailTab(t)}
                style={{
                  background: detailTab === t ? "var(--text)" : "transparent",
                  color: detailTab === t ? "var(--card)" : "var(--muted)",
                  border: "none",
                  borderRadius: 8,
                  padding: "6px 12px",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                {t === "gestiones" ? "Gestiones" : t === "deudas" ? `Deudas${deudasContrato.length > 0 ? ` (${deudasContrato.length})` : ""}` : t === "convenios" ? "Convenio" : "Historial"}
              </button>
            ))}
          </div>

          {/* Tab Gestiones */}
          {detailTab === "gestiones" && (
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <select style={{ ...inputStyle, flex: 1, minWidth: 120 }} value={tipoGestion} onChange={e => setTipoGestion(e.target.value as TipoGestion)}>
                  <option value="llamada">Llamada</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="visita">Visita</option>
                  <option value="apagado_moto">Apagado de moto</option>
                  <option value="sirena">Sirena</option>
                  <option value="recuperacion">Recuperación</option>
                  <option value="otro">Otro</option>
                </select>
                <input style={{ ...inputStyle, flex: 2, minWidth: 160 }} value={resultadoGestion} onChange={e => setResultadoGestion(e.target.value)} placeholder="Resultado / nota..." />
              </div>
              {gestionError && <div style={{ color: "var(--bad-ink)", fontSize: 13, fontWeight: 600 }}>{gestionError}</div>}
              {gestionExito && <div style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "8px 12px", borderRadius: 10, fontSize: 13, fontWeight: 700 }}>Gestión registrada.</div>}
              <button onClick={handleRegistrarGestion} disabled={procesando} style={{ ...secondaryBtn, opacity: procesando ? 0.6 : 1 }}>{procesando ? "Registrando..." : "Registrar gestión"}</button>
              {gestionesContrato.length > 0 && (
                <div style={{ display: "grid", gap: 6, marginTop: 4 }}>
                  {gestionesContrato.map(g => (
                    <div key={g.id} style={{ padding: "8px 12px", background: "var(--soft2)", borderRadius: 10, border: "1px solid var(--line)", fontSize: 13 }}>
                      <span style={{ fontWeight: 700 }}>{g.tipo}</span>
                      {g.resultado && <span style={{ color: "var(--muted)" }}> — {g.resultado}</span>}
                      <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2 }}>{formatDate(g.fecha)}</div>
                    </div>
                  ))}
                </div>
              )}
              {gestionesContrato.length === 0 && <div style={{ color: "var(--muted)", fontSize: 14 }}>Sin gestiones registradas.</div>}
            </div>
          )}

          {/* Tab Deudas */}
          {detailTab === "deudas" && (
            <div style={{ display: "grid", gap: 10 }}>
              <DeudasConHistoria
                deudas={deudasContratoTodas}
                convenios={conveniosContrato}
                contratoIds={contratoSeleccionadoId ? [contratoSeleccionadoId] : []}
                isMobile={isMobile}
                puedeEditar={puedeCorregirDeuda}
                onEditar={abrirEdicionDeuda}
                editandoId={deudaEditandoId}
                textoVacio="Este contrato no tiene deudas registradas."
                renderEditor={d => {
                  const abonado = yaAbonado(d);
                  const pendienteSugerido = Math.max(Number(editMonto || 0) - abonado, 0);
                  return (
                  <div style={{ padding: 14, borderRadius: 12, background: "var(--soft2)", border: "1px solid var(--line)", display: "grid", gap: 10 }}>
                    <div>
                      <div style={labelStyle}>Concepto</div>
                      <select style={inputStyle} value={editConcepto} onChange={e => setEditConcepto(e.target.value as ConceptoDeuda)}>
                        <option value="daño_vehiculo">Daño al vehículo</option>
                        <option value="tarifa_atrasada">Tarifa atrasada</option>
                        <option value="prestamo_repuesto">Préstamo repuestos</option>
                        <option value="prestamo_eventualidad">Préstamo eventualidad</option>
                        <option value="fotomulta">Fotomulta</option>
                        <option value="multa_recoleccion">Multa recolección</option>
                        <option value="lavada">Lavada del vehículo</option>
                        <option value="migracion">Deuda de migración (sistema viejo)</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>
                    <div>
                      <div style={labelStyle}>Descripción</div>
                      <input style={inputStyle} value={editDescripcion} onChange={e => setEditDescripcion(e.target.value)} />
                    </div>
                    {abonado > 0 && (
                      <div style={{ background: "var(--ok-soft)", color: "var(--ok-ink)", borderRadius: 10, padding: "8px 12px", fontSize: 13, fontWeight: 600 }}>
                        El cliente ya abonó $ {fmt(abonado)} de esta deuda
                        <div style={{ fontSize: 12, fontWeight: 400 }}>Valía $ {fmt(d.monto)} y le faltan $ {fmt(d.monto_pendiente)}.</div>
                      </div>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <MoneyInput label="Monto original" value={editMonto} onChange={v => { setEditMonto(v); setAvisoAbonoPerdido(0); }} />
                      <MoneyInput label="Monto pendiente" value={editMontoPendiente} onChange={v => { setEditMontoPendiente(v); setAvisoAbonoPerdido(0); }} />
                    </div>
                    <div style={{ fontSize: 12, color: "var(--faint)" }}>Si el pendiente llega a $0, la deuda queda marcada como pagada automáticamente.</div>
                    {editDeudaError && <div style={{ color: "var(--bad-ink)", fontSize: 13, fontWeight: 600 }}>{editDeudaError}</div>}
                    {avisoAbonoPerdido > 0 ? (
                      <>
                        <div style={{ background: "var(--warn-soft)", color: "var(--warn-ink)", border: "1px solid var(--warn-line)", borderRadius: 10, padding: "8px 12px", fontSize: 13 }}>
                          <div style={{ fontWeight: 700 }}>⚠️ Con este cambio, $ {fmt(avisoAbonoPerdido)} de lo que el cliente ya abonó dejan de contar.</div>
                          <div style={{ fontSize: 12, marginTop: 4 }}>
                            Si fue un trato con el cliente, guarda igual. Si no, revisa el monto pendiente: con un valor de $ {fmt(Number(editMonto || 0))} y lo que ya abonó, le faltarían $ {fmt(pendienteSugerido)}.
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => setAvisoAbonoPerdido(0)} style={{ ...miniBtn("var(--soft)", "var(--muted2)"), flex: 1 }}>Corregir</button>
                          <button onClick={() => guardarEdicionDeuda(d, true)} disabled={guardandoEditDeuda} style={{ ...primaryBtn, flex: 1, opacity: guardandoEditDeuda ? 0.6 : 1 }}>
                            {guardandoEditDeuda ? "Guardando..." : "Guardar igual"}
                          </button>
                        </div>
                      </>
                    ) : (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => { setDeudaEditandoId(null); setAvisoAbonoPerdido(0); }} style={{ ...miniBtn("var(--soft)", "var(--muted2)"), flex: 1 }}>Cancelar</button>
                      <button onClick={() => handleEliminarDeuda(d.id, d)} disabled={guardandoEditDeuda} style={{ ...miniBtn("var(--bad-soft)", "var(--bad-ink)"), flex: 1, opacity: guardandoEditDeuda ? 0.6 : 1 }}>{eliminandoDeuda ? "Eliminando..." : "🗑️ Eliminar"}</button>
                      <button onClick={() => guardarEdicionDeuda(d)} disabled={guardandoEditDeuda} style={{ ...primaryBtn, flex: 1, opacity: guardandoEditDeuda ? 0.6 : 1 }}>
                        {guardandoEditDeuda && !eliminandoDeuda ? "Guardando..." : "Guardar"}
                      </button>
                    </div>
                    )}
                  </div>
                  );
                }}
              />
              {puedeRegistrarDeuda && (
                <div>
                  <button onClick={() => setMostrarFormDeuda(v => !v)} style={miniBtn("var(--soft)", "var(--muted2)")}>
                    {mostrarFormDeuda ? "Cancelar" : "+ Registrar deuda"}
                  </button>
                  {mostrarFormDeuda && (
                    <div style={{ background: "var(--soft2)", borderRadius: 12, padding: 14, marginTop: 10, display: "grid", gap: 10 }}>
                      <div>
                        <div style={labelStyle}>Concepto</div>
                        <select style={inputStyle} value={deudaConcepto} onChange={e => setDeudaConcepto(e.target.value as ConceptoDeuda)}>
                          <option value="daño_vehiculo">Daño al vehículo</option>
                          <option value="tarifa_atrasada">Tarifa atrasada</option>
                          <option value="prestamo_repuesto">Préstamo repuestos</option>
                          <option value="prestamo_eventualidad">Préstamo eventualidad</option>
                          <option value="fotomulta">Fotomulta</option>
                          {/* Faltaba acá aunque sí existía en el formulario de EDITAR: quien
                              necesitaba cargar a mano la multa de una recolección tenía que
                              disfrazarla de "Otro". */}
                          <option value="multa_recoleccion">Multa por recolección / inmovilización</option>
                          <option value="lavada">Lavada del vehículo</option>
                          <option value="migracion">Deuda de migración (sistema viejo)</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>
                      <div>
                        <div style={labelStyle}>Descripción</div>
                        <input style={inputStyle} value={deudaDescripcion} onChange={e => setDeudaDescripcion(e.target.value)} placeholder="Detalle del origen de la deuda..." />
                      </div>
                      <MoneyInput label="Monto" value={deudaMonto} onChange={setDeudaMonto} />
                      {deudaError && <div style={{ color: "var(--bad-ink)", fontSize: 13, fontWeight: 600 }}>{deudaError}</div>}
                      {deudaExito && <div style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "8px 12px", borderRadius: 10, fontSize: 13, fontWeight: 700 }}>Deuda registrada.</div>}
                      <button onClick={handleRegistrarDeuda} disabled={procesando} style={{ ...primaryBtn, opacity: procesando ? 0.6 : 1 }}>{procesando ? "Registrando..." : "Registrar deuda"}</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tab Convenios */}
          {detailTab === "convenios" && (
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>{totalConvenios}/3 convenios usados.</div>
              {/* La puerta es el permiso por persona (crear_convenio), no el rol: cubre ADMIN/AP
                  por default, SECRETARIA por default, y overrides tipo LUMAR (SUBADMIN). */}
              {!puedeCrearConvenio ? (
                <div style={{ color: "var(--muted)", fontSize: 14 }}>No tienes permiso para gestionar convenios — pídele al encargado.</div>
              ) : convenioActual ? (
                <div style={{ background: convenioRoto ? "var(--bad-soft)" : "var(--warn-soft2)", borderRadius: 12, padding: 14, border: `1px solid ${convenioRoto ? "var(--bad-line)" : "var(--warn-line)"}` }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: convenioRoto ? "var(--bad-ink)" : "var(--warn-ink)" }}>
                    Convenio #{convenioActual.numero_convenio} — {convenioRoto ? "INCUMPLIDO" : "Activo"}
                  </div>
                  {/* 17-sep-2026: el acuerdo vencido ya NO desaparece de la pantalla. Antes este
                      recuadro solo salía para los 'activo', así que al que incumplía se le borraba
                      la cuenta justo cuando había que perseguirlo. Ahora sale, en rojo, y dice que
                      se le sigue cobrando — porque a partir de hoy el motor sí se lo cobra. */}
                  {convenioRoto && (
                    <div style={{ fontSize: 12.5, color: "var(--bad-ink)", marginTop: 5, fontWeight: 600, lineHeight: 1.45 }}>
                      Se venció el {formatDate(convenioActual.fecha_limite)} sin terminar de pagarse.
                      <b> Se le sigue cobrando:</b> la plata que entre se aplica a este acuerdo igual que antes.
                    </div>
                  )}
                  <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>{convenioActual.concepto}</div>
                  <div style={{ fontSize: 12, color: "var(--warn-ink)", marginTop: 2, fontWeight: 600 }}>📅 Creado el {fmtFecha(convenioActual.created_at.slice(0, 10))}</div>
                  {/* Quién firmó: si lo firmó la acompañante hay que verlo sin abrir el papel. */}
                  {marcaDeFirma(convenioActual) && (
                    <div style={{ fontSize: 12, color: "var(--accent-ink)", marginTop: 4, fontWeight: 600 }}>✍️ {marcaDeFirma(convenioActual)}</div>
                  )}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                    {/* 🔴 "Deuda total" decía lo PACTADO el día que firmó — un número que nunca
                        baja. El dueño lo vio así: *"los convenios, con lo que van pagando, no se van
                        descontando, como que ya los pagó"*. El número no estaba malo: estaba mal
                        ETIQUETADO, y al lado no había ninguno que se moviera. Es el defecto de
                        LIBINTO otra vez (regla del dinero: cada cifra dice QUÉ pregunta responde).
                        Lo abonado ya se calculaba en este mismo archivo — solo faltaba mostrarlo. */}
                    <InfoBox label="Total del acuerdo" value={`$ ${fmt(convenioActual.deuda_total)}`} />
                    <InfoBox label="Cuota por período" value={`$ ${fmt(convenioActual.cuota_por_periodo)}`} highlight />
                    <InfoBox label="Ya abonó" value={`$ ${fmt(Math.min(sumaAbonadoConvenio(convenioActual.id), convenioActual.deuda_total))}`} />
                    <InfoBox label="Le falta" value={`$ ${fmt(Math.max(convenioActual.deuda_total - sumaAbonadoConvenio(convenioActual.id), 0))}`} highlight />
                    <InfoBox label="Cuotas" value={`${convenioActual.cuotas_pagadas} / ${convenioActual.numero_cuotas}`} />
                    <InfoBox label="Fecha límite" value={formatDate(convenioActual.fecha_limite)} />
                    {/* La fecha límite es la de la ÚLTIMA cuota — no le sirve al funcionario para
                        decirle al cliente cuándo vuelve a pagar. Esta sale de la misma función que
                        decide el cobro, así que no puede anunciar una fecha y cobrar en otra. */}
                    <InfoBox
                      label="Próxima cuota"
                      value={(() => {
                        const f = proximaCuotaConvenio(convenioActual, contratoDetalle, hoyDate());
                        if (f) return fmtFechaLarga(f);
                        // Sin próxima cuota porque ya se le exigió todo lo pactado: se dice, en vez
                        // de un guion. Lo que falte de esas cuotas está en «Le falta».
                        const exigido = faltaDelAcuerdo(convenioActual, contratoDetalle,
                          pagosDelContrato(contratoDetalle.id).filter(p => p.estado === "Confirmado"), hoyDate())?.toca ?? 0;
                        return exigido >= convenioActual.deuda_total ? "Ya vencieron todas" : "—";
                      })()}
                      highlight
                    />
                  </div>

                  {/* LA PARTITURA (mig 116): qué financia este convenio y qué va cubierto con
                      plata REAL. El tachado se deriva del mismo conteo del motor (plata entrada
                      al convenio desde la firma) — ninguna pantalla puede decir otra cosa. */}
                  {convenioActual.partitura?.length ? (() => {
                    const entrada = plataAlConvenio(
                      pagos.filter(p => p.contrato_id === convenioActual.contrato_id),
                      convenioActual.created_at,
                    );
                    const { renglones: tachado, sobrante } = amortizarPartitura(convenioActual.partitura, entrada);
                    return (
                      <div style={{ background: "var(--card)", borderRadius: 10, border: "1px solid var(--warn-line)", padding: 10, marginTop: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--warn-ink)", marginBottom: 6 }}>
                          Qué financia — y qué va pagado de verdad (van $ {fmt(entrada)})
                        </div>
                        <div style={{ display: "grid", gap: 4 }}>
                          {tachado.map((r, i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, minWidth: 0 }}>
                              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: r.cubierto ? "var(--ok-ink)" : "inherit", textDecoration: r.cubierto ? "line-through" : "none" }}>
                                {r.cubierto ? "✓ " : ""}{r.etiqueta}
                              </span>
                              <span style={{ fontWeight: 700, whiteSpace: "nowrap", color: r.cubierto ? "var(--ok-ink)" : r.pagado > 0 ? "var(--warn-ink)" : "var(--muted)" }}>
                                {r.cubierto ? "pagado" : r.pagado > 0 ? `$ ${fmt(r.pagado)} de $ ${fmt(r.monto)}` : `$ ${fmt(r.monto)}`}
                              </span>
                            </div>
                          ))}
                        </div>
                        {sobrante > 0 && (
                          <div style={{ fontSize: 12, color: "var(--bad-ink)", fontWeight: 700, marginTop: 6 }}>
                            ⚠️ Entraron $ {fmt(sobrante)} por encima de esta lista — revisar con el encargado.
                          </div>
                        )}
                      </div>
                    );
                  })() : (
                    <div style={{ background: "var(--warn-soft2)", border: "1px dashed var(--warn-line)", borderRadius: 10, padding: 10, marginTop: 12, fontSize: 13, color: "var(--warn-ink)", lineHeight: 1.5 }}>
                      Este convenio no tiene su <strong>lista de qué financia</strong> (es de los de antes).
                      Sin ella, el sistema no puede contar cada peso donde verdaderamente iba.
                    </div>
                  )}
                  {(profile?.role === "ADMIN" || profile?.role === "ADMIN_PRINCIPAL") && (
                    <button
                      onClick={() => setEditandoPartitura(true)}
                      style={{ ...secondaryBtn, width: "100%", marginTop: 8 }}
                    >
                      ✍️ {convenioActual.partitura?.length ? "Corregir la lista de qué financia" : "Escribir la lista (con el acuerdo firmado en la mano)"}
                    </button>
                  )}
                  {editandoPartitura && (
                    <ModalPartituraConvenio
                      convenio={convenioActual}
                      deudas={deudasParaPartitura}
                      valorCaja={contratoDetalle ? valorPeriodoReal(contratoDetalle) : 0}
                      guardando={guardandoPartitura}
                      onClose={() => setEditandoPartitura(false)}
                      onGuardar={async lista => {
                        if (guardandoPartitura) return;
                        setGuardandoPartitura(true);
                        try {
                          const r = await guardarPartitura(convenioActual, lista, profile?.id ?? "");
                          if (r.error) { alert("No se pudo guardar: " + r.error); return; }
                          setEditandoPartitura(false);
                        } finally {
                          setGuardandoPartitura(false);
                        }
                      }}
                    />
                  )}

                  {/* Antes, un cliente con convenio activo al que le llegaba una deuda nueva (una
                      multa de recolección, que se crea sola) no tenía dónde ponerla: no se puede
                      crear un segundo convenio, y borrar este para rehacerlo pierde sus abonos.
                      Ampliar respeta lo ya pagado y su cuota — solo extiende el plazo. */}
                  <button
                    onClick={() => setAmpliandoConvenio(convenioActual)}
                    style={{ ...primaryBtn, width: "100%", marginTop: 12 }}
                  >
                    ➕ Agregar deuda a este convenio
                  </button>
                </div>
              ) : totalConvenios >= 3 ? (
                <div style={{ color: "var(--bad-ink)", fontSize: 14, fontWeight: 600, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", borderRadius: 12, padding: "12px 14px", lineHeight: 1.5 }}>
                  Máximo de 3 convenios alcanzado. Si no puede pagar, la salida es la <strong>liquidación</strong> —
                  se inicia desde Contratos o desde Inmovilizaciones.
                </div>
              ) : deudasContrato.length === 0 && debe.cuota.falta <= 0 ? (
                // La puerta solo miraba `deudas` registradas: un cliente EN MORA de semanas pero
                // sin deudas sueltas no se podía convenir (reporte del dueño, 25-ago). Las semanas
                // atrasadas también se financian — el convenio existe justo para eso.
                <div style={{ color: "var(--muted)", fontSize: 14 }}>No hay nada que convenir: las semanas están al día y no tiene deudas registradas.</div>
              ) : (
                <div>
                  <button
                    onClick={() => {
                      // EL PRE-PASO: si la moto estuvo (o está) guardada y nadie decidió qué pasa
                      // con ese tiempo, se pregunta ANTES — así el convenio nace con la cifra
                      // real. Cancelar el pre-paso NO abre el convenio: no se puede saltar.
                      const pend = contratoDetalle
                        ? tiempoGuardadoPendiente(recepciones, acuerdos, contratoDetalle.id, contratoDetalle.moto_id, hoyISO(), [...tramosDePrestamos(prestamos, contratoDetalle.id), ...tramoDeRetencion(motoDetalle)])
                        : null;
                      if (pend && pend.dias > 0) { setPreResolverConv(true); return; }
                      setMostrarFormConvenio(true);
                    }}
                    style={miniBtn("var(--accent-soft2)", "var(--accent-ink)")}
                  >
                    + Crear convenio
                  </button>
                  {preResolverConv && contratoDetalle && (() => {
                    const pend = tiempoGuardadoPendiente(recepciones, acuerdos, contratoDetalle.id, contratoDetalle.moto_id, hoyISO(), [...tramosDePrestamos(prestamos, contratoDetalle.id), ...tramoDeRetencion(motoDetalle)]);
                    if (!pend) { setPreResolverConv(false); return null; }
                    return (
                      <ModalResolverTiempoFueraServicio
                        contrato={contratoDetalle as never}
                        clienteNombre={clienteDetalle?.nombre ?? ""}
                        motoPlaca={motoDetalle?.placa ?? "Sin placa"}
                        motivo={pend.sigueGuardada ? "Moto guardada en la empresa" : "Tiempo guardado sin resolver"}
                        fechaEntrada={pend.desde}
                        fechaSalida={pend.hasta}
                        onClose={() => setPreResolverConv(false)}
                        onResuelto={() => { setPreResolverConv(false); setMostrarFormConvenio(true); }}
                      />
                    );
                  })()}
                  {/* Cartera tenía su PROPIO formulario de convenio escrito acá adentro: se veía y se
                      comportaba distinto del de las otras tres puertas (Inmovilizaciones, Cobro Diario y
                      el wizard), y además se saltaba el tope de cuotas. Ahora las cuatro usan el mismo
                      componente. Decisión del dueño, 31-jul: "un convenio es un convenio". */}
                  {/* SIN `metaFija` a propósito: el modal carga las deudas registradas y suma las
                      semanas atrasadas APARTE, con su selector (que se auto-marca en las vencidas).
                      Pasarle una meta que ya incluyera las semanas las cobraba DOS VECES — lo cazó
                      el dueño el 25-ago: "sugerido $199.500 + 1 semana $199.500 = $399.000" por una
                      sola semana. Lo advertía el propio comentario del modal (línea ~246). */}
                  {mostrarFormConvenio && contratoDetalle && (
                    <ModalConvenio
                      contratoId={contratoDetalle.id}
                      clienteNombre={clienteDetalle?.nombre ?? ""}
                      onClose={() => setMostrarFormConvenio(false)}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tab Historial */}
          {detailTab === "historial" && (
            <div style={{ display: "grid", gap: 8 }}>
              {/* El libro completo vive en la ficha del cliente (9-oct): aquí solo los últimos 10 pagos. */}
              {clienteDetalle && onNavigate && (
                <button onClick={() => onNavigate("ficha_cliente", `${clienteDetalle.id}|pagos`)}
                  style={{ ...secondaryBtn, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 44, fontSize: 13 }}>
                  <CalendarDays size={16} aria-hidden="true" /> Ver semana por semana
                </button>
              )}
              {pagosContrato.length === 0 ? (
                <div style={{ color: "var(--muted)", fontSize: 14 }}>Sin pagos registrados.</div>
              ) : pagosContrato.map(p => {
                // Desglose de a dónde se aplicó el pago. Cuota + Deuda + Convenio + Saldo a
                // favor suman el valor total; el Ahorro es la parte de la cuota que es ahorro
                // del cliente (va DENTRO de la cuota, no se suma aparte).
                // Se leen las columnas nuevas; si están en 0 (pago viejo) se usa el jsonb
                // legacy `aplicado` ({semana, deuda, convenio, saldo, ahorro}) como respaldo.
                const leg = p.aplicado ?? ({} as Partial<Aplicado>);
                const cuota = (p.aplicado_tarifa ?? 0) || (leg.semana ?? 0);
                const deudaAp = (p.aplicado_deuda ?? 0) || (leg.deuda ?? 0);
                const convAp = (p.aplicado_convenio ?? 0) || (leg.convenio ?? 0);
                const saldoAp = (p.aplicado_saldo_favor ?? 0) || (leg.saldo ?? 0);
                // Ahorro: NO usar || — con la regla tarifa-primero, $0 es un valor real
                // (abono parcial sin ahorro), no "sin registrar"; el || caía al jsonb
                // legacy y mostraba la cifra proporcional vieja ($13.333) ya recalculada.
                const ahorroAp = p.aplicado_ahorro ?? leg.ahorro ?? 0;
                const prorrAp = p.aplicado_prorrateo ?? 0;
                const baseAp = p.aplicado_base_inicial ?? 0;
                // La MULTA no es un renglón aparte: es el pedazo de `aplicado_deuda` que fue a
                // multas (el motor la guarda como least(aplicado_deuda, multas_pendientes)).
                // Mostrarla suelta contaría la misma plata dos veces — por eso acompaña a la deuda.
                const multaAp = p.aplicado_multa ?? 0;
                // La LAVADA igual (mig 123): pedazo de `aplicado_deuda`, se cobra justo detrás de la multa.
                const lavadaAp = p.aplicado_lavada ?? 0;
                // El orden es el MISMO en que el motor reparte cada peso: días rodados → cuota →
                // deuda → convenio → base → saldo a favor. Así el funcionario ve la regla, no solo
                // el resultado. Faltaban prorrateo, multa y base inicial: un pago que iba entero a
                // los días rodados salía diciendo "sin desglose (pago antiguo)" — falso, y dejaba
                // invisible el ahorro que llevaba adentro.
                // EL RASTRO (23-sep-2026, pedido del dueño): de dónde salió la plata y qué quedó.
                // `uso` = este movimiento gastó saldo · `genero` = este pago dejó saldo guardado.
                const uso = rastroSaldo.usos[p.id];
                const genero = rastroSaldo.generadores[p.id];
                const partes: string[] = [];
                if (prorrAp > 0) partes.push(`Días rodados $${fmt(prorrAp)}`);
                if (cuota > 0) partes.push(`Cuota $${fmt(cuota)}`);
                if (deudaAp > 0) {
                  const dentro = [
                    multaAp > 0 ? `multa $${fmt(multaAp)}` : null,
                    lavadaAp > 0 ? `lavada $${fmt(lavadaAp)}` : null,
                  ].filter(Boolean);
                  partes.push(`Deuda $${fmt(deudaAp)}` + (dentro.length ? ` · de eso ${dentro.join(" y ")}` : ""));
                }
                if (convAp > 0) partes.push(`Convenio $${fmt(convAp)}`);
                if (baseAp > 0) partes.push(`Base inicial $${fmt(baseAp)}`);
                if (saldoAp > 0) partes.push(`Saldo a favor $${fmt(saldoAp)}`);
                return (
                <div key={p.id} style={{ padding: "10px 12px", borderRadius: 12, background: "var(--soft2)", border: "1px solid var(--line)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      {/* 🔴 Cuando un movimiento de saldo cubre MENOS de lo que se mandó a aplicar,
                          el número grande solo decía el monto mandado y los pesos que volvieron a
                          guardarse no aparecían en ninguna parte (caso LUIS IEW57I: "$59.000" con
                          "Convenio $50.000" abajo y $9.000 sin explicar). Ahora dice las dos. */}
                      {uso && uso.seUso !== uso.seMando ? (
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          $ {fmt(uso.seUso)}{" "}
                          <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>de $ {fmt(uso.seMando)}</span>
                        </div>
                      ) : (
                        <div style={{ fontWeight: 700, fontSize: 14 }}>$ {fmt(p.valor)}</div>
                      )}
                      {/* Los movimientos INTERNOS no son plata que entró: mostrar "Efectivo" ahí
                          hacía que aplicar un saldo se viera idéntico a un pago nuevo (caso RMB51H,
                          31-jul: el dueño creyó que se había contado dos veces). No entran a la caja. */}
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        {fmtFechaLarga(p.fecha)} · {esPagoDeCaja(p) ? p.metodo : "No entró dinero"}
                      </div>
                      {/* Avisos en palabras simples (época de adaptación): el funcionario debe entender
                          de un vistazo por qué ve dos renglones del mismo monto y cuál de los dos es
                          plata de verdad. Antes decía "Efectivo" en ambos y parecía cobro doble. */}
                      {p.tipo_registro === "adelanto_base" && (
                        <div style={{ marginTop: 5, fontSize: 11, lineHeight: 1.45, color: "var(--accent-ink)", background: "var(--accent-soft2)", border: "1px solid var(--accent-line)", borderRadius: 10, padding: "6px 9px" }}>
                          <b>🎫 Primera semana adelantada.</b> No es plata de hoy: se pagó con la base inicial
                          cuando se le entregó la moto. Por eso no aparece en la caja.
                        </div>
                      )}
                      {p.tipo_registro === "saldo_favor" && (
                        <div style={{ marginTop: 5, fontSize: 11, lineHeight: 1.45, color: "var(--accent-ink)", background: "var(--accent-soft2)", border: "1px solid var(--accent-line)", borderRadius: 10, padding: "6px 9px" }}>
                          <b>🔄 No es un pago nuevo.</b> Aquí se usó la plata que el cliente <b>ya había abonado antes</b>{" "}
                          (su saldo a favor). <b>No entró dinero hoy</b>, por eso no suma en la caja del día.
                          {/* DE DÓNDE SALIÓ. Sin esto el movimiento queda en el aire: el funcionario
                              ve "se usó saldo" y no puede rastrear de qué pago del cliente vino. */}
                          {uso && uso.vieneDe.length > 0 && (
                            <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid var(--accent-line)" }}>
                              <b>Viene de:</b>{" "}
                              {uso.vieneDe.length === 1
                                ? (uso.vieneDe[0].fecha
                                    ? <>su pago de <b>$ {fmt(uso.vieneDe[0].valorPago)}</b> del {fmtFecha(uso.vieneDe[0].fecha)}.</>
                                    : <>el saldo que ya traía <b>de antes de este sistema</b>.</>)
                                : uso.vieneDe.map((o, i) => (
                                    <span key={i}>
                                      {i > 0 ? " · " : ""}<b>$ {fmt(o.monto)}</b> de {o.fecha ? `su pago del ${fmtFecha(o.fecha)}` : "lo que traía de antes"}
                                    </span>
                                  ))}
                            </div>
                          )}
                        </div>
                      )}
                      {/* HACIA ADELANTE: este pago dejó plata guardada — qué pasó después con ella. */}
                      {genero && genero.guardo > 0 && (
                        <div style={{ marginTop: 5, fontSize: 11, lineHeight: 1.45, color: "var(--warn-ink)", background: "var(--warn-soft)", border: "1px solid var(--warn-line)", borderRadius: 10, padding: "6px 9px" }}>
                          <b>💡 De este pago quedaron $ {fmt(genero.guardo)} guardados</b> como saldo a favor.{" "}
                          {genero.usos.length === 0
                            ? <>El cliente sí pagó y el dinero está contado en la caja, pero en esa fecha no había
                               cuota que cobrarle. Siguen a su favor hasta que alguien toque <b>«Aplicar a lo que debe»</b>.</>
                            : <>
                                Se usaron {genero.usos.map((u, i) => (
                                  <span key={i}>{i > 0 ? " y " : ""}<b>$ {fmt(u.monto)}</b> el {fmtFecha(u.fecha)}</span>
                                ))}.
                                {genero.sigueGuardado > 0
                                  ? <> Todavía quedan <b>$ {fmt(genero.sigueGuardado)}</b> de este pago.</>
                                  : <> Ya no queda nada de este pago.</>}
                              </>}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <PagoBadge estado={p.estado} />
                      {p.estado === "Pendiente" && puedeConfirmarPago && (
                        <>
                          <button onClick={() => confirmarPago(p.id)} style={miniBtn("var(--ok-soft)", "var(--ok-ink)")}>Confirmar</button>
                          <button onClick={() => rechazarPago(p.id)} style={miniBtn("var(--bad-soft)", "var(--bad-ink)")}>Rechazar</button>
                        </>
                      )}
                    </div>
                  </div>
                  {p.estado !== "Rechazado" && (partes.length > 0 || ahorroAp > 0) && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed var(--line2)", fontSize: 11, color: "var(--accent-ink)", fontWeight: 600, display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
                      <span style={{ color: "var(--faint)" }}>{uso ? "Se usó en:" : "Se aplicó a:"}</span>
                      {partes.length > 0 ? partes.map((t, i) => <span key={i} style={{ background: "var(--accent-soft)", borderRadius: 999, padding: "2px 8px" }}>→ {t}</span>) : <span style={{ color: "var(--faint)" }}>sin desglose (pago antiguo)</span>}
                      {/* El ahorro NO es una parte más: sale de adentro de la cuota o de los días
                          rodados (los dos únicos baldes que lo generan). Decía "de la cuota", que
                          era falso cuando venía del prorrateo. */}
                      {ahorroAp > 0 && <span style={{ color: "var(--faint)", fontWeight: 400 }}>(de eso, ${fmt(ahorroAp)} es ahorro suyo)</span>}
                    </div>
                  )}
                  {/* QUÉ SEMANA CUBRIÓ, con fechas (24-sep). Antes el pago decía "Cuota $202.000"
                      y el cliente no sabía qué semana le tapó. */}
                  {(() => {
                    const cub = cubrimiento.porPago[p.id];
                    if (!cub || cub.semanas.length === 0) return null;
                    const conFecha = cub.semanas.filter(s => s.desde);
                    if (conFecha.length === 0) return null;
                    const parcial = cub.semanas.length === 1 && !cub.semanas[0].completa;
                    return (
                      <div style={{ marginTop: 6, fontSize: 11, color: "var(--faint)", lineHeight: 1.5 }}>
                        {parcial ? "Abonó a la semana " : cub.semanas.length > 1 ? "Cubre las semanas " : "Cubre la semana "}
                        {conFecha.map((s, i) => (
                          <span key={s.numero}>
                            {i > 0 ? (i === conFecha.length - 1 ? " y " : ", ") : ""}
                            <b style={{ color: "var(--muted)", fontWeight: 600 }}>{fraseDeFechas(s.desde, s.hasta)}</b>
                            {!s.completa && conFecha.length > 1 ? " (parcial)" : ""}
                          </span>
                        ))}
                        {conFecha.length < cub.semanas.length && <span> (y semanas anteriores al sistema)</span>}
                      </div>
                    );
                  })()}
                  {/* Y QUÉ QUEDÓ. Las dos cifras que faltaban: lo que el motor no pudo colocar y
                      volvió a la bolsa, y con cuánto quedó el cliente después del movimiento. */}
                  {uso && (
                    <div style={{ marginTop: 6, fontSize: 11, display: "grid", gap: 3 }}>
                      {uso.volvioAGuardarse > 0 && (
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <span style={{ color: "var(--faint)", minWidth: 0 }}>Volvió a quedar guardado</span>
                          <span style={{ fontWeight: 700 }}>$ {fmt(uso.volvioAGuardarse)}</span>
                        </div>
                      )}
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <span style={{ color: "var(--faint)", minWidth: 0 }}>Saldo a favor después de esto</span>
                        <span style={{ fontWeight: 700, color: "var(--accent-ink)" }}>$ {fmt(uso.quedaDespues)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );})}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Lista de contratos para un tab ────────────────────────────────────────
  function ListaContratos({ lista }: { lista: typeof resumenContratos }) {
    if (lista.length === 0) {
      return <div style={{ color: "var(--muted)", fontSize: 14, padding: "12px 0" }}>Sin contratos en esta categoría.</div>;
    }
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {lista.map(c => {
          const cliente = clientes.find(cl => cl.id === c.cliente_id);
          const moto = motos.find(m => m.id === c.moto_id);
          const seleccionado = c.id === contratoSeleccionadoId;
          const paso = protocoloDe(c);

          const enProrrateoLista = estaEnProrrateo(c, c.sinPagosNunca ?? true);
          // Fuente única (ledger + convenio + deuda) — misma cifra que el detalle y Panel Hoy.
          const pendiente = calcularPendienteContrato(c);
          const faltaConvenio = !empalmePendiente(c) && c.es_migrado && c.deudaContrato > 0 && !c.convenioACobrar;

          // Monto = héroe: color por estado (prorrateo=próximo pago en cyan, deuda en rojo, al día en verde)
          const montoColor = pendiente > 0 ? (enProrrateoLista ? "var(--accent)" : "var(--bad-ink)") : "var(--ok-ink)";
          // El retenido se ve distinto a simple vista: su riel es gris y lleva 🔒. No está en mora
          // ni al día — está fuera de la calle, y su badge de cartera no significa nada útil.
          const rielColor = c.suspendido ? "var(--muted3)"
            : c.estadoCartera === "mora" ? "var(--bad)" : c.estadoCartera === "gabela" ? "var(--warn2)" : "var(--ok2)";

          return (
            <ItemLista
              key={c.id}
              placa={moto?.placa}
              grupo={moto?.grupo}
              titulo={cliente?.nombre || "Sin cliente"}
              subtitulo={<>
                {c.suspendido && <span style={{ color: "var(--muted2)", fontWeight: 700 }}>🔒 Moto retenida · </span>}
                {c.forma_pago === "Diario" ? "Diario" : `Paga ${formatDiaPago(c)}`}
                {/* "Xd en mora" = desde el día que le tocaba pagar su ciclo y no lo completó. NO es
                    "días sin pagar" (desde su último abono), que es lo que decía antes y confundía. */}
                {!c.suspendido && c.estadoCartera === "mora" && c.diasMora > 0 && (
                  <span style={{ color: "var(--bad-ink)", fontWeight: 600 }}> · {c.diasMora}d en mora</span>
                )}
                {!c.suspendido && c.estadoCartera === "gabela" && (
                  <span style={{ color: "var(--warn-ink)", fontWeight: 600 }}> · día de gracia</span>
                )}
              </>}
              right={<>
                <div style={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: montoColor, whiteSpace: "nowrap", lineHeight: 1.1 }}>
                  {pendiente > 0 ? `$${fmt(pendiente)}` : "✓ Al día"}
                </div>
                {/* Naranja, no gris: la retenida va al final de la lista y hay que poder ubicarla de
                    un vistazo (pedido del dueño, 9-sep-2026). Naranja y no rojo ni amarillo, que ya
                    significan mora y gabela. El candado y la palabra siguen ahí: el color no es lo
                    único que lo dice. */}
                {c.suspendido
                  ? <span style={{ fontSize: 10, fontWeight: 700, color: "var(--orange-ink)", background: "var(--orange-soft)", borderRadius: 999, padding: "2px 8px" }}>🔒 Retenida</span>
                  : <EstadoBadge estado={c.estadoCartera} />}
              </>}
              rielColor={rielColor}
              seleccionado={seleccionado}
              onClick={() => setContratoSeleccionadoId(c.id)}
              marca={etiquetaPrestada(c.id, prestamos, motos)}
              extra={
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    {enProrrateoLista && pendiente > 0 && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--accent-ink)" }}>Próximo pago</span>
                    )}
                    {paso && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: paso.color, background: paso.bg, borderRadius: 8, padding: "2px 8px" }}>
                        P{paso.paso}: {paso.label}
                      </span>
                    )}
                    {c.pendientesCount > 0 && (
                      <span style={{ fontSize: 11, color: "var(--warn-ink)" }}>{c.pendientesCount} pend.</span>
                    )}
                    {empalmePendiente(c) && <Badge tone="warn">⚠️ Empalme</Badge>}
                    {faltaConvenio && <Badge tone="accent">📝 Falta convenio</Badge>}
                    {pendiente > 0 && (c.saldoAFavor ?? 0) > 0 && <Badge tone="ok">💰 $ {fmt(c.saldoAFavor ?? 0)} a favor sin usar</Badge>}
                  </div>
                  <Btn
                    variant="primary"
                    size="sm"
                    onClick={e => {
                      e.stopPropagation();
                      setModalContratoId(c.id);
                      setModalBusqueda(etiquetaContrato(c));
                      setModalListaAbierta(false);
                      setModalPago(true);
                    }}
                    style={{ flexShrink: 0 }}
                  >
                    💰 Pagar
                  </Btn>
                </div>
              }
            />
          );
        })}
      </div>
    );
  }

  // ── KPI cards ─────────────────────────────────────────────────────────────
  // Cada KPI lleva a Contratos con el filtro puesto (o a Historial)
  function irAContratos(filtro: FiltroContratos) { setActiveTab("contratos"); setFiltroContratos(filtro); setContratoSeleccionadoId(null); }
  // El recaudo va TAPADO: el cliente ve la pantalla del funcionario y la plata del día no es
  // asunto suyo. Un toque lo muestra y a los 5 segundos se tapa solo (ver MontoOculto).
  const kpis: { label: string; value: React.ReactNode; sub?: React.ReactNode; color: string; bg: string; onClick: () => void }[] = [
    { label: "Pagan hoy", value: totalPaganHoy, color: "var(--accent)", bg: "var(--accent-soft2)", onClick: () => irAContratos("pagan-hoy") },
    {
      label: "Recaudado hoy",
      value: <MontoOculto valor={recaudadoHoyTotal} />,
      sub: <>Semana: <MontoOculto valor={recaudadoSemanaTotal} /></>,
      color: "var(--ok-ink)", bg: "var(--ok-soft)",
      onClick: () => { if (puedeHistorial) { setActiveTab("historial"); setContratoSeleccionadoId(null); } },
    },
    { label: "En gabela", value: enGabela.length, color: "var(--warn-ink)", bg: "var(--warn-soft)", onClick: () => irAContratos("gabela") },
    { label: "En mora", value: enMora.length, color: "var(--bad-ink)", bg: "var(--bad-soft)", onClick: () => irAContratos("mora") },
  ];

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: "contratos", label: "🌎 Todos", count: resumenVista.length },
    { key: "hoy", label: "📋 Para hacer hoy", count: totalTareasHoy },
    { key: "dinero", label: isMobile ? "⏳ Confirmar" : "⏳ Por confirmar", count: pagosPendientes.length },
    ...(puedeHistorial ? [{ key: "historial" as TabKey, label: "🧾 Historial" }] : []),
  ];

  const FILTROS_CONTRATOS: { key: FiltroContratos; label: string; count: number }[] = [
    { key: "todos", label: "Todos", count: resumenVista.length },
    { key: "mora", label: "🔴 Mora", count: enMora.length },
    { key: "gabela", label: "🟡 Gabela", count: enGabela.length },
    { key: "al-dia", label: "🟢 Al día", count: alDia.length },
    { key: "pagan-hoy", label: "🔵 Pagan hoy", count: totalPaganHoy },
    { key: "convenio", label: "🤝 Convenio", count: conConvenio.length },
    { key: "retenidos", label: "🔒 Retenidos", count: retenidos.length },
    { key: "empalme", label: "⚠️ Empalme", count: conEmpalme.length },
  ];

  return (
    <div style={isMobile && contratoSeleccionadoId ? { padding: "0 0 80px" } : undefined}>
      {/* En móvil con un contrato abierto → solo el detalle. El FAB "+" y los modales
          (más abajo) quedan SIEMPRE montados para poder cobrar desde el detalle. */}
      {isMobile && contratoSeleccionadoId ? PanelDetalle() : (
      <>
      {/* Header — oculto en móvil (el header de la app ya dice "Cartera & Cobros") */}
      {!isMobile && (
        <>
          <h2 style={{ fontSize: 24, margin: 0, fontWeight: 700 }}>Cartera</h2>
          <p style={{ marginTop: 6, color: "var(--muted)", margin: "6px 0 0" }}>
            Control de cobros, deudas, convenios y gestiones de mora.
          </p>
        </>
      )}

      {avisoCargaPagos}

      {/* Filtro por supervisor (D-118): una sola barra. Sin filtro es neutra; con filtro se pinta del
          morado del chip 👤 del detalle y dice siempre de quién es la cartera que se está viendo, para
          que nadie lea «En mora 12» como si fuera toda la empresa. El <select> va invisible encima
          del texto: al tocar se abre la lista propia del celular. Elegir: solo ADMIN_PRINCIPAL y
          ADMIN; quien llega filtrado desde Reportes ve la franja y la puede quitar. */}
      {(puedeElegirSupervisor || filtroCobradorContratos) && (
        <div style={{
          position: "relative", display: "flex", alignItems: "center", gap: 8,
          marginTop: isMobile ? 2 : 16, maxWidth: isMobile ? undefined : 440,
          minHeight: 40, padding: filtroCobradorContratos ? "4px 4px 4px 12px" : "0 12px",
          borderRadius: 12, boxSizing: "border-box",
          background: filtroCobradorContratos ? "var(--indigo-soft)" : "var(--card)",
          color: filtroCobradorContratos ? "var(--indigo-ink)" : "var(--text)",
          boxShadow: "0 2px 10px rgba(15,23,42,0.06)",
        }}>
          <span aria-hidden="true" style={{ fontSize: 14, flexShrink: 0 }}>👤</span>
          {filtroCobradorContratos ? (
            <div style={{ flex: 1, minWidth: 0, lineHeight: 1.3, textAlign: "left" }}>
              <div style={{ fontSize: 11 }}>Viendo la cartera de</div>
              {/* Si el nombre no cabe se recorta él; la cuenta de contratos se ve siempre. */}
              <div style={{ display: "flex", gap: 4, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>
                <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{nombreDelFiltro(filtroCobradorContratos, nombreSubadmin)}</span>
                <span style={{ flexShrink: 0 }}>· {resumenVista.length} {resumenVista.length === 1 ? "contrato" : "contratos"}</span>
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Supervisor</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Todos</span>
            </div>
          )}
          {puedeElegirSupervisor && (
            <span aria-hidden="true" style={{ fontSize: 12, flexShrink: 0, color: filtroCobradorContratos ? "var(--indigo-ink)" : "var(--muted)" }}>▾</span>
          )}
          {puedeElegirSupervisor && (
            <select
              aria-label="Ver la cartera de un supervisor"
              value={filtroCobradorContratos ?? ""}
              onChange={e => { setFiltroCobradorContratos(e.target.value || null); setContratoSeleccionadoId(null); }}
              style={{
                position: "absolute", top: 0, left: 0, height: "100%",
                width: filtroCobradorContratos ? "calc(100% - 44px)" : "100%",
                opacity: 0, cursor: "pointer", fontSize: 16, border: "none", margin: 0,
              }}
            >
              <option value="">Todos los supervisores ({resumenContratos.length})</option>
              {opcionesDeSupervisor.map(o => (
                <option key={o.id} value={o.id}>{o.nombre} ({o.cuenta})</option>
              ))}
            </select>
          )}
          {filtroCobradorContratos && (
            <button
              onClick={() => { setFiltroCobradorContratos(null); setContratoSeleccionadoId(null); }}
              aria-label="Quitar el filtro de supervisor"
              style={{
                width: 36, height: 36, flexShrink: 0, borderRadius: 10, border: "none", cursor: "pointer",
                background: "var(--card)", color: "var(--indigo-ink)", fontSize: 14, fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >✕</button>
          )}
        </div>
      )}

      {/* KPI cards — 2x2 grid compacto: etiqueta + número en la misma línea, riel de color */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: (puedeElegirSupervisor || filtroCobradorContratos) ? 6 : (isMobile ? 2 : 16) }}>
        {kpis.map(k => (
          <button
            key={k.label}
            onClick={k.onClick}
            style={{
              background: "var(--card)",
              border: "none",
              borderLeft: `4px solid ${k.color}`,
              borderRadius: 12,
              padding: "7px 11px",
              cursor: "pointer",
              boxShadow: "0 2px 10px rgba(15,23,42,0.06)",
              textAlign: "left",
            }}
          >
            {/* El grupo hace que el monto y su "Semana" se muestren y se tapen con UN solo toque,
                en vez de ser dos botones sueltos. En los KPI sin montos tapados no hace nada. */}
            <GrupoMontoOculto>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, color: "var(--muted)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{k.label}</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: k.color, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{k.value}</span>
              </div>
              {k.sub && (
                <div style={{ fontSize: 10, color: k.color, opacity: 0.8, marginTop: 1, textAlign: "right" }}>{k.sub}</div>
              )}
            </GrupoMontoOculto>
          </button>
        ))}
      </div>

      {/* Tab bar — mismo Chip que los filtros (todo del mismo tamaño) */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: isMobile ? 6 : 20, paddingBottom: 2 }}>
        {tabs.map(t => (
          <Chip
            key={t.key}
            activo={activeTab === t.key}
            count={t.count}
            onClick={() => { setActiveTab(t.key); setContratoSeleccionadoId(null); }}
          >
            {t.label}
          </Chip>
        ))}
      </div>

      {/* Panel HOY — mismo diseño que Contratos */}
      {activeTab === "hoy" && (() => {
        type TareasDef = readonly { tipo: TipoGestion; label: string; action: (c: typeof resumenContratos[number]) => void; bg: string; color: string }[];
        const GRUPOS_HOY: { key: FiltroHoy; emoji: string; titulo: string; color: string; bg: string; lista: typeof resumenContratos; tareas: TareasDef }[] = [
          { key: "recoleccion", emoji: "🚚", titulo: "Recolección", color: "var(--bad-ink2)", bg: "var(--bad-soft)", lista: panelHoy.recoleccion,
            tareas: [
              { tipo: "mensaje_recordatorio" as TipoGestion, label: "Mensaje", action: tareaMensaje, bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
              { tipo: "llamada" as TipoGestion, label: "Llamar", action: tareaLlamar, bg: "var(--accent-soft)", color: "var(--accent)" },
              { tipo: "sirena" as TipoGestion, label: "Sirena", action: tareaSirena, bg: "var(--warn-soft)", color: "var(--warn-ink)" },
              // Recolectar la moto = acción sensible (permiso por persona, default ADMIN+SUBADMIN)
              ...(puedeRecolectar ? [{ tipo: "recoleccion" as TipoGestion, label: "Recolección", action: tareaRecoleccion, bg: "var(--bad-soft)", color: "var(--bad-ink)" }] : []),
            ] },
          { key: "mora", emoji: "🔴", titulo: "Mora", color: "var(--bad-ink)", bg: "var(--bad-soft)", lista: panelHoy.mora,
            tareas: [
              { tipo: "mensaje_recordatorio" as TipoGestion, label: "Mensaje", action: tareaMensaje, bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
              { tipo: "llamada" as TipoGestion, label: "Llamar", action: tareaLlamar, bg: "var(--accent-soft)", color: "var(--accent)" },
              { tipo: "sirena" as TipoGestion, label: "Sirena", action: tareaSirena, bg: "var(--warn-soft)", color: "var(--warn-ink)" },
            ] },
          { key: "gabela", emoji: "🟡", titulo: "Gabela", color: "var(--warn-ink)", bg: "var(--warn-soft)", lista: panelHoy.gabela,
            tareas: [
              { tipo: "mensaje_recordatorio" as TipoGestion, label: "Mensaje", action: tareaMensaje, bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
              { tipo: "llamada" as TipoGestion, label: "Llamar", action: tareaLlamar, bg: "var(--accent-soft)", color: "var(--accent)" },
              { tipo: "sirena" as TipoGestion, label: "Sirena", action: tareaSirena, bg: "var(--warn-soft)", color: "var(--warn-ink)" },
            ] },
          { key: "pagan-hoy", emoji: "🔵", titulo: "Pagan hoy", color: "var(--accent)", bg: "var(--accent-soft2)", lista: panelHoy.paganHoy,
            tareas: [
              { tipo: "mensaje_recordatorio" as TipoGestion, label: "Mensaje", action: tareaMensaje, bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
              { tipo: "llamada" as TipoGestion, label: "Llamar", action: tareaLlamar, bg: "var(--accent-soft)", color: "var(--accent)" },
            ] },
        ];

        // Lista activa según filtro + búsqueda
        const grupoActivo = filtroHoy === "todos"
          ? { tareas: GRUPOS_HOY[1].tareas as TareasDef, lista: [...panelHoy.recoleccion, ...panelHoy.mora, ...panelHoy.gabela, ...panelHoy.paganHoy], color: "var(--text)", bg: "var(--soft)" }
          : GRUPOS_HOY.find(g => g.key === filtroHoy) ?? GRUPOS_HOY[1];

        const qHoy = busquedaHoy.toLowerCase();
        const listaHoy = grupoActivo.lista.filter(c => {
          if (!qHoy) return true;
          const cliente = clientes.find(cl => cl.id === c.cliente_id);
          return (cliente?.nombre ?? "").toLowerCase().includes(qHoy) || contratoTienePlaca(c, motos, prestamos, qHoy);
        });

        // Pendientes primero (I): los que tienen alguna tarea sin hacer van arriba
        const listaOrdenada = [...listaHoy].sort((a, b) => {
          const tareasDe = (c: typeof resumenContratos[number]) => {
            const g = GRUPOS_HOY.find(gr => gr.lista.some(x => x.id === c.id));
            return g ? g.tareas : [];
          };
          const aHecha = tareasDe(a).every(t => gestionHechaHoy(a.id, t.tipo));
          const bHecha = tareasDe(b).every(t => gestionHechaHoy(b.id, t.tipo));
          if (aHecha && !bHecha) return 1;
          if (!aHecha && bHecha) return -1;
          // (II) entre los que siguen pendientes, el que más días lleva en mora va primero.
          return b.diasMora - a.diasMora;
        });

        const CHIPS_HOY: { key: FiltroHoy; label: string; count: number }[] = [
          { key: "todos", label: "Todos", count: totalTareasHoy },
          { key: "recoleccion", label: "🚚 Recolec.", count: panelHoy.recoleccion.length },
          { key: "mora", label: "🔴 Mora", count: panelHoy.mora.length },
          { key: "gabela", label: "🟡 Gabela", count: panelHoy.gabela.length },
          { key: "pagan-hoy", label: "🔵 Pagan hoy", count: panelHoy.paganHoy.length },
        ];

        // Visitas domiciliarias pendientes (prospectos "Listo para visita"). Para el SUBADMIN,
        // solo las asignadas a él. Antes solo se veían en Clientes → fácil de olvidar para el cobrador.
        // Con un supervisor elegido (D-118), las suyas; con «Sin supervisor», las que no tienen a nadie.
        const visitasPendientes = clientes.filter(c => c.estado === "Listo para visita" && (!esSubadmin || c.visita_asignada_a === profile?.id)
          && (!filtroCobradorContratos || (filtroCobradorContratos === SIN_SUPERVISOR ? !c.visita_asignada_a : c.visita_asignada_a === filtroCobradorContratos)));

        return (
          <div style={{ marginTop: isMobile ? 8 : 20 }}>
            {/* Chips de filtro — igual que Contratos */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {CHIPS_HOY.map(ch => (
                <Chip key={ch.key} activo={filtroHoy === ch.key} count={ch.count} onClick={() => setFiltroHoy(ch.key)}>
                  {ch.label}
                </Chip>
              ))}
            </div>

            {/* Resumen campo */}
            {puedeCobroCampo && misCobrosCampoHoy.count > 0 && (
              <div style={{ marginTop: 12, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", borderRadius: 12, padding: "10px 14px" }}>
                <div style={{ fontSize: 13, color: "var(--ok-ink)", fontWeight: 700 }}>💵 Recogiste hoy: ${fmt(misCobrosCampoHoy.total)} en {misCobrosCampoHoy.count} cobro(s)</div>
                {misCobrosCampoHoy.pendienteEntregar > 0 && (
                  <div style={{ fontSize: 12, color: "var(--warn-ink)", marginTop: 2 }}>Pendiente entregar a caja: <strong>${fmt(misCobrosCampoHoy.pendienteEntregar)}</strong></div>
                )}
              </div>
            )}

            {/* Visitas domiciliarias pendientes — antes solo se veían en Clientes */}
            {visitasPendientes.length > 0 && (
              <div onClick={() => onNavigate?.("clientes", "Listo para visita")}
                style={{ marginTop: 12, background: "var(--accent-soft)", border: "1px solid var(--accent-line)", borderRadius: 12, padding: "10px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div style={{ fontSize: 13, color: "var(--accent-ink)", fontWeight: 700 }}>📋 Tienes {visitasPendientes.length} visita{visitasPendientes.length !== 1 ? "s" : ""} domiciliaria{visitasPendientes.length !== 1 ? "s" : ""} pendiente{visitasPendientes.length !== 1 ? "s" : ""}</div>
                <span style={{ fontSize: 12, color: "var(--accent-ink)", fontWeight: 700 }}>Ir a visitas →</span>
              </div>
            )}

            {/* Buscador — igual que Contratos */}
            <div style={{ marginTop: isMobile ? 8 : 12 }}>
              <input
                value={busquedaHoy}
                onChange={e => setBusquedaHoy(e.target.value)}
                placeholder="Buscar cliente o placa..."
                style={{ ...inputStyle, background: "var(--card)" }}
              />
            </div>

            {/* El botón de enviar a todos se quitó el 17-nov (D-092): el dueño lo había pedido el 11-nov
                («que lo hagan manualmente») y ZALA rechazaba todo lo masivo. Los cobros van uno por uno. */}

            {/* Lista en recuadro con scroll — igual que Contratos */}
            {totalTareasHoy === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 16px", color: "var(--faint)" }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>🎉</div>
                <div style={{ fontWeight: 700, color: "var(--ok-ink)" }}>No tienes tareas pendientes hoy</div>
              </div>
            ) : (
              <div style={{ marginTop: 12, background: "var(--card)", borderRadius: 16, padding: 10, boxShadow: "0 4px 16px rgba(15,23,42,0.06)", maxHeight: isMobile ? "58vh" : "64vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                {listaOrdenada.length === 0 ? (
                  <div style={{ color: "var(--muted)", fontSize: 14, padding: "12px 0" }}>Sin resultados.</div>
                ) : listaOrdenada.map(c => {
                  const cliente = clientes.find(cl => cl.id === c.cliente_id);
                  const moto = motos.find(m => m.id === c.moto_id);
                  const grupoC = GRUPOS_HOY.find(g => g.lista.some(x => x.id === c.id));
                  const tareasDe = grupoC ? grupoC.tareas : [];
                  const todasHechas = tareasDe.length > 0 && tareasDe.every(t => gestionHechaHoy(c.id, t.tipo));
                  const borderColor = grupoC ? grupoC.color : "var(--line)";

                  // Monto que debe pagar — fuente ÚNICA. Antes esta tarjeta rearmaba la cuenta a
                  // mano y sumaba la cuota del acuerdo COMPLETA, por eso podía decir "$100.000" y
                  // "Al día" en el mismo renglón (caso LIBINTO).
                  const dd = desgloseDebe(c);
                  const debePagar = dd.totalFalta;

                  return (
                    <div
                      key={c.id}
                      style={{
                        padding: "9px 12px",
                        borderRadius: 14,
                        border: todasHechas ? "1px solid var(--line)" : `1px solid ${borderColor}44`,
                        borderLeft: `4px solid ${todasHechas ? "var(--line2)" : borderColor}`,
                        background: todasHechas ? "var(--soft2)" : "var(--card)",
                        opacity: todasHechas ? 0.6 : 1,
                        display: "flex", flexDirection: "column", gap: 7,
                        animation: "mgEntra .3s var(--ease) both",
                      }}
                    >
                      {/* Fila superior: nombre + badge — clic va al detalle */}
                      <div
                        onClick={() => setContratoSeleccionadoId(c.id)}
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, cursor: "pointer" }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, textTransform: "uppercase", color: "var(--text)" }}>
                            {cliente?.nombre ?? "Sin cliente"}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                            {moto && <><Placa placa={moto.placa} grupo={moto.grupo} size="sm" /><span> · </span></>}
                            {c.estadoCartera === "mora" && c.diasMora > 0
                              ? <span style={{ color: "var(--bad-ink)", fontWeight: 700 }}>{c.diasMora}d en mora</span>
                              : c.estadoCartera === "gabela"
                              ? <span style={{ color: "var(--warn-ink)", fontWeight: 700 }}>día de gracia</span>
                              : <span>{c.forma_pago === "Diario" ? "Diario" : `Paga ${formatDiaPago(c)}`}</span>
                            }
                          </div>
                          {etiquetaPrestada(c.id, prestamos, motos) && <div style={{ marginTop: 4 }}>{etiquetaPrestada(c.id, prestamos, motos)}</div>}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                          <EstadoBadge estado={c.estadoCartera} />
                          {empalmePendiente(c) && (
                            <span style={{ background: "var(--warn-soft)", color: "var(--warn-ink)", borderRadius: 999, padding: "3px 8px", fontSize: 10, fontWeight: 700 }}>⚠️ Empalme</span>
                          )}
                        </div>
                      </div>

                      {/* Fila inferior: monto + botones de tarea */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <div style={{ minWidth: 0 }}>
                          {todasHechas ? (
                            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ok-ink)", background: "var(--ok-soft)", borderRadius: 8, padding: "2px 8px" }}>✓ Listo</span>
                          ) : debePagar > 0 ? (
                            <>
                              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--muted)" }}>Debe pagar</div>
                              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.4, fontVariantNumeric: "tabular-nums", color: "var(--bad)", lineHeight: 1.15 }}>$ {fmt(debePagar)}</div>
                              <div style={{ fontSize: 11, color: "var(--muted)" }}>
                                {dd.cierre
                                  ? `${etiquetaSemanaDeMas(dd.cierre, c.forma_pago).toLowerCase()} · debe $${fmt(dd.cierre.debeTotal)}`
                                  : <>cuota ${fmt(dd.cuota.falta)}{(dd.acuerdo?.falta ?? 0) > 0 ? ` + conv. $${fmt(dd.acuerdo!.falta)}` : ""}{dd.deudas.falta > 0 ? ` + deuda $${fmt(dd.deudas.falta)}` : ""}</>}
                              </div>
                              {/* Pagos anotados en desorden caen a saldo a favor y el cliente sale debiendo
                                  con la plata en la empresa (MLH39H, 30-oct). Se avisa; se aplica a mano. */}
                              {(c.saldoAFavor ?? 0) > 0 && (
                                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--ok-ink)", marginTop: 2 }}>
                                  💰 $ {fmt(c.saldoAFavor ?? 0)} a favor sin usar
                                </div>
                              )}
                            </>
                          ) : (
                            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ok-ink)", background: "var(--ok-soft)", borderRadius: 8, padding: "2px 8px" }}>{c.convenioACobrar ? "● Al día · convenio" : "● Al día"}</span>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {tareasDe.map(t => {
                            const hecha = gestionHechaHoy(c.id, t.tipo);
                            const previos = t.tipo === "recoleccion" ? pasosPreviosRecoleccion(c.id) : null;
                            const bloqueadoProtocolo = !!previos && !previos.completo;
                            const recolectando = t.tipo === "recoleccion" && recolectandoId === c.id;
                            const bloqueado = recolectando || bloqueadoProtocolo;
                            return (
                              <button
                                key={t.tipo}
                                onClick={() => t.action(c)}
                                disabled={bloqueado}
                                title={bloqueadoProtocolo ? `Falta intentar: ${previos!.faltan.join(", ")}` : undefined}
                                style={{ ...(hecha ? miniBtn("var(--ok-soft)", "var(--ok-ink)") : miniBtn(t.bg, t.color)), opacity: bloqueado ? 0.5 : 1 }}
                              >
                                {recolectando ? "Recolectando..." : bloqueadoProtocolo ? "🔒 Recolección" : hecha ? `✓ ${t.label}` : t.label}
                              </button>
                            );
                          })}
                          {puedeCobroCampo && (
                            <button onClick={() => abrirCobroCampo(c.id)} style={miniBtn("var(--ok-soft)", "var(--ok-ink)")}>💵 Cobrar</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Por confirmar — separado en Transferencias y Efectivo de campo */}
      {activeTab === "dinero" && (() => {
        function coincideBusqueda(p: typeof pagosPendientes[number], q: string) {
          if (!q.trim()) return true;
          const contrato = contratos.find(c => c.id === p.contrato_id);
          const cliente = contrato ? clientes.find(cl => cl.id === contrato.cliente_id) : null;
          const qq = q.toLowerCase();
          return (cliente?.nombre ?? "").toLowerCase().includes(qq) || (!!contrato && contratoTienePlaca(contrato, motos, prestamos, qq));
        }

        const transferencias = pagosPendientes
          .filter(p => p.tipo_registro !== "campo")
          .filter(p => coincideBusqueda(p, busquedaTransferencias));

        const efectivoCampo = pagosPendientes
          .filter(p => p.tipo_registro === "campo")
          .filter(p => coincideBusqueda(p, busquedaCampoConfirmar))
          .filter(p => {
            if (filtroCampoConfirmar === "por-entregar") return !p.entregado_caja;
            if (filtroCampoConfirmar === "entregado") return !!p.entregado_caja;
            return true;
          });

        function renderPagoCard(p: typeof pagosPendientes[number]) {
          const contrato = contratos.find(c => c.id === p.contrato_id);
          const cliente = contrato ? clientes.find(cl => cl.id === contrato.cliente_id) : null;
          const moto = contrato ? motos.find(m => m.id === contrato.moto_id) : null;
          const esCampo = p.tipo_registro === "campo";
          return (
            <div key={p.id} style={{ border: "1px solid var(--warn-line)", background: "var(--warn-soft2)", borderRadius: 14, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, textTransform: "uppercase", fontSize: 15 }}>{cliente?.nombre || "Sin cliente"}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {moto && <Placa placa={moto.placa} grupo={moto.grupo} size="sm" />}
                    <span>{fmtFechaLarga(p.fecha)}{p.folio ? ` · ${p.folio}` : ""}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                    <span style={{ padding: "3px 10px", borderRadius: 999, background: "var(--accent-soft3)", color: "var(--accent-ink)", fontSize: 11, fontWeight: 700 }}>
                      {esCampo ? "💵 Cobro en campo" : "🏦 Transferencia"}
                    </span>
                    <span style={{ padding: "3px 10px", borderRadius: 999, background: "var(--soft)", color: "var(--text)", fontSize: 11, fontWeight: 700 }}>
                      $ {fmt(p.valor)}
                    </span>
                    {/* La referencia es lo que se cruza contra el extracto: quien confirma
                        tiene que verla, y saber si otro pago ya la usó. */}
                    {p.referencia && (() => {
                      const dup = pagos.some(o => o.id !== p.id && o.estado !== "Rechazado" && o.referencia
                        && normalizarRef(o.referencia) === normalizarRef(p.referencia!));
                      return (
                        <span style={{
                          padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                          background: dup ? "var(--bad-soft)" : "var(--soft)", color: dup ? "var(--bad-ink)" : "var(--text)",
                        }}>
                          {dup ? "⚠️ Ref. YA USADA: " : "Ref. "}{p.referencia}
                        </span>
                      );
                    })()}
                    {esCampo && (
                      <span style={{ padding: "3px 10px", borderRadius: 999, background: p.entregado_caja ? "var(--ok-soft)" : "var(--warn-soft)", color: p.entregado_caja ? "var(--ok-ink)" : "var(--warn-ink)", fontSize: 11, fontWeight: 700 }}>
                        {p.entregado_caja ? "Entregado a secretaria" : "En poder del admin"}
                      </span>
                    )}
                  </div>
                </div>
                {/* Foto comprobante */}
                {p.comprobante_url && (
                  <img
                    src={p.comprobante_url}
                    onClick={() => setFotoAmpliada(p.comprobante_url)}
                    style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 10, cursor: "pointer", border: "1px solid var(--line)" }}
                  />
                )}
              </div>

              {/* Acciones */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                {esCampo && !p.entregado_caja && puedeCobroCampo && (
                  <button onClick={() => marcarEntregadoCaja(p.id)} style={miniBtn("var(--accent-soft3)", "var(--accent-ink)")}>📤 Entregué a secretaria</button>
                )}

                {/* Confirmar: abre recibo al confirmar — solo staff de oficina */}
                {(!esCampo || p.entregado_caja) && puedeConfirmarPago && (
                  <button
                    onClick={async () => {
                      const { error: errConf, cancelado } = await confirmarPago(p.id);
                      if (!errConf && !cancelado) {
                        // `p` es el pago de ANTES de confirmar: para el motor v2 trae ceros, porque
                        // la base reparte justo al confirmar. Se relee para que el recibo diga lo
                        // que quedó guardado y no lo que había antes.
                        const rep = (await leerReparto(p.id)).reparto ?? repartoDelPago(p);
                        const contrato = contratos.find(c => c.id === p.contrato_id);
                        const cliente = contrato ? clientes.find(cl => cl.id === contrato.cliente_id) : null;
                        const moto = contrato ? motos.find(m => m.id === contrato.moto_id) : null;
                        const contratoResumen = resumenContratos.find(c => c.id === p.contrato_id);
                        const pendienteDespues = contratoResumen ? calcularPendienteContrato(contratoResumen) : 0;
                        const convenioACobrar = contratoResumen?.convenioACobrar ?? null;
                        setReciboData({
                          contratoId: p.contrato_id,
                          folio: p.folio ?? "—",
                          fecha: p.fecha,
                          clienteNombre: cliente?.nombre ?? "",
                          clienteTel: cliente?.telefono ?? "",
                          clienteWhatsapp: cliente?.whatsapp ?? "",
                          placa: moto?.placa ?? "",
                          grupo: moto?.grupo ?? "",
                          valor: p.valor,
                          metodo: p.metodo,
                          estado: "Confirmado",
                          debiaTotal: pendienteDespues + p.valor,
                          aplicadoTarifa: rep.tarifa,
                          aplicadoDeuda: rep.deuda,
                          aplicadoConvenio: rep.convenio,
                          aplicadoSaldoFavor: rep.saldo,
                          pendienteDespues,
                          convenioAbonado: convenioACobrar ? rep.convenio : null,
                          convenioRestante: convenioACobrar ? Math.max(convenioACobrar.deuda_total - sumaAbonadoConvenio(convenioACobrar.id), 0) : null,
                        });
                      }
                    }}
                    style={miniBtn("var(--ok)", "var(--card)")}
                  >
                    ✓ Confirmar recibido
                  </button>
                )}
                {puedeConfirmarPago && (
                  <button onClick={() => rechazarPago(p.id)} style={miniBtn("var(--bad-soft)", "var(--bad-ink)")}>✕ Rechazar</button>
                )}
              </div>
            </div>
          );
        }

        return (
          <div style={{ marginTop: 12, display: "flex", flexDirection: isMobile ? "column" : "row", gap: 16, alignItems: "flex-start" }}>
            {/* Transferencias — según el permiso "confirmar transferencia" (rol = techo),
                no por rol quemado: así el override por persona también aplica aquí. */}
            {puedeConfirmarPago && (
              <div style={{ ...card, flex: 1, minWidth: 0, width: isMobile ? "100%" : undefined }}>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>🏦 Transferencias por confirmar</div>
                <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 10 }}>Comprobantes de transferencia esperando verificación.</div>
                <input
                  style={{ ...inputStyle, marginBottom: 10, fontSize: 13 }}
                  placeholder="Buscar cliente o placa..."
                  value={busquedaTransferencias}
                  onChange={e => setBusquedaTransferencias(e.target.value)}
                />
                {transferencias.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "24px 16px", color: "var(--faint)" }}>
                    <div style={{ fontSize: 28, marginBottom: 6 }}>✅</div>
                    Sin transferencias pendientes.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: isMobile ? "40vh" : "60vh", overflowY: "auto", paddingRight: 2 }}>
                    {transferencias.map(renderPagoCard)}
                  </div>
                )}
              </div>
            )}

            <div style={{ ...card, flex: 1, minWidth: 0, width: isMobile ? "100%" : undefined }}>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>💵 Efectivo de campo por confirmar</div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 10 }}>Cobros recuperados en campo por ADMIN/SUBADMIN, esperando entrega y confirmación.</div>
              <input
                style={{ ...inputStyle, marginBottom: 10, fontSize: 13 }}
                placeholder="Buscar cliente o placa..."
                value={busquedaCampoConfirmar}
                onChange={e => setBusquedaCampoConfirmar(e.target.value)}
              />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                {([
                  { key: "todos" as const, label: "Todos" },
                  { key: "por-entregar" as const, label: "Por entregar" },
                  { key: "entregado" as const, label: "Entregado, falta confirmar" },
                ]).map(f => (
                  <Chip key={f.key} activo={filtroCampoConfirmar === f.key} onClick={() => setFiltroCampoConfirmar(f.key)}>
                    {f.label}
                  </Chip>
                ))}
              </div>
              {efectivoCampo.length === 0 ? (
                <div style={{ textAlign: "center", padding: "24px 16px", color: "var(--faint)" }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>✅</div>
                  Sin cobros de campo pendientes.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: isMobile ? "40vh" : "60vh", overflowY: "auto", paddingRight: 2 }}>
                  {efectivoCampo.map(renderPagoCard)}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Visor de foto del comprobante */}
      {fotoAmpliada && (
        <div onClick={() => setFotoAmpliada(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 90, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <ImgPrivada src={fotoAmpliada} style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 12 }} />
        </div>
      )}

      {/* Historial tab — full width */}
      {activeTab === "historial" && puedeHistorial && (
        <div style={{ ...card, marginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 18 }}>Historial general de pagos</h3>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(["todos", "Pendiente", "Confirmado", "Rechazado"] as const).map(f => (
                <Chip key={f} activo={filtroPagos === f} onClick={() => setFiltroPagos(f)}>
                  {f === "todos" ? "Todos" : f}
                </Chip>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <input
              value={busquedaHistorial}
              onChange={e => setBusquedaHistorial(e.target.value)}
              placeholder="Buscar cliente, cédula o placa..."
              style={{ ...inputStyle, background: "var(--card)" }}
            />
          </div>
          <div style={{ display: "grid", gap: 10, maxHeight: isMobile ? "58vh" : "64vh", overflowY: "auto", paddingRight: 2 }}>
            {pagosFiltrados.length === 0 && <div style={{ color: "var(--muted)", fontSize: 14 }}>Sin pagos registrados.</div>}
            {pagosFiltrados.map(p => {
              const contrato = contratos.find(c => c.id === p.contrato_id);
              const cliente = contrato ? clientes.find(cl => cl.id === contrato.cliente_id) : null;
              const moto = contrato ? motos.find(m => m.id === contrato.moto_id) : null;
              return (
                <div key={p.id} style={{ padding: "12px 14px", borderRadius: 14, background: p.estado === "Pendiente" ? "var(--warn-soft2)" : "var(--soft2)", border: p.estado === "Pendiente" ? "1px solid var(--warn-line)" : "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexWrap: "wrap" }}>
                      {moto && <Placa placa={moto.placa} grupo={moto.grupo} size="sm" />}
                      <span style={{ fontWeight: 700, fontSize: 14, textTransform: "uppercase" }}>{cliente?.nombre || "Sin cliente"}</span>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>
                      {fmtFechaLarga(p.fecha)} · {p.metodo} · $ {fmt(p.valor)}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}>
                      Cuota ${fmt(p.aplicado_tarifa ?? 0)}
                      {(p.aplicado_deuda ?? 0) > 0 && ` · Deuda $${fmt(p.aplicado_deuda ?? 0)}`}
                      {(p.aplicado_convenio ?? 0) > 0 && ` · Convenio $${fmt(p.aplicado_convenio ?? 0)}`}
                      {(p.aplicado_saldo_favor ?? 0) > 0 && ` · Saldo a favor $${fmt(p.aplicado_saldo_favor ?? 0)}`}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <PagoBadge estado={p.estado} />
                    {p.estado === "Pendiente" && puedeConfirmarPago && (
                      <>
                        <button onClick={() => confirmarPago(p.id)} style={miniBtn("var(--ok-soft)", "var(--ok-ink)")}>Confirmar</button>
                        <button onClick={() => rechazarPago(p.id)} style={miniBtn("var(--bad-soft)", "var(--bad-ink)")}>Rechazar</button>
                      </>
                    )}
                    {p.estado === "Confirmado" && (
                      <button
                        onClick={() => {
                          const contratoResumen = resumenContratos.find(c => c.id === p.contrato_id);
                          const pendienteDespues = contratoResumen ? calcularPendienteContrato(contratoResumen) : 0;
                          const convenioACobrar = contratoResumen?.convenioACobrar ?? null;
                          setReciboData({
                            contratoId: p.contrato_id,
                            folio: p.folio ?? "—",
                            fecha: p.fecha,
                            clienteNombre: cliente?.nombre ?? "",
                            clienteTel: cliente?.telefono ?? "",
                            clienteWhatsapp: cliente?.whatsapp ?? "",
                            placa: moto?.placa ?? "",
                            grupo: moto?.grupo ?? "",
                            valor: p.valor,
                            metodo: p.metodo,
                            estado: "Confirmado",
                            debiaTotal: pendienteDespues + p.valor,
                            aplicadoTarifa: repartoDelPago(p).tarifa,
                            aplicadoDeuda: repartoDelPago(p).deuda,
                            aplicadoConvenio: repartoDelPago(p).convenio,
                            aplicadoSaldoFavor: repartoDelPago(p).saldo,
                            pendienteDespues,
                            convenioAbonado: convenioACobrar ? repartoDelPago(p).convenio : null,
                            convenioRestante: convenioACobrar ? Math.max(convenioACobrar.deuda_total - sumaAbonadoConvenio(convenioACobrar.id), 0) : null,
                          });
                        }}
                        style={miniBtn("var(--ok-soft)", "var(--ok-ink)")}
                      >
                        🧾 Recibo
                      </button>
                    )}
                    {puedeEliminarPago && (
                      <button
                        onClick={() => handleEliminarPago(p)}
                        disabled={eliminandoPagoId === p.id}
                        style={{ ...miniBtn("var(--bad-soft)", "var(--bad-ink)"), opacity: eliminandoPagoId === p.id ? 0.6 : 1 }}
                      >
                        {eliminandoPagoId === p.id ? "Eliminando..." : "🗑️ Eliminar"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal flotante — Cobro en campo */}
      {modalCampoAbierto && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 60 }}
          onClick={cerrarModalCampo}
        >
          <div style={{ background: "var(--card)", borderRadius: 16, padding: 24, width: "100%", maxWidth: 460, maxHeight: "calc(100dvh - 120px)", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text)" }}>💵 Cobro en campo</h3>
              <button onClick={cerrarModalCampo} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--faint)" }}>✕</button>
            </div>

            <div style={{ ...card, marginBottom: 14, background: "var(--warn-soft2)", border: "1px solid var(--warn-line)", padding: "10px 14px" }}>
              <div style={{ fontSize: 13, color: "var(--warn-ink)", fontWeight: 600 }}>
                Recuperas efectivo en campo → queda pendiente → la secretaria lo confirma.
              </div>
            </div>

            {campoContratoId === null ? (
              <div>
                <input
                  style={{ ...inputStyle, marginBottom: 12 }}
                  placeholder="Buscar cliente o placa..."
                  value={campoBusqueda}
                  autoFocus
                  onChange={e => setCampoBusqueda(e.target.value)}
                />
                <div style={{ marginBottom: 10, fontSize: 13, color: "var(--muted)" }}>Selecciona el contrato. Los de <strong>mora/gabela</strong> aparecen primero.</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: "50vh", overflowY: "auto", paddingRight: 2 }}>
                  {(() => {
                    const orden = (e: EstadoCartera) => e === "mora" ? 0 : e === "gabela" ? 1 : 2;
                    const q = campoBusqueda.toLowerCase();
                    const lista = [...resumenContratos]
                      .filter(r => {
                        if (!q) return true;
                        const cliente = clientes.find(cl => cl.id === r.cliente_id);
                        return (cliente?.nombre ?? "").toLowerCase().includes(q) || contratoTienePlaca(r, motos, prestamos, q);
                      })
                      .sort((a, b) => orden(a.estadoCartera) - orden(b.estadoCartera));
                    if (lista.length === 0) return <div style={{ color: "var(--muted)", fontSize: 14, textAlign: "center", padding: "16px 0" }}>No tienes contratos asignados disponibles para cobrar.</div>;
                    return lista.map(r => {
                      const cliente = clientes.find(cl => cl.id === r.cliente_id);
                      const moto = motos.find(m => m.id === r.moto_id);
                      return (
                        <div
                          key={r.id}
                          onClick={() => abrirCobroCampo(r.id)}
                          style={{ padding: "10px 12px", borderRadius: 12, cursor: "pointer", border: "1px solid var(--line)", background: "var(--soft2)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14, textTransform: "uppercase" }}>{cliente?.nombre || "Sin cliente"}</div>
                            {moto && <div style={{ marginTop: 3 }}><Placa placa={moto.placa} grupo={moto.grupo} size="sm" /></div>}
                            {etiquetaPrestada(r.id, prestamos, motos) && <div style={{ marginTop: 4 }}>{etiquetaPrestada(r.id, prestamos, motos)}</div>}
                          </div>
                          <EstadoBadge estado={r.estadoCartera} />
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            ) : (
              <div>
                {(() => {
                  const r = resumenContratos.find(x => x.id === campoContratoId);
                  const cliente = r ? clientes.find(cl => cl.id === r.cliente_id) : null;
                  const moto = r ? motos.find(m => m.id === r.moto_id) : null;
                  // Referencia: cuánto debe pagar
                  const enProrrateoRef = !!r && estaEnProrrateo(r, r.sinPagosNunca ?? true);
                  const cuotaPact = r ? (r.forma_pago === "Diario"
                    ? calcularCuotaDia(r.tarifa_diaria ?? 27000, esDomingo, r.tarifa_domingo)
                    : enProrrateoRef ? calcularProrrateoInicial(r) : valorPeriodoReal(r)) : 0;
                  const pagadoP = r ? (r.forma_pago === "Diario" ? (r.recaudadoHoy ?? 0) : (r.pagadoEnPeriodoActual ?? 0)) : 0;
                  const cuotaPend = r
                    ? (r.motor_v2 && r.forma_pago !== "Diario" ? huecoCuotasHoy(r, hoyDate()) : Math.max(cuotaPact - pagadoP, 0))
                    : 0;
                  const debeTotal = r ? desgloseDebe(r).totalFalta : 0;
                  return (
                    <div style={{ display: "grid", gap: 12 }}>
                      <div style={{ padding: "10px 14px", background: "var(--soft2)", borderRadius: 12, border: "1px solid var(--line)" }}>
                        <div style={{ fontWeight: 700, textTransform: "uppercase" }}>{cliente?.nombre || "Sin cliente"}</div>
                        {moto && <div style={{ marginTop: 3 }}><Placa placa={moto.placa} grupo={moto.grupo} size="sm" /></div>}
                      </div>

                      {/* Referencia: cuánto debe pagar */}
                      <div style={{ background: "var(--accent-soft2)", border: "1px solid var(--accent-line)", borderRadius: 10, padding: "10px 14px" }}>
                        <div style={{ fontSize: 11, color: "var(--accent-ink)", textTransform: "uppercase", fontWeight: 700 }}>Debe pagar (referencia)</div>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent)" }}>$ {fmt(debeTotal)}</div>
                        <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                          Cuota período: ${fmt(cuotaPend)}{(r?.deudaContrato ?? 0) > 0 ? ` · Deuda: $${fmt(r!.deudaContrato)}` : ""}{r && (desgloseDebe(r).acuerdo?.falta ?? 0) > 0 ? ` · Convenio: $${fmt(desgloseDebe(r).acuerdo!.falta)}` : ""}
                        </div>
                      </div>

                      <MoneyInput label="Monto recuperado" value={campoMonto} onChange={setCampoMonto} />

                      {/* GPS */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 13, color: "var(--muted2)", fontWeight: 600 }}>📍 Ubicación:</span>
                        {campoGpsEstado === "capturando" && <span style={{ fontSize: 13, color: "var(--warn-ink)" }}>Capturando…</span>}
                        {campoGpsEstado === "ok" && campoUbicacion && <span style={{ fontSize: 13, color: "var(--ok-ink)", fontWeight: 700 }}>✓ Capturada</span>}
                        {campoGpsEstado === "error" && <span style={{ fontSize: 13, color: "var(--bad-ink)" }}>No disponible</span>}
                        {campoGpsEstado === "idle" && <span style={{ fontSize: 13, color: "var(--muted)" }}>Sin capturar</span>}
                        <button onClick={capturarGPSCampo} style={{ ...secondaryBtn, fontSize: 12, padding: "6px 10px" }}>{campoUbicacion ? "Recapturar" : "Capturar GPS"}</button>
                      </div>

                      {/* Foto opcional */}
                      <div>
                        <div style={labelStyle}>Foto (opcional)</div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <label style={{ ...secondaryBtn, fontSize: 12, padding: "8px 12px", cursor: "pointer" }}>
                            📷 Cámara
                            <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={e => setCampoFoto(e.target.files?.[0] ?? null)} />
                          </label>
                          <label style={{ ...secondaryBtn, fontSize: 12, padding: "8px 12px", cursor: "pointer" }}>
                            🖼 Galería
                            <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => setCampoFoto(e.target.files?.[0] ?? null)} />
                          </label>
                          {campoFoto && <span style={{ fontSize: 12, color: "var(--ok-ink)", fontWeight: 700, alignSelf: "center" }}>✓ {campoFoto.name.slice(0, 20)}</span>}
                        </div>
                      </div>

                      <div>
                        <div style={labelStyle}>Nota (opcional)</div>
                        <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 60 }} value={campoNota} onChange={e => setCampoNota(e.target.value)} placeholder="Observaciones del cobro en campo..." />
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>Cobrado por: <strong>{profile?.nombre ?? "—"}</strong></div>
                      <div style={{ background: "var(--warn-soft2)", border: "1px solid var(--warn-line)", borderRadius: 10, padding: "8px 12px", fontSize: 12, color: "var(--warn-ink)" }}>
                        Al registrar: se manda <strong>recibo provisional</strong> al cliente por WhatsApp y queda <strong>pendiente</strong> hasta que entregues el efectivo a la secretaria y ella lo confirme en Caja.
                      </div>
                      {campoError && <div style={{ color: "var(--bad-ink)", fontSize: 13, fontWeight: 600 }}>{campoError}</div>}
                      {campoExito && (
                        <div style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "8px 12px", borderRadius: 10, fontWeight: 700, fontSize: 13 }}>
                          ✓ Cobro en campo registrado (pendiente de entrega a caja)
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={pedirConfirmacionCampo} disabled={procesando} style={{ ...primaryBtn, opacity: procesando ? 0.6 : 1 }}>{procesando ? "Registrando..." : "Registrar cobro en campo"}</button>
                        <button onClick={() => { setCampoContratoId(null); setCampoBusqueda(""); }} style={secondaryBtn}>Cancelar</button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTRATOS — lista navegable con chips de filtro */}
      {activeTab === "contratos" && (
        <div style={{ marginTop: isMobile ? 6 : 18, display: "flex", flexDirection: isMobile ? "column" : "row", gap: isMobile ? 8 : 20, alignItems: isMobile ? "stretch" : "start" }}>
          {/* Lista */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Chips de filtro */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: isMobile ? 5 : 12, paddingBottom: 0 }}>
              {FILTROS_CONTRATOS.map(f => (
                <Chip key={f.key} activo={filtroContratos === f.key} count={f.count} onClick={() => { setFiltroContratos(f.key); setContratoSeleccionadoId(null); }}>
                  {f.label}
                </Chip>
              ))}
            </div>
            {/* El chip de Empalme es una lista de TRABAJO, no una alerta: hay que decir qué se hace
                con ella y qué gana el cliente, o el funcionario no sabe por qué está ahí. */}
            {filtroContratos === "empalme" && (
              <div style={{ marginBottom: isMobile ? 6 : 12, padding: "8px 10px", background: "var(--warn-soft)", border: "1px solid var(--warn-line)", borderRadius: 10, fontSize: 11.5, lineHeight: 1.5, color: "var(--warn-ink)" }}>
                Les falta cerrar el empalme: revisar su saldo de apertura <b>con el cliente</b> y que lo
                firme. Mientras no se cierre, a esta persona el mensaje le llega <b>sin la cifra</b> de lo
                que debe. Van del que más debe al que menos.
              </div>
            )}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: isMobile ? 6 : 12 }}>
              {(["todos", ...paraFiltrarGrupos(motos.map(m => m.grupo))] as ("todos" | GrupoMoto)[]).map(g => (
                <Chip key={g} activo={filtroGrupoContratos === g} onClick={() => setFiltroGrupoContratos(g)}>
                  {g === "todos" ? "Todos" : g}
                </Chip>
              ))}
            </div>
            <div style={{ ...card, padding: isMobile ? 10 : 16 }}>
              <input
                style={{ ...inputStyle, marginBottom: isMobile ? 8 : 12 }}
                placeholder="Buscar cliente o placa..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
              />
              {/* Lista dentro de recuadro con scroll propio */}
              <div style={{ maxHeight: isMobile ? "58vh" : "64vh", overflowY: "auto", paddingRight: 2 }}>
                {listaFiltrada.length === 0
                  ? <div style={{ textAlign: "center", padding: "28px 12px", color: "var(--faint)", fontSize: 14 }}>No hay contratos en este filtro.</div>
                  : <ListaContratos lista={listaFiltrada} />}
              </div>
            </div>
          </div>

          {/* Detail panel — desktop only */}
          {!isMobile && (
            <div style={{ flex: "0 0 380px", maxWidth: 380 }}>
              {PanelDetalle()}
            </div>
          )}
        </div>
      )}
      </>
      )}

      {/* Botón flotante "+" — acciones rápidas según rol */}
      {(puedePagoNormal || puedeCobroCampo) && (
        <div style={{ position: "fixed", right: 20, bottom: isMobile ? 88 : 28, zIndex: 50, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
          {fabOpen && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {puedePagoNormal && (
                <button
                  onClick={() => { setFabOpen(false); setModalContratoId(contratoSeleccionadoId); setModalBusqueda(""); setModalListaAbierta(false); setModalPago(true); }}
                  style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--card)", color: "var(--text)", border: "1px solid var(--line)", borderRadius: 999, padding: "10px 16px", fontWeight: 700, fontSize: 14, cursor: "pointer", boxShadow: "0 6px 20px rgba(15,23,42,0.16)" }}
                >
                  💰 Pago en oficina
                </button>
              )}
              {puedeCobroCampo && (
                <button
                  onClick={() => { setFabOpen(false); if (contratoSeleccionadoId) abrirCobroCampo(contratoSeleccionadoId); else abrirModalCampoBusqueda(); }}
                  style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--card)", color: "var(--text)", border: "1px solid var(--line)", borderRadius: 999, padding: "10px 16px", fontWeight: 700, fontSize: 14, cursor: "pointer", boxShadow: "0 6px 20px rgba(15,23,42,0.16)" }}
                >
                  💵 Cobro en campo
                </button>
              )}
            </div>
          )}
          <button
            onClick={() => {
              // Mismo comportamiento en lista y en detalle: si en el detalle hay un contrato
              // abierto (contratoSeleccionadoId), las acciones lo cobran YA cargado; si no, buscan.
              // Si puede ambas (oficina/campo) → menú para elegir. Si solo una → esa directa.
              const soloPago = puedePagoNormal && !puedeCobroCampo;
              const soloCampo = puedeCobroCampo && !puedePagoNormal;
              if (soloPago) { setModalContratoId(contratoSeleccionadoId); setModalBusqueda(""); setModalListaAbierta(false); setModalPago(true); return; }
              if (soloCampo) { if (contratoSeleccionadoId) abrirCobroCampo(contratoSeleccionadoId); else abrirModalCampoBusqueda(); return; }
              setFabOpen(v => !v);
            }}
            aria-label="Acciones rápidas"
            style={{ width: 58, height: 58, borderRadius: "50%", background: "linear-gradient(90deg, var(--accent) 0%, var(--ok2) 100%)", color: "var(--card)", border: "none", fontSize: 30, fontWeight: 700, cursor: "pointer", boxShadow: "0 8px 24px rgba(2,132,199,0.4)", display: "flex", alignItems: "center", justifyContent: "center", transform: fabOpen ? "rotate(45deg)" : "none", transition: "transform 0.15s" }}
          >
            +
          </button>
        </div>
      )}

      {/* Modal de registro rápido de pago */}
      {ampliandoConvenio && (
        <ModalAmpliarConvenio
          convenio={ampliandoConvenio}
          clienteNombre={clientes.find(cl => cl.id === contratos.find(c => c.id === ampliandoConvenio.contrato_id)?.cliente_id)?.nombre ?? ""}
          onClose={() => setAmpliandoConvenio(null)}
          onDone={(msg) => alert(msg)}
        />
      )}

      {/* Qué pasó con el último mensaje. Flotante porque el botón puede quedar en cualquier punto
          de una lista larga: si el aviso saliera dentro de la tarjeta, el funcionario no lo vería. */}
      <AvisoEnvio aviso={avisoEnvio} onCerrar={() => setAvisoEnvio(null)} isMobile={isMobile} />

      {modalPago && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 60 }}
          onClick={cerrarModalPago}
        >
          <div style={{ background: "var(--card)", borderRadius: 16, padding: 24, width: "100%", maxWidth: 460, maxHeight: "calc(100dvh - 160px)", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text)" }}>Registrar pago</h3>
              <button onClick={cerrarModalPago} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--faint)" }}>✕</button>
            </div>

            {/* Buscador-selector unificado (combobox) */}
            <div style={{ marginBottom: 14, position: "relative" }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", display: "block", marginBottom: 6 }}>Cliente / contrato</label>
              <div style={{ position: "relative" }}>
                <input
                  style={{ ...inputStyle, paddingRight: modalContratoId ? 34 : 12 }}
                  placeholder="Buscar y seleccionar cliente o placa..."
                  value={modalBusqueda}
                  autoFocus
                  onFocus={() => setModalListaAbierta(true)}
                  onChange={e => { setModalBusqueda(e.target.value); setModalListaAbierta(true); setModalContratoId(null); setModalError(null); setModalExito(false); limpiarDatosTransferencia(); }}
                />
                {modalContratoId && (
                  <button
                    onClick={() => { setModalContratoId(null); setModalBusqueda(""); setModalListaAbierta(true); limpiarDatosTransferencia(); }}
                    style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "var(--faint)" }}
                    title="Limpiar selección"
                  >✕</button>
                )}
              </div>

              {/* Lista de resultados */}
              {modalListaAbierta && !modalContratoId && (
                <div style={{ position: "absolute", left: 0, right: 0, top: "100%", marginTop: 4, background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, boxShadow: "0 12px 32px rgba(15,23,42,0.16)", maxHeight: 240, overflowY: "auto", zIndex: 10 }}>
                  {modalResultados.length === 0 ? (
                    <div style={{ padding: "12px 14px", fontSize: 13, color: "var(--faint)" }}>Sin coincidencias.</div>
                  ) : (
                    modalResultados.slice(0, 30).map(c => (
                      <button
                        key={c.id}
                        onClick={() => { setModalContratoId(c.id); setModalBusqueda(etiquetaContrato(c)); setModalListaAbierta(false); setModalError(null); setModalExito(false); limpiarDatosTransferencia(); }}
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", textAlign: "left", padding: "10px 14px", border: "none", borderBottom: "1px solid var(--soft)", background: "var(--card)", cursor: "pointer", fontSize: 13, color: "var(--text)" }}
                        onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = "var(--soft2)"}
                        onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = "var(--card)"}
                      >
                        <span style={{ fontWeight: 600, textTransform: "uppercase" }}>{etiquetaContrato(c)}</span>
                        <EstadoBadge estado={c.estadoCartera as EstadoCartera} />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Detalle del contrato seleccionado — dentro del modal */}
            {modalContrato && (
              <div style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 14, marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", textTransform: "uppercase" }}>
                    {modalCliente?.nombre || "Sin cliente"}
                  </div>
                  <EstadoBadge estado={modalContrato.estadoCartera as EstadoCartera} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>
                  {modalMoto && <Placa placa={modalMoto.placa} grupo={modalMoto.grupo} size="sm" />}
                  <span>
                    {modalContrato.forma_pago === "Diario" ? "Contrato diario" : "Pago semanal"}
                    {modalContrato.diasSinPago < 999 ? ` · ${modalContrato.diasSinPago} días sin pago` : ""}
                  </span>
                </div>

                {/* Cuotas */}
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  <div style={{ flex: 1, background: "var(--soft2)", borderRadius: 10, padding: "8px 10px", textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: "var(--muted)", fontWeight: 700, textTransform: "uppercase" }}>Cuota período</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>$ {fmt(modalCuotaPactada)}</div>
                  </div>
                  <div style={{ flex: 1, background: "var(--soft2)", borderRadius: 10, padding: "8px 10px", textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: "var(--muted)", fontWeight: 700, textTransform: "uppercase" }}>Pagado</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ok-ink)" }}>$ {fmt(modalPagadoPeriodo)}</div>
                  </div>
                  <div style={{ flex: 1, background: modalCuotaPendiente > 0 ? "var(--bad-soft)" : "var(--soft2)", borderRadius: 10, padding: "8px 10px", textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: "var(--muted)", fontWeight: 700, textTransform: "uppercase" }}>Pendiente</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: modalCuotaPendiente > 0 ? "var(--bad-ink)" : "var(--text)" }}>$ {fmt(modalCuotaPendiente)}</div>
                  </div>
                </div>

                {/* Deuda / convenio */}
                {(modalContrato.deudaContrato > 0 || modalContrato.cuotaConvenio > 0) && (
                  <div style={{ display: "flex", gap: 8, marginBottom: 12, fontSize: 12 }}>
                    {modalContrato.deudaContrato > 0 && (
                      <div style={{ flex: 1, background: "var(--orange-soft)", borderRadius: 8, padding: "6px 10px", color: "var(--orange)", fontWeight: 700 }}>Deuda: $ {fmt(modalContrato.deudaContrato)}</div>
                    )}
                    {modalContrato.cuotaConvenio > 0 && (() => {
                      // Este chip dice cuánto VALE su cuota (por eso "/período"), no cuánto debe.
                      // Si ya la pagó esta semana se marca, o el funcionario lo lee como deuda viva.
                      const faltaConv = desgloseDebe(modalContrato).acuerdo?.falta ?? 0;
                      return (
                        <div style={{ flex: 1, background: "var(--accent-soft2)", borderRadius: 8, padding: "6px 10px", color: "var(--accent-ink)", fontWeight: 700 }}>
                          Convenio: $ {fmt(modalContrato.cuotaConvenio)}/período{faltaConv === 0 ? " · ya pagada" : ""}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Historial */}
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted2)", textTransform: "uppercase", marginBottom: 6 }}>Últimos pagos</div>
                {modalPagos.length === 0 ? (
                  <div style={{ fontSize: 12, color: "var(--faint)" }}>Sin pagos registrados.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 130, overflowY: "auto" }}>
                    {modalPagos.map(p => (
                      <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--soft2)", borderRadius: 8, padding: "6px 10px" }}>
                        <div>
                          <span style={{ fontWeight: 700, fontSize: 13 }}>$ {fmt(p.valor)}</span>
                          <span style={{ fontSize: 11, color: "var(--muted)" }}> · {formatDate(p.fecha)} · {p.metodo}</span>
                        </div>
                        <PagoBadge estado={p.estado} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Valor */}
            <div style={{ marginBottom: 14 }}>
              {/* Cambiar el valor invalida el visto bueno del descuadre: se dio para OTRO monto. */}
              <MoneyInput label="Valor recibido" value={modalValor} onChange={v => { setModalValor(v); setModalDescuadreOk(false); }} />
            </div>

            {/* Desglose de aplicación */}
            {modalContrato && modalMonto > 0 && (
              <div style={{ background: "var(--accent-soft4)", borderRadius: 10, padding: "10px 12px", marginBottom: 14, fontSize: 12, color: "var(--accent-ink)" }}>
                Se aplicará:
                {modalDesglose.tarifa > 0 && <> tarifa $ {fmt(modalDesglose.tarifa)}</>}
                {modalDesglose.deuda > 0 && <> · deuda $ {fmt(modalDesglose.deuda)}</>}
                {modalDesglose.convenio > 0 && <> · convenio $ {fmt(modalDesglose.convenio)}</>}
                {modalDesglose.ahorro > 0 && <> · ahorro $ {fmt(modalDesglose.ahorro)}</>}
                {modalDesglose.saldo > 0 && <> · saldo a favor $ {fmt(modalDesglose.saldo)}</>}
              </div>
            )}

            {/* Método — el efectivo solo para quien tiene el permiso registrar_efectivo
                (el botón "Pagar" de cada tarjeta abre este modal para CUALQUIER rol,
                porque reportar transferencias sí es de todos; el efectivo no). */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", display: "block", marginBottom: 6 }}>Método de pago</label>
              <select
                style={inputStyle}
                value={modalMetodo}
                onChange={e => {
                  const m = e.target.value as MetodoPago;
                  if (m === "Efectivo" && !puedePagoNormal) return;
                  setModalMetodo(m);
                  // Volver a hoy al pasar a Efectivo: si no, una fecha vieja elegida para una
                  // transferencia quedaría pegada en un pago en efectivo (el campo ya no se ve).
                  if (m === "Efectivo") { setModalFechaPago(hoyISO()); setModalFechaDelBanco(null); }
                }}
              >
                <option value="Efectivo" disabled={!puedePagoNormal}>Efectivo (confirma automático)</option>
                <option value="Transferencia">Transferencia (queda pendiente)</option>
              </select>
              {!puedePagoNormal && (
                <div style={{ fontSize: 11, color: "var(--warn-ink)", marginTop: 5 }}>Solo la secretaria registra efectivo</div>
              )}
            </div>

            {/* El efectivo de la oficina exige la firma, la huella y la foto del cliente (D-065, mig 215). */}
            {modalMetodo === "Efectivo" && (
              <FirmaHuellaEfectivo key={modalContratoId ?? "sin-contrato"} fh={modalFirmaHuella} estilo={{ marginTop: 0, marginBottom: 14 }} />
            )}

            {/* Fecha real del pago — SOLO en transferencia. El efectivo se recibe en la mano
                aquí y ahora: registrarlo con otra fecha no tiene sentido y abriría un hueco
                de control (nadie puede "recordar" que le entregaron billetes hace 5 días). */}
            {/* N° de referencia — obligatorio: es la prueba de que el dinero entró. Al
                escribirlo se cruza contra las transferencias que nadie reclamó. */}
            {modalMetodo === "Transferencia" && (
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", display: "block", marginBottom: 6 }}>
                  N° de referencia de la transferencia *
                </label>
                <input
                  style={inputStyle}
                  value={modalReferencia}
                  onChange={e => {
                    const v = e.target.value;
                    setModalReferencia(v);
                    setModalRefRepetidaOk(false); setModalDescuadreOk(false);
                    // Si esa referencia está en la bolsa de dinero sin dueño Y la plata alcanza, se
                    // adopta su fecha del banco: pasa de ser la fecha que trae el comprobante del
                    // cliente a estar verificada contra el extracto de nuestra propia cuenta.
                    const cruce = buscarPorReferencia(v);
                    if (cruce && Math.round(modalMonto) <= Math.round(cruce.monto)) {
                      setModalFechaPago(cruce.fecha_banco);
                      setModalFechaDelBanco(cruce.fecha_banco);
                    } else if (modalFechaDelBanco) {
                      // El cruce dejó de aplicar: esa fecha ya no está respaldada por el banco.
                      // Solo se revierte lo que puso el cruce, nunca una fecha escrita a mano.
                      setModalFechaPago(hoyISO());
                      setModalFechaDelBanco(null);
                    }
                  }}
                  placeholder="El número que aparece en el comprobante"
                />
                {(() => {
                  const repetida = pagoConMismaReferencia(modalReferencia);
                  const cliRep = repetida
                    ? clientes.find(cl => cl.id === contratos.find(c => c.id === repetida.contrato_id)?.cliente_id)
                    : null;
                  return (
                    <>
                      {modalCruce && modalCruceCalza && (
                        <div style={{ marginTop: 6, fontSize: 12, color: "var(--ok-ink)", background: "var(--ok-soft)", borderRadius: 8, padding: "7px 10px" }}>
                          ✅ <strong>Esta transferencia sí entró</strong> el {formatDate(modalCruce.fecha_banco)} por $ {fmt(modalCruce.monto)}.
                          Estaba sin identificar y se le asignará a este cliente.
                        </div>
                      )}
                      {modalCruce && !modalCruceCalza && (
                        <div style={{ marginTop: 6, fontSize: 12, color: "var(--bad-ink)", background: "var(--bad-soft)", borderRadius: 8, padding: "7px 10px" }}>
                          ⛔ <strong>El valor no cuadra.</strong> El banco recibió <strong>$ {fmt(modalCruce.monto)}</strong> con esa
                          referencia y estás registrando <strong>$ {fmt(modalMonto)}</strong>. Una referencia va casada a un solo valor:
                          si fueron dos transferencias, cada una tiene su propia referencia y se registran por separado.
                          <label style={{ display: "flex", gap: 6, alignItems: "flex-start", marginTop: 6, cursor: "pointer", fontWeight: 600 }}>
                            <input type="checkbox" checked={modalDescuadreOk} onChange={e => setModalDescuadreOk(e.target.checked)} />
                            <span>Revisé la foto del comprobante y el extracto: este valor sí corresponde a esta referencia.</span>
                          </label>
                          {modalDescuadreOk && Math.round(modalMonto) < Math.round(modalCruce.monto) && (
                            <div style={{ marginTop: 6 }}>
                              Quedarán <strong>$ {fmt(modalCruce.monto - modalMonto)}</strong> sin identificar: ese resto sigue en la
                              bolsa hasta que aparezca su dueño.
                            </div>
                          )}
                        </div>
                      )}
                      {/* Que no esté en la bolsa es lo NORMAL (la mayoría de clientes reportan
                          su pago el mismo día). El aviso informa, no alarma.
                          OJO CON LA REDACCIÓN: antes empezaba con "Esta referencia NO está en el
                          dinero sin identificar" y el operador de afán leía "no está" = "no se
                          puede" y no registraba el pago. Pasó de verdad (ref. M18871421, 28-jul).
                          Ahora arranca diciendo que SÍ puede continuar. */}
                      {!modalCruce && normalizarRef(modalReferencia).length >= 3 && (
                        <div style={{ marginTop: 6, fontSize: 12, color: "var(--muted)", background: "var(--soft)", borderRadius: 8, padding: "7px 10px" }}>
                          ✓ Puedes registrar el pago normal. Esta referencia todavía no aparece en el dinero sin
                          identificar, que es lo normal cuando el cliente reporta su pago el mismo día —
                          la secretaria la verificará contra el extracto al confirmar.
                        </div>
                      )}
                      {repetida && (
                        <div style={{ marginTop: 6, fontSize: 12, color: "var(--bad-ink)", background: "var(--bad-soft)", borderRadius: 8, padding: "7px 10px" }}>
                          ⛔ <strong>Esa referencia ya se usó</strong> en un pago de $ {fmt(repetida.valor)} del {formatDate(repetida.fecha)}
                          {cliRep ? <> ({cliRep.nombre.toUpperCase()})</> : null}. La misma transferencia no puede respaldar dos cobros.
                          <label style={{ display: "flex", gap: 6, alignItems: "flex-start", marginTop: 6, cursor: "pointer", fontWeight: 600 }}>
                            <input type="checkbox" checked={modalRefRepetidaOk} onChange={e => setModalRefRepetidaOk(e.target.checked)} />
                            <span>Verifiqué en el extracto: esa transferencia sí cubre a los dos clientes.</span>
                          </label>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {/* Esta casilla decide a QUÉ CAJA entra la plata: desde el 4-ago `fechaDeCaja()`
                manda la transferencia a la caja de esta fecha, no a la del día en que se digita.
                Antes decía "¿Cuándo hizo la transferencia?" y avisaba "la plata entra a la caja
                de hoy" — cierto con la regla vieja, falso desde ese cambio. Un funcionario dejó
                la fecha en hoy (como siempre) y $262.000 que el banco recibió el 4 quedaron en la
                caja del 5. Redactada igual que CobroDiarioView, que ya preguntaba por el banco. */}
            {modalMetodo === "Transferencia" && (
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", display: "block", marginBottom: 6 }}>
                  ¿Qué día entró la plata al banco? *
                </label>
                <input
                  type="date"
                  style={{ ...inputStyle, opacity: modalCruceCubre ? 0.6 : 1 }}
                  value={modalFechaEfectiva}
                  disabled={modalCruceCubre}
                  max={hoyISO()}
                  min={hoyMasDias(-60)}
                  onChange={e => { setModalFechaPago(e.target.value); setModalFechaDelBanco(null); }}
                />
                {modalCruceCubre ? (
                  <div style={{ marginTop: 6, fontSize: 12, color: "var(--ok-ink)", background: "var(--ok-soft)", borderRadius: 8, padding: "7px 10px" }}>
                    Fecha tomada del extracto del banco ({formatDate(modalFechaEfectiva)}): está comprobada, por eso no se puede cambiar.
                    La plata entra a la caja del <strong>{formatDate(modalFechaEfectiva)}</strong>, que es el día en que el banco la recibió.
                  </div>
                ) : modalFechaPago === hoyISO() ? (
                  <div style={{ marginTop: 6, fontSize: 12, color: "var(--muted)", background: "var(--soft)", borderRadius: 8, padding: "7px 10px" }}>
                    Es la fecha que aparece en el comprobante. <strong>Si el banco la recibió otro día, cámbiala:</strong> esta
                    plata entra a la caja de ese día, no a la de hoy.
                  </div>
                ) : (
                  <div style={{ marginTop: 6, fontSize: 12, color: "var(--warn-ink)", background: "var(--warn-soft)", borderRadius: 8, padding: "7px 10px" }}>
                    Esta plata entra a la caja del <strong>{formatDate(modalFechaPago)}</strong> —el día en que el banco la
                    recibió—, no a la de hoy. El cliente tampoco aparece en mora por esos días y el recibo muestra la fecha correcta.
                  </div>
                )}
              </div>
            )}

            {/* ¿A cuál cuenta de la empresa cayó? Solo pregunta cuando de verdad hay más de una
                posible; con una sola la elige y se queda callado. Ver SelectorCuentaBanco. */}
            {modalMetodo === "Transferencia" && (
              <div style={{ marginBottom: 14 }}>
                <SelectorCuentaBanco grupo={modalMoto?.grupo ?? null} value={modalCuentaId} onChange={setModalCuentaId} />
              </div>
            )}

            {/* Foto del comprobante — obligatoria en transferencia */}
            {modalMetodo === "Transferencia" && (
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", display: "block", marginBottom: 6 }}>Foto del comprobante *</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", padding: "7px 14px", borderRadius: 10, background: "var(--accent)", color: "var(--card)", fontWeight: 700, fontSize: 13 }}>
                    📷 Cámara
                    <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={e => setModalComprobante(e.target.files?.[0] ?? null)} />
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", padding: "7px 14px", borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent-ink)", fontWeight: 700, fontSize: 13 }}>
                    🖼 Galería
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => setModalComprobante(e.target.files?.[0] ?? null)} />
                  </label>
                </div>
                {modalComprobante && <div style={{ fontSize: 12, color: "var(--ok-ink)", marginTop: 4 }}>✓ {modalComprobante.name}</div>}
                <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 4 }}>La transferencia quedará pendiente hasta que la secretaria confirme que entró a la cuenta.</div>
              </div>
            )}

            {modalError && <div style={{ color: "var(--bad-ink)", fontSize: 13, marginBottom: 12 }}>{modalError}</div>}
            {modalExito && (
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--warn-soft)", border: "1px solid var(--warn-line)", marginBottom: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--warn-ink)" }}>⏳ Transferencia registrada</div>
                <div style={{ fontSize: 12, color: "var(--warn-ink)", marginTop: 4 }}>El recibo se generará cuando la secretaria confirme que el dinero entró a la cuenta.</div>
              </div>
            )}

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={pedirConfirmacionModal} disabled={modalSubiendo || modalFirmaHuella.bloquea} style={{ ...primaryBtn, flex: 1, opacity: modalSubiendo || modalFirmaHuella.bloquea ? 0.6 : 1, cursor: modalFirmaHuella.bloquea ? "not-allowed" : "pointer" }}>
                {modalSubiendo ? "Guardando…" : "Registrar pago"}
              </button>
              <button onClick={cerrarModalPago} style={secondaryBtn}>Cerrar</button>
            </div>
            {modalFirmaHuella.razon && (
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8, lineHeight: 1.5 }}>{modalFirmaHuella.razon}</div>
            )}
          </div>
        </div>
      )}

      {/* PASAR EL EXCEDENTE A SALDO A FAVOR (mig 156). Ventana chica a propósito: un solo dato que
          escribir y el candado al lado, para que se vea POR QUÉ no deja pasar de cierto monto. */}
      {excedenteModal && (
        <div onClick={() => !excedenteProc && setExcedenteModal(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}>
          <div onClick={e => e.stopPropagation()} style={{ ...card, width: "100%", maxWidth: 380, padding: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>Pasar a saldo a favor</div>
            <div style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.5, marginBottom: 12 }}>
              Solo se mueve lo que el cliente <b>dio de más</b>. Su base y su ahorro no se tocan.
              Disponible: <b style={{ color: "var(--ok-ink)" }}>$ {fmt(excedenteModal.disponible)}</b>
            </div>
            <div style={labelStyle}>¿Cuánto vas a pasar?</div>
            <MoneyInput value={excedenteMonto} onChange={v => { setExcedenteMonto(v); setExcedenteErr(null); }} />
            {excedenteErr && (
              <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 9, background: "var(--bad-soft)", color: "var(--bad)", fontSize: 12.5, lineHeight: 1.45 }}>{excedenteErr}</div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button onClick={() => setExcedenteModal(null)} disabled={excedenteProc}
                style={{ ...secondaryBtn, flex: 1, minWidth: 0 }}>Cancelar</button>
              <button
                disabled={excedenteProc}
                onClick={async () => {
                  if (excedenteProc) return;
                  const monto = parseInt(excedenteMonto.replace(/\D/g, ""), 10);
                  const err = motivoNoSePuedeTrasladar(monto, excedenteModal.disponible);
                  if (err) { setExcedenteErr(err); return; }
                  setExcedenteProc(true);
                  try {
                    const { error } = await trasladarExcedenteASaldo({
                      clienteId: excedenteModal.clienteId,
                      contratoId: excedenteModal.contratoId,
                      monto,
                      saldoFavorActual: excedenteModal.saldoActual,
                      quien: profile?.id ?? null,
                    });
                    if (error) { setExcedenteErr(error); return; }
                    setExcedenteModal(null);
                  } finally { setExcedenteProc(false); }
                }}
                style={{ ...primaryBtn, flex: 1, minWidth: 0, background: "var(--ok-ink)", opacity: excedenteProc ? 0.6 : 1 }}>
                {excedenteProc ? "Pasando..." : "Pasar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmarModalOpen && (() => {
        const cMod = contratos.find(c => c.id === modalContratoId);
        const cliMod = cMod ? clientes.find(c => c.id === cMod.cliente_id) : null;
        const motMod = cMod ? motos.find(m => m.id === cMod.moto_id) : null;
        const dupMod = !!pagos.find(p => p.contrato_id === modalContratoId && p.estado !== "Rechazado" && Math.round(p.valor) === modalMonto && p.fecha === hoyISO());
        return (
          <ModalConfirmarPago
            monto={modalMonto}
            metodo={modalMetodo}
            clienteNombre={cliMod?.nombre ?? ""}
            placa={motMod?.placa}
            duplicado={dupMod}
            procesando={modalSubiendo}
            onCancelar={() => setConfirmarModalOpen(false)}
            onConfirmar={handleRegistrarPagoModal}
          />
        );
      })()}

      {confirmarCampoOpen && (() => {
        const montoCampo = Number(campoMonto) || 0;
        const cCampo = contratos.find(c => c.id === campoContratoId);
        const cliCampo = cCampo ? clientes.find(c => c.id === cCampo.cliente_id) : null;
        const motCampo = cCampo ? motos.find(m => m.id === cCampo.moto_id) : null;
        const dupCampo = !!pagos.find(p => p.contrato_id === campoContratoId && p.estado !== "Rechazado" && Math.round(p.valor) === montoCampo && p.fecha === hoyISO());
        return (
          <ModalConfirmarPago
            monto={montoCampo}
            metodo="Efectivo"
            clienteNombre={cliCampo?.nombre ?? ""}
            placa={motCampo?.placa}
            duplicado={dupCampo}
            procesando={procesando}
            onCancelar={() => setConfirmarCampoOpen(false)}
            onConfirmar={handleCampoSubmit}
          />
        );
      })()}

      {/* Panel de recibo */}
      {reciboData && <ReciboPanel datos={reciboData} onCerrar={() => setReciboData(null)} onAviso={setAvisoEnvio} />}

      {/* Formulario combinado de recolección por mora */}
      {recoleccionModal && (
        <ModalRecoleccion
          contratoId={recoleccionModal.contratoId}
          clienteId={recoleccionModal.clienteId}
          clienteNombre={recoleccionModal.clienteNombre}
          motoId={recoleccionModal.motoId}
          placa={recoleccionModal.placa}
          onClose={() => setRecoleccionModal(null)}
        />
      )}
    </div>
  );
}
