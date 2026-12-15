import { useCallback, useEffect, useMemo, useState } from "react";
import ImgPrivada from "../components/ImgPrivada";
import FotoCliente from "../components/FotoCliente";
import { IdCard, Phone, MessageCircle, MapPin } from "lucide-react";
import { abrirDocumento, descargarDocumento } from "../lib/storagePrivado";
import { supabase } from "../lib/supabase";
import type { ViewKey } from "../App";
import { useClientes, type ClienteEstado, type DocumentoFlags } from "../hooks/useClientes";
import { useContratos, infoFinContrato, ahorroTotal } from "../hooks/useContratos";
import { usePagos, esPagoDeCaja } from "../hooks/usePagos";
import { useDeudas } from "../hooks/useDeudas";
import { useConvenios } from "../hooks/useConvenios";
import { useVisitas, visitaFueHecha } from "../hooks/useVisitas";
import { useGestiones } from "../hooks/useGestiones";
import { useMotos } from "../hooks/useMotos";
import { useTaller } from "../hooks/useTaller";
import { usePrestamosDoc } from "../hooks/usePrestamosDoc";
import { useCesiones, contratosDeCliente, esDeSuTramo, cesionPendienteDeCliente } from "../hooks/useCesiones";
import LineaTiempo from "../components/LineaTiempo";
import DeudasConHistoria from "../components/DeudasConHistoria";
import type { NotaDeuda } from "../utils/historiaDeudas";
import LibroSemanas from "../components/LibroSemanas";
import { formatDiaPago } from "../utils/cicloPago";
import { elegirConvenioPorCobrar } from "../utils/convenioPorCobrar";
import { fmtFechaLarga, hoyISO } from "../utils/fecha";
import { textoEdad } from "../utils/edad";
import { useExcepcionesEdad } from "../hooks/useExcepcionesEdad";
import { AvisoExcepcionEdad } from "../components/ExcepcionEdad";
import { generarHTMLAutorizacionDatos, generarHTMLAcuerdoPago } from "../hooks/useDocumentos";
import { marcaDeFirma } from "../utils/convenioFirmas";
import { useAuth } from "../contexts/AuthContext";
import { useBackGuard } from "../contexts/BackNav";
import { ReciboBaseModal, buildTicketBaseInicial, type TicketData } from "../components/TicketTermico";
import { usePrestadas } from "../hooks/usePrestadas";
import { RecuadroPrestada } from "../components/MarcaPrestada";
import ActasDelContrato from "../components/ActasDelContrato";

function fmt(n: number) { return Math.round(n).toLocaleString("es-CO"); }
function fmtFecha(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s.length === 10 ? s + "T00:00:00" : s).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}
function diasDesde(s: string | null | undefined): number {
  if (!s) return 0;
  const d = new Date(s.length === 10 ? s + "T00:00:00" : s);
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

const ESTADO_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  "En proceso":       { bg: "var(--soft)", color: "var(--muted2)", border: "var(--faint)" },
  "Listo para visita":{ bg: "var(--accent-soft3)", color: "var(--accent-ink)", border: "#3b82f6" },
  "Pendiente evaluación": { bg: "var(--warn-soft)", color: "var(--warn-ink)", border: "var(--warn2)" },
  Aprobado:           { bg: "var(--ok-soft)", color: "var(--ok-ink)", border: "var(--ok)" },
  Rechazado:          { bg: "var(--bad-soft)", color: "var(--bad-ink)", border: "var(--bad)" },
  Activo:             { bg: "var(--ok-soft)", color: "var(--ok-ink)", border: "var(--ok)" },
  "En seguimiento":   { bg: "var(--accent-soft)", color: "var(--accent-ink)", border: "#0ea5e9" },
  "En riesgo":        { bg: "var(--warn-soft)", color: "var(--warn-ink)", border: "var(--warn2)" },
  "En mora":          { bg: "var(--bad-soft)", color: "var(--bad-ink)", border: "var(--bad)" },
  Retirado:           { bg: "var(--indigo-soft)", color: "var(--violet)", border: "var(--violet)" },
  Egresado:           { bg: "var(--ok-soft)", color: "var(--ok)", border: "var(--ok)" },
  "Lista negra":      { bg: "var(--text)", color: "var(--soft2)", border: "#111827" },
  "Inmovilización documentación incompleta": { bg: "var(--bad-soft)", color: "var(--bad-ink2)", border: "var(--bad-ink)" },
};

const REFERIDOS_HITOS = [
  { n: 2,  premio: "Guantes de manejo" },
  { n: 5,  premio: "Intercomunicador" },
  { n: 10, premio: "Casco" },
  { n: 17, premio: "Combo completo" },
];

const TIPO_GESTION_LABEL: Record<string, string> = {
  mensaje_recordatorio: "Recordatorio",
  llamada: "Llamada",
  whatsapp: "WhatsApp",
  sirena: "Sirena",
  visita: "Visita",
  plazo_extra: "Plazo extra",
  recoleccion: "Recoleccion",
  cobro_campo: "Cobro campo",
  otro: "Otro",
};

const GESTION_COLORS: Record<string, { bg: string; color: string }> = {
  mensaje_recordatorio: { bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
  llamada:    { bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  whatsapp:   { bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  sirena:     { bg: "var(--warn-soft)", color: "var(--warn-ink)" },
  visita:     { bg: "var(--accent-soft)", color: "var(--accent-ink)" },
  plazo_extra:{ bg: "var(--warn-soft)", color: "var(--warn-ink)" },
  recoleccion:{ bg: "var(--bad-soft)", color: "var(--bad-ink)" },
  cobro_campo:{ bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  otro:       { bg: "var(--soft)", color: "var(--muted)" },
};

type Tab = "resumen" | "historial" | "contrato" | "pagos" | "visitas" | "documentos" | "deudas" | "convenios" | "gestiones";
const TABS_VALIDAS: Tab[] = ["resumen", "historial", "contrato", "pagos", "visitas", "documentos", "deudas", "convenios", "gestiones"];

const DOC_LABELS_ACOMPANANTE: Array<[keyof DocumentoFlags, string]> = [
  ["cedula",  "Cédula"],
  ["recibo1", "Recibo público"],
];

const DOC_LABELS: Array<[keyof DocumentoFlags, string]> = [
  ["cedula",      "Cédula"],
  ["hojaVida",    "Hoja de vida"],
  ["recibo1",     "Recibo público"],
  ["carta",       "Carta"],
  ["antecedentes","Antecedentes"],
  ["licencia",    "Licencia de conducir"],
];

function Badge({ children, bg, color }: { children: React.ReactNode; bg: string; color: string }) {
  return (
    <span style={{ padding: "4px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700, background: bg, color, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div style={{ display: "flex", gap: 12, fontSize: 13, padding: "7px 0", borderBottom: "1px solid var(--soft)" }}>
      <span style={{ color: "var(--muted)", minWidth: 150, flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 600, color: "var(--text)", fontFamily: mono ? "monospace" : undefined }}>{value ?? "—"}</span>
    </div>
  );
}

function Card({ children, borderColor }: { children: React.ReactNode; borderColor?: string }) {
  return (
    <div style={{
      background: "var(--card)", borderRadius: 16, padding: "18px 20px",
      boxShadow: "0 2px 8px rgba(15,23,42,0.06)",
      borderLeft: borderColor ? `4px solid ${borderColor}` : undefined,
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
      {children}
    </div>
  );
}

// Abre el documento en una pestaña y lanza Imprimir → el usuario elige "Guardar como PDF".
// Es 100% confiable (render nativo del navegador) — no depende de html2canvas, que salía
// en blanco. Se usa para documentos que se descargan a demanda (no se guardan en Storage).
async function imprimirDocumento(html: string, titulo: string) {
  // La ventana se abre ANTES de firmar las imágenes: después del `await` el navegador la
  // bloquearía por emergente.
  const ventana = window.open("", "_blank");
  if (!ventana) return;
  const { firmarImagenesHtml } = await import("../lib/storagePrivado");
  const cuerpo = await firmarImagenesHtml(html);
  ventana.document.write(`<!DOCTYPE html><html><head><title>${titulo}</title><style>*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{margin:0}}</style></head><body>${cuerpo}</body></html>`);
  ventana.document.close();
  ventana.focus();
  setTimeout(() => ventana.print(), 300);
}

function imprimirAutorizacionDatos(cliente: Parameters<typeof generarHTMLAutorizacionDatos>[0]) {
  imprimirDocumento(generarHTMLAutorizacionDatos(cliente), "Autorización de tratamiento de datos");
}

function imprimirAcuerdoPago(
  cli: Parameters<typeof generarHTMLAcuerdoPago>[0],
  moto: Parameters<typeof generarHTMLAcuerdoPago>[1],
  deudas: Parameters<typeof generarHTMLAcuerdoPago>[2],
  cv: Parameters<typeof generarHTMLAcuerdoPago>[3],
  finContrato?: Parameters<typeof generarHTMLAcuerdoPago>[4],
) {
  imprimirDocumento(generarHTMLAcuerdoPago(cli, moto, deudas, cv, finContrato), "Acuerdo de pago");
}

export default function FichaClienteView({ clienteId, onNavigate, volver, tabInicial }: {
  clienteId: string;
  onNavigate: (view: ViewKey, filter?: string) => void;
  /** A dónde vuelve el botón de arriba (la pantalla de donde se vino). Sin él, a la lista de clientes. */
  volver?: { a: string; ir: () => void };
  /** Para abrir la ficha directo en una pestaña (Cartera → "Ver semana por semana" abre "pagos"). */
  tabInicial?: string;
}) {
  const [tab, setTab] = useState<Tab>(TABS_VALIDAS.includes(tabInicial as Tab) ? (tabInicial as Tab) : "resumen");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  const [imagenAmpliada, setImagenAmpliada] = useState<string | null>(null);
  const [reciboBase, setReciboBase] = useState<TicketData | null>(null);
  const { profile, puede } = useAuth();
  // Atrás cierra la foto ampliada / el recibo antes de salir de la ficha.
  useBackGuard(imagenAmpliada !== null, () => setImagenAmpliada(null));
  useBackGuard(reciboBase !== null, () => setReciboBase(null));

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const { clientes } = useClientes();
  const { de: excepcionEdadDe } = useExcepcionesEdad();
  const { contratos } = useContratos();
  const { pagos } = usePagos();
  const { deudas } = useDeudas();
  const { convenios, eliminarConvenio } = useConvenios();
  // Gestionar convenios (borrar uno mal hecho) usa el mismo permiso que crearlos —
  // antes era rol quemado, así que el override por persona no aplicaba aquí.
  const puedeEliminarConvenio = puede("crear_convenio");
  const [borrandoConvenio, setBorrandoConvenio] = useState<string | null>(null);
  // Borrar un convenio devuelve sus deudas a 'pendiente' y deshace las semanas que había marcado
  // (mig 067). Lo que NO devuelve es lo que el cliente ya ABONÓ a la cuota: ese abono no bajó la
  // deuda —la deuda vuelve COMPLETA— y solo vivía en el contador del convenio, que desaparece
  // con él. Sin avisar, el cliente pagaba y esa plata dejaba de verse.
  // Regla del dueño: "sin robarle y sin perder nada". Por eso se dice el monto exacto, se ofrece
  // la alternativa (Ampliar, que no pierde nada) y queda el rastro para poder reconstruirlo.
  async function handleEliminarConvenio(id: string, num: number) {
    if (borrandoConvenio) return;
    const cv = convenios.find(c => c.id === id);
    const abonado = cv ? cv.cuotas_pagadas * cv.cuota_por_periodo : 0;

    if (abonado > 0) {
      const ok = confirm(
        `⚠️ OJO: este cliente ya abonó $${Math.round(abonado).toLocaleString("es-CO")} a este convenio `
        + `(${cv!.cuotas_pagadas} de ${cv!.numero_cuotas} cuotas).\n\n`
        + `Si lo borras, su deuda vuelve COMPLETA y ese abono deja de verse en el sistema. `
        + `Tendrías que descontárselo a mano.\n\n`
        + `Si lo que necesitas es agregarle una deuda nueva, NO lo borres: usa "➕ Agregar deuda a `
        + `este convenio" en Cartera — eso no pierde nada.\n\n`
        + `¿Aun así quieres borrarlo?`,
      );
      if (!ok) return;
    } else if (!confirm(`¿Eliminar el convenio #${num}? Esto lo borra por completo (úsalo solo para corregir un convenio creado por error).`)) {
      return;
    }

    setBorrandoConvenio(id);
    // Rastro ANTES de borrar: sin esto no queda forma de saber cuánto había abonado el cliente.
    if (cv && profile) {
      await supabase.from("contratos_auditoria").insert({
        contrato_id: cv.contrato_id,
        campo: `Convenio #${num} eliminado`,
        valor_anterior: `$${Math.round(cv.deuda_total).toLocaleString("es-CO")} · ${cv.cuotas_pagadas}/${cv.numero_cuotas} cuotas · abonado $${Math.round(abonado).toLocaleString("es-CO")}`,
        valor_nuevo: "(borrado)",
        editado_por: profile.id,
      });
    }
    const { error } = await eliminarConvenio(id);
    setBorrandoConvenio(null);
    if (error) alert("No se pudo eliminar: " + error);
    else if (abonado > 0) {
      alert(
        `Convenio borrado. Recuerda: el cliente había abonado $${Math.round(abonado).toLocaleString("es-CO")} `
        + `y su deuda volvió completa. Ajústasela a mano para no cobrárselo dos veces.`,
      );
    }
  }
  const { visitas } = useVisitas();
  const { gestiones, cargarHistorialCompleto } = useGestiones();
  // La ficha muestra TODA la historia de gestiones. El store solo trae los últimos 120 días para
  // que las pantallas del día a día no carguen con la historia entera; acá se pide el resto.
  useEffect(() => { cargarHistorialCompleto(); }, [cargarHistorialCompleto]);
  const { motos } = useMotos();
  const { taller } = useTaller();
  const { prestamos: prestamosDoc } = usePrestamosDoc();
  const prestamosReemplazo = usePrestadas();
  const { cesiones } = useCesiones();

  const cliente = clientes.find(c => c.id === clienteId);

  // Incluye los contratos que este cliente CEDIÓ: toda su historia cuelga del contrato, así que
  // sin ellos su ficha quedaría en blanco el día que traspasa. Lo que ya no le pertenece se recorta
  // más abajo por fecha, con `esDeSuTramo`.
  const contratosCliente = useMemo(() =>
    contratosDeCliente(clienteId, contratos, cesiones).sort((a, b) => (b.fecha_entrega ?? "").localeCompare(a.fecha_entrega ?? "")),
    [contratos, cesiones, clienteId]
  );
  const contratoIds = useMemo(() => new Set(contratosCliente.map(c => c.id)), [contratosCliente]);
  const contratoActivo = useMemo(() => contratosCliente.find(c => c.estado === "Activo"), [contratosCliente]);
  // El libro de semanas (pestaña Pagos): el contrato activo, o el más reciente que lleve semanas.
  const contratosConLibro = useMemo(() => contratosCliente.filter(c => c.motor_v2 && c.forma_pago !== "Diario"), [contratosCliente]);
  const [contratoLibroId, setContratoLibroId] = useState<string | null>(null);
  const contratoLibro = contratosConLibro.find(c => c.id === contratoLibroId)
    ?? contratosConLibro.find(c => c.estado === "Activo") ?? contratosConLibro[0] ?? null;

  // `esDeSuTramo` evita que, tras una cesión, al que recibe le aparezcan los pagos que hizo el
  // anterior (y que al anterior se le pierdan). Sin cesiones devuelve siempre true: cero cambio.
  const pagosCliente = useMemo(() =>
    pagos.filter(p => contratoIds.has(p.contrato_id) && esDeSuTramo(clienteId, p.contrato_id, p.fecha, contratos, cesiones))
      .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [pagos, contratoIds, clienteId, contratos, cesiones]
  );
  const deudasCliente = useMemo(() =>
    deudas.filter(d => contratoIds.has(d.contrato_id) && esDeSuTramo(clienteId, d.contrato_id, d.created_at, contratos, cesiones)),
    [deudas, contratoIds, clienteId, contratos, cesiones]
  );
  const conveniosCliente = useMemo(() =>
    convenios.filter(c => contratoIds.has(c.contrato_id) && esDeSuTramo(clienteId, c.contrato_id, c.created_at, contratos, cesiones))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [convenios, contratoIds, clienteId, contratos, cesiones]
  );
  // Pestaña Deudas: la placa de cada deuda (puede tener varios contratos) y solo las noticas de
  // cuando el contrato era suyo (cesiones), igual que las deudas de arriba.
  const placaDeContrato = useCallback((contratoId: string) => {
    const c = contratos.find(x => x.id === contratoId);
    return c?.moto_id ? motos.find(m => m.id === c.moto_id)?.placa : undefined;
  }, [contratos, motos]);
  const notaEsDeSuTramo = useCallback((n: NotaDeuda) =>
    esDeSuTramo(clienteId, n.contrato_id, n.created_at, contratos, cesiones),
    [clienteId, contratos, cesiones]);
  const visitasCliente = useMemo(() =>
    visitas.filter(v => v.cliente_id === clienteId).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [visitas, clienteId]
  );
  const gestionesCliente = useMemo(() =>
    gestiones.filter(g => contratoIds.has(g.contrato_id) && esDeSuTramo(clienteId, g.contrato_id, g.fecha, contratos, cesiones))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [gestiones, contratoIds, clienteId, contratos, cesiones]
  );

  // PLATA QUE EL CLIENTE ENTREGÓ — no cuenta los movimientos internos (aplicar un saldo a favor
  // que ya tenía, o la semana adelantada de la base). Esa plata YA se contó el día que entró;
  // sumarla otra vez al aplicarla la cuenta dos veces (caso ALEJANDRO NIETO, RMZ60H, 26-ago:
  // dos aplicaciones de $80.000 le inflaban el total en $160.000).
  const totalPagado = useMemo(() =>
    pagosCliente.filter(p => p.estado === "Confirmado" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0),
    [pagosCliente]
  );
  // Solo deuda EXIGIBLE: las 'en_convenio' ya están financiadas dentro del convenio y se cobran
  // con su cuota. Sumarlas aquí le mostraba al cliente su deuda DOS VECES en su propia ficha
  // (medido: 17 clientes, $8.047.100 de más — varios con deuda directa real de $0).
  const deudaActiva = useMemo(() =>
    deudasCliente.filter(d => d.estado === "pendiente").reduce((s, d) => s + d.monto_pendiente, 0),
    [deudasCliente]
  );

  if (!cliente) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 64, gap: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>?</div>
        <div style={{ fontWeight: 700, fontSize: 18, color: "var(--text)" }}>Cliente no encontrado</div>
        <button onClick={() => onNavigate("clientes")} style={{ padding: "10px 24px", borderRadius: 12, border: "none", background: "var(--accent)", color: "var(--card)", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>
          Volver a clientes
        </button>
      </div>
    );
  }

  const estadoC = ESTADO_COLORS[cliente.estado as ClienteEstado] ?? { bg: "var(--line)", color: "var(--muted2)", border: "var(--faint)" };
  const diasActivo = diasDesde(cliente.created_at);
  const refConfirmados = cliente.referidos_confirmados ?? 0;
  const proximoHito = REFERIDOS_HITOS.find(h => h.n > refConfirmados);
  const motoActiva = contratoActivo?.moto_id ? motos.find(m => m.id === contratoActivo.moto_id) : null;

  const TABS: Array<{ key: Tab; label: string; count?: number }> = [
    { key: "resumen",    label: "Resumen" },
    { key: "historial",  label: "🕘 Historial" },
    { key: "contrato",   label: "Contrato" },
    { key: "pagos",      label: "Pagos",      count: pagosCliente.length },
    { key: "visitas",    label: "Visitas",    count: visitasCliente.length },
    { key: "documentos", label: "Documentos" },
    { key: "deudas",     label: "Deudas",     count: deudasCliente.filter(d => d.estado !== "pagada").length },
    { key: "convenios",  label: "Convenios",  count: conveniosCliente.length },
    { key: "gestiones",  label: "Gestiones",  count: gestionesCliente.length },
  ];

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", paddingBottom: 40 }}>
      {/* Back */}
      <button
        onClick={() => volver ? volver.ir() : onNavigate("clientes", "")}
        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 6, marginBottom: 20, padding: "6px 0" }}
      >
        ← Volver a {volver?.a ?? "clientes"}
      </button>

      {/* Hero card */}
      <div style={{
        background: "var(--card)", borderRadius: 20, marginBottom: 20,
        boxShadow: "0 4px 24px rgba(15,23,42,0.10)",
        overflow: "hidden",
      }}>
        {/* Color accent bar */}
        <div style={{ height: 5, background: `linear-gradient(90deg, ${estadoC.border}, ${estadoC.border}88)` }} />
        {/* `textAlign: left` explícito: en el celular la pantalla heredaba el texto centrado y el nombre
            quedaba en el medio mientras todo lo demás iba a la izquierda (23-oct-2026). */}
        <div style={{ padding: isMobile ? "16px 14px 16px" : "24px 28px 24px", textAlign: "left" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: isMobile ? 12 : 16, flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: isMobile ? 12 : 14, alignItems: isMobile ? "center" : "flex-start", flex: "1 1 260px", minWidth: 0 }}>
              <FotoCliente url={cliente.foto_perfil_url} nombre={cliente.nombre} tamano={isMobile ? 72 : 68}
                borde={estadoC.border} ampliable />
              <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: isMobile ? 18 : 28, fontWeight: 700, color: "var(--text)", textTransform: "uppercase", letterSpacing: isMobile ? 0.2 : 0.5, lineHeight: 1.15, marginBottom: 6, overflowWrap: "anywhere" }}>
                {cliente.nombre}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: isMobile ? 0 : 12 }}>
                <Badge bg={estadoC.bg} color={estadoC.color}>{cliente.estado}</Badge>
                <Badge bg={cliente.ruta_contrato === "diario" ? "var(--accent-soft3)" : "var(--ok-soft)"} color={cliente.ruta_contrato === "diario" ? "var(--accent-ink)" : "var(--ok-ink)"}>
                  {cliente.ruta_contrato === "diario" ? "Ruta diaria" : "Tiempo definido"}
                </Badge>
                {cliente.lista_negra && <Badge bg="var(--text)" color="var(--soft2)">Lista negra</Badge>}
              </div>
              {!isMobile && (
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: "var(--muted)" }}>
                  <span>CC {cliente.cedula}</span>
                  {cliente.telefono && <span>{cliente.telefono}</span>}
                  {cliente.whatsapp && !cliente.mismo_whatsapp && <span>WA: {cliente.whatsapp}</span>}
                  {cliente.direccion && <span>{cliente.direccion}</span>}
                </div>
              )}
              </div>
            </div>
            {/* En el celular los datos van debajo de la foto y el nombre, a todo el ancho y uno por línea. */}
            {isMobile && (
              <div style={{ flexBasis: "100%", display: "grid", gap: 5, fontSize: 13, color: "var(--muted)", minWidth: 0 }}>
                <span style={{ display: "flex", gap: 7, alignItems: "center" }}><IdCard size={15} aria-hidden="true" style={{ flexShrink: 0 }} />CC {cliente.cedula}</span>
                {cliente.telefono && (
                  <a href={`tel:${cliente.telefono}`} style={{ display: "flex", gap: 7, alignItems: "center", color: "var(--muted)", textDecoration: "none" }}>
                    <Phone size={15} aria-hidden="true" style={{ flexShrink: 0 }} />{cliente.telefono}
                  </a>
                )}
                {cliente.whatsapp && !cliente.mismo_whatsapp && (
                  <span style={{ display: "flex", gap: 7, alignItems: "center" }}><MessageCircle size={15} aria-hidden="true" style={{ flexShrink: 0 }} />WA: {cliente.whatsapp}</span>
                )}
                {cliente.direccion && (
                  <span style={{ display: "flex", gap: 7, alignItems: "flex-start", minWidth: 0 }}><MapPin size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{cliente.direccion}</span></span>
                )}
              </div>
            )}
            {/* KPI mini cards — `minWidth: 0` en vez de `flexShrink: 0`: con flexShrink el
                bloque conservaba el ancho de los 4 KPIs en fila (476px) y se salía de la
                pantalla a 375px en vez de dejar que envolvieran. */}
            {/* En el celular, una sola fila (antes quedaban 2 arriba y 1 suelto abajo). Con deuda son 4: las dos
                de plata van más anchas y un punto más chicas, o «$1.374.000» se cortaba. */}
            <div style={isMobile
              ? { flexBasis: "100%", display: "grid", gridTemplateColumns: deudaActiva > 0 ? "minmax(0, 0.75fr) minmax(0, 1.25fr) minmax(0, 1.25fr) minmax(0, 0.75fr)" : "repeat(3, minmax(0, 1fr))", gap: 6, minWidth: 0 }
              : { display: "flex", gap: 10, flexWrap: "wrap", minWidth: 0 }}>
              <div style={{ textAlign: "center", padding: isMobile ? "9px 4px" : "12px 16px", borderRadius: 14, background: "var(--accent-soft4)", minWidth: isMobile ? 0 : 72 }}>
                <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: 700, color: "var(--accent)" }}>{diasActivo}</div>
                <div style={{ fontSize: 10, color: "var(--accent)", fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>Días activo</div>
              </div>
              <div style={{ textAlign: "center", padding: isMobile ? "9px 4px" : "12px 16px", borderRadius: 14, background: "var(--ok-soft)", minWidth: isMobile ? 0 : 72 }}>
                <div style={{ fontSize: isMobile ? (deudaActiva > 0 ? 13 : 15) : 18, fontWeight: 700, color: "var(--ok-ink)" }}>${fmt(totalPagado)}</div>
                <div style={{ fontSize: 10, color: "var(--ok-ink)", fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>Total pagado</div>
              </div>
              {deudaActiva > 0 && (
                <div style={{ textAlign: "center", padding: isMobile ? "9px 4px" : "12px 16px", borderRadius: 14, background: "var(--bad-soft)", minWidth: isMobile ? 0 : 72 }}>
                  <div style={{ fontSize: isMobile ? (deudaActiva > 0 ? 13 : 15) : 18, fontWeight: 700, color: "var(--bad-ink)" }}>${fmt(deudaActiva)}</div>
                  <div style={{ fontSize: 10, color: "var(--bad-ink)", fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>Deuda activa</div>
                </div>
              )}
              <div style={{ textAlign: "center", padding: isMobile ? "9px 4px" : "12px 16px", borderRadius: 14, background: "var(--warn-soft)", minWidth: isMobile ? 0 : 72 }}>
                <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: 700, color: "var(--warn-ink)" }}>{refConfirmados}</div>
                <div style={{ fontSize: 10, color: "var(--warn-ink)", fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>Referidos</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs — chips que envuelven (sin scroll lateral: con 9 pestañas la mitad quedaba
          escondida a la derecha y no se veía que existían). */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: isMobile ? "6px 10px" : "7px 13px",
              borderRadius: 999, cursor: "pointer",
              border: `1px solid ${tab === t.key ? "var(--accent)" : "var(--line)"}`,
              background: tab === t.key ? "var(--accent)" : "var(--soft2)",
              color: tab === t.key ? "var(--card)" : "var(--muted2)",
              fontSize: isMobile ? 12 : 12.5, fontWeight: tab === t.key ? 700 : 600,
              whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 5,
              transition: "background 0.15s, color 0.15s",
            }}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span style={{
                background: tab === t.key ? "rgba(255,255,255,0.25)" : "var(--line)",
                color: tab === t.key ? "var(--card)" : "var(--muted)",
                borderRadius: 999, padding: "0 6px", fontSize: 10, fontWeight: 700,
              }}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab: Historial (línea de tiempo) ── */}
      {tab === "historial" && (
        <div style={{ background: "var(--card)", borderRadius: 16, padding: isMobile ? "14px 12px" : 20 }}>
          <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14 }}>
            Todo lo que ha pasado con este cliente, de lo más nuevo a lo más viejo. Cada pago dice a qué se aplicó.
          </div>
          <LineaTiempo
            objetivo={{ clienteId }}
            fuentes={{ contratos, pagos, gestiones, deudas, convenios, visitas, taller, prestamosDoc, clientes, motos, cesiones }}
            titulo={cliente.nombre}
            subtitulo={`C.C. ${cliente.cedula}`}
            resumen={(() => {
              const ct = contratosCliente.find(c => c.estado === "Activo") ?? contratosCliente[0];
              const pagosOk = pagosCliente.filter(p => p.estado === "Confirmado");
              const recolecciones = gestionesCliente.filter(g => g.tipo === "recoleccion").length;
              const r: { k: string; v: string; tono?: string }[] = [];
              if (ct?.motor_v2 && (ct.total_cajas ?? 0) > 0) r.push({ k: "Va en la cuota", v: `${ct.cajas_pagadas ?? 0} de ${ct.total_cajas}` });
              r.push({ k: "Pagos hechos", v: String(pagosOk.length) });
              r.push({ k: "Ahorro", v: `$ ${Math.round(ct ? ahorroTotal(ct) : 0).toLocaleString("es-CO")}`, tono: "ok" });
              r.push({ k: "Veces recogida la moto", v: String(recolecciones), tono: recolecciones > 0 ? "bad" : "ok" });
              return r;
            })()}
          />
        </div>
      )}

      {/* ── Tab: Resumen ── */}
      {tab === "resumen" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Referidos progress */}
          {proximoHito && (
            <Card>
              <SectionTitle>Programa de referidos</SectionTitle>
              <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: "var(--warn-ink)" }}>{refConfirmados}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 6 }}>
                    Próximo premio: <strong style={{ color: "var(--warn-ink)" }}>{proximoHito.premio}</strong> ({proximoHito.n - refConfirmados} referido{proximoHito.n - refConfirmados !== 1 ? "s" : ""} más)
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: "var(--warn-soft)", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 999, width: `${Math.min(100, (refConfirmados / proximoHito.n) * 100)}%`, background: "var(--warn2)", transition: "width 0.5s" }} />
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {REFERIDOS_HITOS.map(h => (
                  <div key={h.n} style={{
                    padding: "6px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600,
                    background: refConfirmados >= h.n ? "var(--ok-soft)" : "var(--soft)",
                    color: refConfirmados >= h.n ? "var(--ok-ink)" : "var(--faint)",
                    border: refConfirmados >= h.n ? "1.5px solid var(--ok)" : "1.5px solid var(--line)",
                  }}>
                    {h.n} → {h.premio}
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)", gap: 16 }}>
            <Card>
              <SectionTitle>Datos personales</SectionTitle>
              <InfoRow label="Nombre" value={<span style={{ textTransform: "uppercase" }}>{cliente.nombre}</span>} />
              <InfoRow label="Cédula" value={cliente.cedula} mono />
              <InfoRow label="Edad" value={textoEdad(cliente.fecha_nacimiento, hoyISO())} />
              {/* D-099: el rastro de la autorización de edad (quién, cuándo y por qué). */}
              {excepcionEdadDe(cliente.cedula) && (
                <AvisoExcepcionEdad texto="Autorizado por excepción (menor de 22)" excepcion={excepcionEdadDe(cliente.cedula)!} />
              )}
              <InfoRow label="Teléfono" value={cliente.telefono || "—"} />
              <InfoRow label="WhatsApp" value={cliente.mismo_whatsapp ? cliente.telefono : (cliente.whatsapp || "—")} />
              <InfoRow label="Dirección" value={cliente.direccion || "—"} />
              <InfoRow label="Fuente de llegada" value={cliente.fuente_llegada || "—"} />
              <InfoRow label="Registrado" value={fmtFecha(cliente.created_at)} />
              {/* No pagó base: la hereda del contrato que le ceden. Se dice explícito para que
                  nadie lo lea como un cliente al que se le olvidó cobrar la base. */}
              {cliente.ingreso_por_cesion && (
                <InfoRow
                  label="Cómo ingresó"
                  value={
                    <span style={{ color: cesionPendienteDeCliente(cliente, cesiones) ? "var(--warn-ink)" : "var(--ok-ink)", fontWeight: 700 }}>
                      {cesionPendienteDeCliente(cliente, cesiones)
                        ? "Por cesión — pendiente de que le pasen el contrato"
                        : "Por cesión de contrato (no pagó base)"}
                    </span>
                  }
                />
              )}
              {(cliente.ingreso_inicial ?? 0) > 0 && (
                <>
                  <InfoRow label="Base inicial entregada" value={`$ ${fmt(cliente.ingreso_inicial ?? 0)}`} />
                  <button
                    onClick={() => setReciboBase(buildTicketBaseInicial(cliente.nombre, cliente.cedula, cliente.ingreso_inicial ?? 0, profile?.nombre ?? "", cliente.created_at.slice(0, 10)))}
                    style={{ marginTop: 10, width: "100%", background: "var(--accent-soft)", color: "var(--accent-ink)", border: "none", borderRadius: 10, padding: "9px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
                  >
                    🖨️ Recibo de base inicial
                  </button>
                </>
              )}
            </Card>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {cliente.acompanante_nombre && (
                <Card>
                  <SectionTitle>Acompañante</SectionTitle>
                  <InfoRow label="Nombre" value={<span style={{ textTransform: "uppercase" }}>{cliente.acompanante_nombre}</span>} />
                  <InfoRow label="Cédula" value={cliente.acompanante_cedula || "—"} mono />
                  <InfoRow label="Teléfono" value={cliente.acompanante_telefono || "—"} />
                </Card>
              )}

              {(cliente.referido_por_nombre || cliente.referido_por_cedula) && (
                <Card>
                  <SectionTitle>Referido por</SectionTitle>
                  <InfoRow label="Nombre" value={<span style={{ textTransform: "uppercase" }}>{cliente.referido_por_nombre || "—"}</span>} />
                  <InfoRow label="Cédula" value={cliente.referido_por_cedula || "—"} mono />
                </Card>
              )}

              {contratoActivo && motoActiva && (
                <Card borderColor="var(--accent)">
                  <SectionTitle>Moto asignada</SectionTitle>
                  <button
                    onClick={() => onNavigate("ficha_moto", motoActiva.id)}
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "left", width: "100%" }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent)", letterSpacing: 1 }}>{motoActiva.placa}</div>
                    <div style={{ fontSize: 14, color: "var(--muted2)", fontWeight: 600 }}>{motoActiva.marca} {motoActiva.modelo}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{motoActiva.grupo}</div>
                  </button>
                  {/* Durante un préstamo, la «moto asignada» de arriba es la PRESTADA: el recuadro lo dice. */}
                  <RecuadroPrestada contratoId={contratoActivo.id} prestamos={prestamosReemplazo} motos={motos} pagos={pagos} marginTop={8} />
                </Card>
              )}
            </div>
          </div>

          {cliente.excepcion_documental && (
            <Card borderColor="var(--warn2)">
              <div style={{ fontSize: 13, color: "var(--warn-ink)", fontWeight: 600 }}>
                Excepcion documental: {cliente.excepcion_motivo}
                {cliente.excepcion_plazo && <span style={{ marginLeft: 8, fontWeight: 400 }}>Plazo: {fmtFecha(cliente.excepcion_plazo)}</span>}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── Tab: Contrato ── */}
      {tab === "contrato" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {contratosCliente.length === 0 ? (
            <Card>
              <div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>📄</div>
                <div style={{ fontWeight: 700 }}>Sin contrato activo</div>
              </div>
            </Card>
          ) : contratosCliente.map(c => {
            const moto = c.moto_id ? motos.find(m => m.id === c.moto_id) : null;
            const ESTADO_C: Record<string, { bg: string; color: string }> = {
              Activo: { bg: "var(--ok-soft)", color: "var(--ok-ink)" },
              "En proceso": { bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
              Finalizado: { bg: "var(--line)", color: "var(--muted2)" },
              Cancelado: { bg: "var(--bad-soft)", color: "var(--bad-ink)" },
              Suspendido: { bg: "var(--warn-soft)", color: "var(--warn-ink)" },
            };
            const ec = ESTADO_C[c.estado] ?? { bg: "var(--line)", color: "var(--muted2)" };
            const pagosContrato = pagos.filter(p => p.contrato_id === c.id && p.estado === "Confirmado" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0);
            const ahorro = ahorroTotal(c);
            const isActive = c.estado === "Activo";
            return (
              <Card key={c.id} borderColor={ec.color}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                  <div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                      <Badge bg={ec.bg} color={ec.color}>{c.estado}</Badge>
                      <Badge bg="var(--soft)" color="var(--muted2)">{c.forma_pago}</Badge>
                      {c.dia_pago && <Badge bg="var(--soft)" color="var(--muted)">Pago: {formatDiaPago(c)}</Badge>}
                    </div>
                    {moto ? (
                      <button
                        onClick={() => onNavigate("ficha_moto", moto.id)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 700, fontSize: 16, padding: 0, letterSpacing: 0.5 }}
                      >
                        {moto.placa} — {moto.marca} {moto.modelo}
                      </button>
                    ) : (
                      <div style={{ fontWeight: 700, color: "var(--muted)", fontSize: 14 }}>Sin moto asignada</div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "var(--ok-ink)" }}>${fmt(pagosContrato)}</div>
                    <div style={{ fontSize: 11, color: "var(--faint)" }}>total pagado</div>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 12 }}>
                  {c.fecha_entrega && (
                    <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--soft2)" }}>
                      <div style={{ fontSize: 10, color: "var(--faint)", textTransform: "uppercase", fontWeight: 700 }}>Fecha entrega</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginTop: 2 }}>{fmtFecha(c.fecha_entrega)}</div>
                    </div>
                  )}
                  {c.valor_semanal > 0 && (
                    <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--soft2)" }}>
                      <div style={{ fontSize: 10, color: "var(--faint)", textTransform: "uppercase", fontWeight: 700 }}>Valor período</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginTop: 2 }}>${fmt(c.valor_semanal)}</div>
                    </div>
                  )}
                  {c.tarifa_diaria && (
                    <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--soft2)" }}>
                      <div style={{ fontSize: 10, color: "var(--faint)", textTransform: "uppercase", fontWeight: 700 }}>Tarifa diaria</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginTop: 2 }}>${fmt(c.tarifa_diaria)}</div>
                    </div>
                  )}
                </div>

                {c.tipo_ruta === "diario" && isActive && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--muted)", marginBottom: 5 }}>
                      <span>Ahorro acumulado hacia base inicial</span>
                      <strong style={{ color: ahorro >= 510000 ? "var(--ok-ink)" : "var(--text)" }}>${fmt(ahorro)} / $510.000 ({Math.min(100, Math.round((ahorro / 510000) * 100))}%)</strong>
                    </div>
                    <div style={{ height: 8, borderRadius: 999, background: "var(--line)", overflow: "hidden" }}>
                      <div style={{
                        height: "100%", borderRadius: 999,
                        width: `${Math.min(100, (ahorro / 510000) * 100)}%`,
                        background: ahorro >= 510000 ? "var(--ok)" : "var(--accent)",
                        transition: "width 0.5s",
                      }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--faint)", marginTop: 5 }}>
                      <span>De inicio: ${fmt(c.ahorro_apertura ?? 0)}</span>
                      <span>Por pagos: ${fmt(c.ahorro_acumulado ?? 0)}</span>
                    </div>
                    {ahorro >= 510000 && (
                      <div style={{ marginTop: 8, padding: "6px 12px", borderRadius: 8, background: "var(--ok-soft)", fontSize: 12, fontWeight: 700, color: "var(--ok-ink)" }}>
                        Base completada — listo para cambio de contrato
                      </div>
                    )}
                  </div>
                )}

                {/* Documentos del contrato (PDFs firmados) */}
                <div style={{ marginTop: 12, borderTop: "1px solid var(--soft)", paddingTop: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 8 }}>Documentos</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {[
                      { url: c.contrato_pdf_url, label: "Contrato firmado" },
                      { url: c.pagare_pdf_url, label: "Pagaré firmado" },
                      { url: c.certificado_pdf_url, label: "Certificado de conocimiento" },
                      { url: c.acta_entrega_pdf_url, label: "Acta de entrega" },
                    ].map((d, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 10, background: "var(--soft2)", border: "1px solid var(--line)" }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--muted2)", minWidth: 0 }}>{d.label}</span>
                        {d.url ? (
                          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                            {/* Enlace FIRMADO (19-sep-2026): estas son cédulas y recibos de 269
                                clientes en un bucket público — el enlace directo los deja abiertos
                                a cualquiera, para siempre, aunque viaje por WhatsApp. Se conserva
                                el `<a>` para no cambiar ni un píxel; solo se intercepta el clic. */}
                            <a href={d.url} target="_blank" rel="noopener noreferrer"
                               onClick={e => { e.preventDefault(); abrirDocumento(d.url); }}
                               style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", textDecoration: "none", padding: "4px 10px", borderRadius: 8, background: "var(--accent-soft)" }}>👁 Ver</a>
                            <a href={`${d.url}?download`}
                               onClick={e => { e.preventDefault(); descargarDocumento(d.url); }}
                               style={{ fontSize: 12, fontWeight: 700, color: "var(--ok-ink)", textDecoration: "none", padding: "4px 10px", borderRadius: 8, background: "var(--ok-soft)" }}>⬇ Descargar</a>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--warn-ink)", background: "var(--warn-soft)", borderRadius: 999, padding: "2px 8px", flexShrink: 0 }}>Falta</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Tab: Pagos ── */}
      {tab === "pagos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* SEMANA POR SEMANA (9-oct): cada semana con su estado y los pagos que la llenaron. */}
          {contratoLibro && (
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "minmax(0, 1fr)" }}>
              {contratosConLibro.length > 1 && (
                <div role="tablist" aria-label="Contrato" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {contratosConLibro.map(c => {
                    const sel = c.id === contratoLibro.id;
                    const placa = c.moto_id ? motos.find(m => m.id === c.moto_id)?.placa : null;
                    return (
                      <button key={c.id} role="tab" aria-selected={sel} onClick={() => setContratoLibroId(c.id)}
                        style={{ minHeight: 36, padding: "0 12px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: sel ? 600 : 500,
                          border: "1px solid " + (sel ? "var(--accent-line)" : "var(--line2)"), background: sel ? "var(--accent-soft)" : "transparent", color: sel ? "var(--accent-ink)" : "var(--text)" }}>
                        {placa ?? "Sin moto"} · {c.estado}
                      </button>
                    );
                  })}
                </div>
              )}
              {/* Con su acuerdo y sus deudas: los días en mora del libro son los de Cartera (10-oct). */}
              <LibroSemanas contrato={contratoLibro} pagos={pagos} isMobile={isMobile}
                convenioACobrar={elegirConvenioPorCobrar(convenios, contratoLibro.id)}
                deudasPendientes={deudas.filter(d => d.contrato_id === contratoLibro.id && d.estado === "pendiente")} />
            </div>
          )}
          {/* KPIs */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
            {[
              // Los tres cuentan PLATA QUE ENTRÓ: los movimientos internos (saldo a favor
              // aplicado, semana adelantada de la base) quedan fuera — esa plata ya se contó
              // el día que el cliente la entregó.
              { label: "Confirmados", val: pagosCliente.filter(p => p.estado === "Confirmado" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0), color: "var(--ok-ink)", bg: "var(--ok-soft)" },
              { label: "Efectivo", val: pagosCliente.filter(p => p.estado === "Confirmado" && p.metodo === "Efectivo" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0), color: "var(--ok-ink)", bg: "var(--ok-soft)" },
              { label: "Transferencia", val: pagosCliente.filter(p => p.estado === "Confirmado" && p.metodo === "Transferencia" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0), color: "var(--accent-ink)", bg: "var(--accent-soft3)" },
              { label: "Pendientes", val: pagosCliente.filter(p => p.estado === "Pendiente").reduce((s, p) => s + p.valor, 0), color: "var(--warn-ink)", bg: "var(--warn-soft)" },
            ].map(kpi => (
              <div key={kpi.label} style={{ background: kpi.bg, borderRadius: 14, padding: "12px 14px" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: kpi.color, textTransform: "uppercase", marginBottom: 4 }}>{kpi.label}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: kpi.color }}>${fmt(kpi.val)}</div>
              </div>
            ))}
          </div>

          {pagosCliente.length === 0 ? (
            <Card><div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>Sin pagos registrados.</div></Card>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {pagosCliente.map(p => {
                const c = contratos.find(ct => ct.id === p.contrato_id);
                const moto = c?.moto_id ? motos.find(m => m.id === c.moto_id) : null;
                const estadoP = p.estado === "Confirmado" ? { bg: "var(--ok-soft)", color: "var(--ok-ink)" } : p.estado === "Pendiente" ? { bg: "var(--warn-soft)", color: "var(--warn-ink)" } : { bg: "var(--bad-soft)", color: "var(--bad-ink)" };
                return (
                  <div key={p.id} style={{ background: "var(--card)", borderRadius: 14, padding: "13px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", boxShadow: "0 1px 4px rgba(15,23,42,0.06)" }}>
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{fmtFechaLarga(p.fecha)}</div>
                      {moto && (
                        <button onClick={() => onNavigate("ficha_moto", moto.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 600, fontSize: 12, padding: 0 }}>
                          {moto.placa}
                        </button>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <Badge bg={p.metodo === "Efectivo" ? "var(--ok-soft)" : "var(--accent-soft3)"} color={p.metodo === "Efectivo" ? "var(--ok-ink)" : "var(--accent-ink)"}>{p.metodo}</Badge>
                      <Badge bg={estadoP.bg} color={estadoP.color}>{p.estado}</Badge>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", textAlign: "right", minWidth: 90 }}>
                      ${fmt(p.valor)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Visitas ── */}
      {tab === "visitas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {visitasCliente.length === 0 ? (
            <Card><div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>Sin visitas registradas.</div></Card>
          ) : visitasCliente.map((v, idx) => {
            const rColor = v.resultado === "Aprobado" ? "var(--ok-ink)" : v.resultado === "Rechazado" ? "var(--bad-ink)" : "var(--warn-ink)";
            const rBg = v.resultado === "Aprobado" ? "var(--ok-soft)" : v.resultado === "Rechazado" ? "var(--bad-soft)" : "var(--warn-soft)";
            const borderC = v.resultado === "Aprobado" ? "var(--ok)" : v.resultado === "Rechazado" ? "var(--bad)" : "var(--warn2)";
            return (
              <div key={v.id} style={{ display: "flex", gap: 0 }}>
                {/* Timeline line */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 16 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: rBg, border: `2px solid ${borderC}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontWeight: 700, fontSize: 13, color: rColor }}>
                    {idx + 1}
                  </div>
                  {idx < visitasCliente.length - 1 && (
                    <div style={{ width: 2, flex: 1, background: "var(--line)", marginTop: 4, minHeight: 20 }} />
                  )}
                </div>
                <Card borderColor={borderC}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: v.entrevista ? 14 : 0 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>Visita — {fmtFecha(v.fecha)}</div>
                      <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                        {/* Comparaba contra "Realizada", pero el sistema las guarda como
                            "Completada": TODA visita hecha salía en amarillo, como si faltara. */}
                        <Badge bg={visitaFueHecha(v) ? "var(--ok-soft)" : "var(--warn-soft)"} color={visitaFueHecha(v) ? "var(--ok-ink)" : "var(--warn-ink)"}>{v.estado}</Badge>
                        {v.resultado && <Badge bg={rBg} color={rColor}>{v.resultado}</Badge>}
                      </div>
                    </div>
                    {v.ubicacion && (
                      <div style={{ fontSize: 12, color: "var(--faint)" }}>{v.ubicacion.lat.toFixed(4)}, {v.ubicacion.lng.toFixed(4)}</div>
                    )}
                  </div>
                  {v.entrevista && (
                    <div style={{ display: "grid", gap: 0 }}>
                      {([
                        ["¿Vive allí?", v.entrevista.viveAlli],
                        ["Tiempo de residencia", v.entrevista.tiempoResidencia],
                        ["Tipo de vivienda", v.entrevista.tipoVivienda],
                        ["Composición familiar", v.entrevista.composicionFamiliar],
                        ["Estabilidad laboral", v.entrevista.estabilidadLaboral],
                        ["Observaciones", v.entrevista.observaciones],
                        ["Recomendación", v.entrevista.recomendacion],
                        ["¿Guarda la moto aquí?", v.entrevista.guardaMotoAqui],
                        ["¿Dónde guarda la moto?", v.entrevista.dondeGuardaMoto],
                        ["Condiciones del guardado", v.entrevista.condicionesGuardado],
                      ] as [string, string][]).filter(([, val]) => val).map(([k, val]) => (
                        <InfoRow key={k} label={k} value={val} />
                      ))}
                    </div>
                  )}

                  {/* Fotos de la visita */}
                  {(v.fotos?.fachada || v.fotos?.clienteFuncionario) && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                      {v.fotos.fachada && /^https?:\/\//.test(v.fotos.fachada) && (
                        <a href={v.fotos.fachada} target="_blank" rel="noreferrer" title="Fachada de la vivienda"
                           onClick={e => { e.preventDefault(); abrirDocumento(v.fotos!.fachada); }}>
                          <ImgPrivada src={v.fotos.fachada} alt="Fachada" style={{ height: 96, borderRadius: 10, objectFit: "cover", border: "2px solid var(--line)" }} />
                        </a>
                      )}
                      {v.fotos.clienteFuncionario && /^https?:\/\//.test(v.fotos.clienteFuncionario) && (
                        <a href={v.fotos.clienteFuncionario} target="_blank" rel="noreferrer" title="Cliente + funcionario"
                           onClick={e => { e.preventDefault(); abrirDocumento(v.fotos!.clienteFuncionario); }}>
                          <ImgPrivada src={v.fotos.clienteFuncionario} alt="Cliente + funcionario" style={{ height: 96, borderRadius: 10, objectFit: "cover", border: "2px solid var(--line)" }} />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Ubicación de residencia en mapa */}
                  {v.ubicacion && (
                    <div style={{ marginTop: 12 }}>
                      <a
                        href={`https://www.google.com/maps?q=${v.ubicacion.lat},${v.ubicacion.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 999, background: "var(--accent-soft)", color: "var(--accent-ink)", fontWeight: 700, fontSize: 13, textDecoration: "none" }}
                      >
                        📍 Ver dónde vive en el mapa
                      </a>
                    </div>
                  )}
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Tab: Documentos ── */}
      {tab === "documentos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)", gap: 16 }}>
          {[
            { title: "Documentos del cliente", docs: cliente.documentos_cliente, labels: DOC_LABELS },
            {
              title: "Documentos del acompañante",
              docs: cliente.documentos_acompanante,
              labels: cliente.mismo_domicilio_acompanante
                ? DOC_LABELS_ACOMPANANTE.filter(([k]) => k !== "recibo1")
                : DOC_LABELS_ACOMPANANTE,
            },
          ].map(section => {
            const total = section.labels.length;
            const ok = section.labels.filter(([k]) => section.docs[k]?.ok).length;
            return (
              <Card key={section.title}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <SectionTitle>{section.title}</SectionTitle>
                  <span style={{ fontSize: 12, fontWeight: 700, color: ok === total ? "var(--ok-ink)" : "var(--warn-ink)", background: ok === total ? "var(--ok-soft)" : "var(--warn-soft)", padding: "3px 10px", borderRadius: 999 }}>
                    {ok}/{total}
                  </span>
                </div>
                {section.title === "Documentos del acompañante" && cliente.mismo_domicilio_acompanante && (
                  <div style={{ marginBottom: 10, padding: "8px 12px", borderRadius: 10, background: "var(--accent-soft4)", border: "1px solid var(--accent-line)", fontSize: 12, color: "var(--accent-ink)", fontWeight: 600 }}>
                    ℹ️ Vive con el cliente — usa el mismo recibo público.
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {section.labels.map(([key, label]) => {
                    const item = section.docs[key];
                    const isOk = item?.ok === true;
                    return (
                      <div key={key} style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
                        borderRadius: 10, background: isOk ? "var(--ok-soft)" : "#fef9f9",
                        border: `1.5px solid ${isOk ? "var(--ok-line)" : "var(--bad-line)"}`,
                      }}>
                        <div style={{
                          width: 22, height: 22, borderRadius: "50%",
                          background: isOk ? "var(--ok)" : "var(--bad-soft)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 12, fontWeight: 700, color: isOk ? "var(--card)" : "var(--bad-ink)",
                          flexShrink: 0,
                        }}>
                          {isOk ? "✓" : "✗"}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600, color: isOk ? "var(--ok-ink)" : "var(--bad-ink)", flex: 1 }}>{label}</span>
                        {item?.file && (
                          <a href={item.file} target="_blank" rel="noreferrer"
                             onClick={e => { e.preventDefault(); abrirDocumento(item.file); }}
                             style={{ fontSize: 11, color: "var(--accent)", fontWeight: 600 }}>Ver</a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Las actas de entrega y recibo, una lista por contrato (D-066, 15-dic). */}
        {contratosCliente.map(c => (
          <Card key={`actas-${c.id}`}>
            <SectionTitle>
              Actas de entrega y recibo
              {contratosCliente.length > 1 && placaDeContrato(c.id) && (
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>· contrato de la {placaDeContrato(c.id)}</span>
              )}
            </SectionTitle>
            <ActasDelContrato contratoId={c.id} isMobile={isMobile} />
          </Card>
        ))}

        {(cliente.autorizacion_datos_firma_url || cliente.autorizacion_datos_huella_url) && (
          <Card>
            <SectionTitle>Autorización de datos</SectionTitle>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
              {cliente.autorizacion_datos_firma_url && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 4 }}>Firma</div>
                  <img
                    src={cliente.autorizacion_datos_firma_url}
                    alt="Firma"
                    onClick={() => setImagenAmpliada(cliente.autorizacion_datos_firma_url)}
                    style={{ width: 100, height: 100, objectFit: "contain", background: "var(--soft2)", border: "1px solid var(--line)", borderRadius: 10, cursor: "pointer" }}
                  />
                </div>
              )}
              {cliente.autorizacion_datos_huella_url && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 4 }}>Huella</div>
                  <img
                    src={cliente.autorizacion_datos_huella_url}
                    alt="Huella"
                    onClick={() => setImagenAmpliada(cliente.autorizacion_datos_huella_url)}
                    style={{ width: 100, height: 100, objectFit: "contain", background: "var(--soft2)", border: "1px solid var(--line)", borderRadius: 10, cursor: "pointer" }}
                  />
                </div>
              )}
            </div>
            <div
              onClick={() => imprimirAutorizacionDatos(cliente)}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, color: "var(--accent)" }}
            >
              🖨️ Imprimir / Guardar PDF
            </div>
          </Card>
        )}
        </div>
      )}

      {/* ── Tab: Deudas ── */}
      {tab === "deudas" && (
        <DeudasConHistoria
          deudas={deudasCliente}
          convenios={conveniosCliente}
          contratoIds={contratosCliente.map(c => c.id)}
          isMobile={isMobile}
          placaDe={contratosCliente.length > 1 ? placaDeContrato : undefined}
          filtroNota={notaEsDeSuTramo}
        />
      )}

      {/* ── Tab: Convenios ── */}
      {tab === "convenios" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {conveniosCliente.length === 0 ? (
            <Card><div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>Sin convenios registrados.</div></Card>
          ) : conveniosCliente.map(cv => {
            const ec = cv.estado === "activo" ? { bg: "var(--accent-soft3)", color: "var(--accent-ink)" } : cv.estado === "cumplido" ? { bg: "var(--ok-soft)", color: "var(--ok-ink)" } : cv.estado === "incumplido" ? { bg: "var(--bad-soft)", color: "var(--bad-ink)" } : { bg: "var(--soft)", color: "var(--muted2)" };
            const pct = cv.numero_cuotas > 0 ? Math.round((cv.cuotas_pagadas / cv.numero_cuotas) * 100) : 0;
            return (
              <Card key={cv.id} borderColor={ec.color}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>Convenio #{cv.numero_convenio}</span>
                      <Badge bg={ec.bg} color={ec.color}>{cv.estado}</Badge>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted)" }}>{cv.concepto}</div>
                    <div style={{ fontSize: 13, color: "var(--muted2)", marginTop: 4 }}>
                      Cuota: <strong>${fmt(cv.cuota_por_periodo)}</strong> · {cv.cuotas_pagadas}/{cv.numero_cuotas} cuotas · Vence: {fmtFecha(cv.fecha_limite)}
                    </div>
                    {marcaDeFirma(cv) && (
                      <div style={{ fontSize: 12, color: "var(--accent-ink)", marginTop: 4, fontWeight: 600 }}>✍️ {marcaDeFirma(cv)}</div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    {/* Decía "deuda total" y es el monto PACTADO: no baja nunca. Mismo arreglo que
                        en Cartera — una cifra correcta con la etiqueta equivocada hace que el
                        funcionario le cobre de más a alguien que ya pagó. */}
                    <div style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>${fmt(cv.deuda_total)}</div>
                    <div style={{ fontSize: 11, color: "var(--faint)" }}>total del acuerdo</div>
                  </div>
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
                    <span>Progreso</span>
                    <span>{pct}%</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: "var(--line)", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 999, width: `${pct}%`, background: ec.color, transition: "width 0.5s" }} />
                  </div>
                </div>
                <div style={{ marginTop: 12, borderTop: "1px solid var(--soft)", paddingTop: 10, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                  <div
                    onClick={() => {
                      const contratoCv = contratosCliente.find(c => c.id === cv.contrato_id);
                      const moto = motos.find(m => m.id === contratoCv?.moto_id) ?? null;
                      // El acuerdo de pago es un documento que el cliente FIRMA: solo puede
                      // listar deuda exigible. Las 'en_convenio' ya las cubre este mismo convenio.
                      const deudasContrato = deudasCliente.filter(d => d.contrato_id === cv.contrato_id && d.estado === "pendiente");
                      imprimirAcuerdoPago(cliente, moto, deudasContrato, cv, contratoCv ? infoFinContrato(contratoCv) : undefined);
                    }}
                    style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, color: "var(--ok-ink)" }}
                  >
                    🖨️ Imprimir acuerdo de pago / Guardar PDF
                  </div>
                  {puedeEliminarConvenio && (
                    <div
                      onClick={() => handleEliminarConvenio(cv.id, cv.numero_convenio)}
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: borrandoConvenio ? "wait" : "pointer", fontSize: 13, fontWeight: 700, color: "var(--bad-ink)", opacity: borrandoConvenio === cv.id ? 0.6 : 1 }}
                    >
                      {borrandoConvenio === cv.id ? "Eliminando…" : "🗑️ Eliminar (creado por error)"}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Tab: Gestiones ── */}
      {tab === "gestiones" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {gestionesCliente.length === 0 ? (
            <Card><div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>Sin gestiones de cobro registradas.</div></Card>
          ) : gestionesCliente.map(g => {
            const gc = GESTION_COLORS[g.tipo] ?? { bg: "var(--soft)", color: "var(--muted)" };
            return (
              <div key={g.id} style={{ background: "var(--card)", borderRadius: 12, padding: "13px 16px", display: "flex", gap: 12, alignItems: "flex-start", boxShadow: "0 1px 4px rgba(15,23,42,0.06)" }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: gc.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: gc.color, textAlign: "center", lineHeight: 1.2 }}>{TIPO_GESTION_LABEL[g.tipo]?.slice(0, 4) ?? "—"}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{TIPO_GESTION_LABEL[g.tipo] ?? g.tipo}</span>
                    <span style={{ fontSize: 12, color: "var(--faint)" }}>{fmtFecha(g.fecha)}</span>
                  </div>
                  {g.resultado && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 3 }}>{g.resultado}</div>}
                  {g.plazo_extra_dias && (
                    <div style={{ fontSize: 12, color: "var(--warn-ink)", marginTop: 3, fontWeight: 600 }}>
                      Plazo extra: {g.plazo_extra_dias} días — {g.plazo_extra_motivo}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox para ampliar foto de perfil / firma / huella */}
      {imagenAmpliada && (
        <div
          onClick={() => setImagenAmpliada(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(15,23,42,0.85)",
            zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
          }}
        >
          <img
            src={imagenAmpliada}
            alt="Ampliada"
            style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 12, background: "var(--card)", objectFit: "contain" }}
          />
        </div>
      )}

      {reciboBase && <ReciboBaseModal datos={reciboBase} onCerrar={() => setReciboBase(null)} />}
    </div>
  );
}
