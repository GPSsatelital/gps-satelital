import React, { useEffect, useMemo, useState } from "react";
import ImgPrivada from "../components/ImgPrivada";
import { supabase } from "../lib/supabase";
import ModalVisita from "../components/ModalVisita";
import {
  useClientes,
  documentosListos,
  emptyDocs,
  type Cliente,
  type ClienteEstado,
  type DocumentoFlags,
  type NuevoCliente,
  type RutaContrato,
} from "../hooks/useClientes";
import { useSubadmins } from "../hooks/useSubadmins";
import { useVisitas, type Visita } from "../hooks/useVisitas";
import { useContratos } from "../hooks/useContratos";
import { useMotos, type GrupoMoto } from "../hooks/useMotos";
import { useGrupos } from "../hooks/useGrupos";
import { useAuth } from "../contexts/AuthContext";
import { hoyISO, fmtFechaCorta } from "../utils/fecha";
import { ReciboBaseModal, buildTicketBaseInicial, type TicketData } from "../components/TicketTermico";
import ModalDevolucionBase from "../components/ModalDevolucionBase";
import SelectorCuentaBanco from "../components/SelectorCuentaBanco";
import { useAbonosBase } from "../hooks/useAbonosBase";
import { useScope } from "../contexts/SubadminScopeContext";
import { useBackGuard } from "../contexts/BackNav";
import MoneyInput from "../components/MoneyInput";
import CanvasFirma from "../components/CanvasFirma";
import LectorHuella from "../components/LectorHuella";
import FotoPerfil from "../components/FotoPerfil";
import { ListBox, ItemLista } from "../components/ListaEstandar";
import FotoCliente from "../components/FotoCliente";
import { Chip, Badge, type BadgeTone } from "../components/atomos";
import { abrirDocumento } from "../lib/storagePrivado";
import { useCedulasEquipo } from "../hooks/useCedulasEquipo";
import { alEscogerDelEquipo, tarjetaLlenadaPorLaApp, ROLES_QUE_VEN_CEDULAS_EQUIPO } from "../utils/referidoEquipo";
import { problemaNacimiento, problemaIngreso, entraPorExcepcion, soloDigitos, textoEdad, edadEnAnios } from "../utils/edad";
import { useExcepcionesEdad, type ExcepcionEdad } from "../hooks/useExcepcionesEdad";
import { AvisoExcepcionEdad, BotonAutorizarMenor22, ModalAutorizarMenor22 } from "../components/ExcepcionEdad";
import { usePrestadas } from "../hooks/usePrestadas";
import { etiquetaPrestada } from "../components/marcasPrestamo";


const labelStyle: React.CSSProperties = { marginBottom: 6, fontSize: 14, fontWeight: 600, color: "var(--muted2)" };
const inputStyle: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid var(--line2)", outline: "none", fontSize: 14, boxSizing: "border-box" };
const card: React.CSSProperties = { background: "var(--card)", borderRadius: 16, padding: 16, boxShadow: "0 10px 30px rgba(15,23,42,0.08)" };
const primaryBtn: React.CSSProperties = { background: "linear-gradient(90deg, var(--accent) 0%, var(--ok2) 100%)", color: "#0f172a", border: "none", borderRadius: 8, padding: "10px 16px", fontWeight: 600, cursor: "pointer" };
const secondaryBtn: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line2)", borderRadius: 8, padding: "10px 16px", fontWeight: 600, cursor: "pointer", color: "var(--muted2)" };


// 19-sep-2026: decía un día MENOS. `new Date("2026-09-14")` se lee como medianoche UTC y en
// Colombia (UTC−5) eso cae el 13 a las 7 pm. `fmtFechaCorta` le pone la hora local antes de
// convertir — misma cuenta, un solo lugar (ver `utils/fecha.ts`).
function formatDate(date: string | null) {
  if (!date) return "Sin registrar";
  return fmtFechaCorta(date);
}

function getToday() {
  return hoyISO();
}

const COLORES_ESTADO_CLIENTE: Record<ClienteEstado, { bg: string; color: string }> = {
  "En proceso": { bg: "var(--line)", color: "var(--muted2)" },
  "Listo para visita": { bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
  "Pendiente evaluación": { bg: "var(--warn-soft)", color: "var(--warn-ink)" },
  Aprobado: { bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  Rechazado: { bg: "var(--bad-soft)", color: "var(--bad-ink)" },
  Activo: { bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  "En seguimiento": { bg: "var(--accent-soft)", color: "var(--accent-ink)" },
  "En riesgo": { bg: "var(--warn-soft)", color: "var(--warn-ink)" },
  "En mora": { bg: "var(--bad-soft)", color: "var(--bad-ink)" },
  Retirado: { bg: "var(--indigo-soft)", color: "var(--violet)" },
  Egresado: { bg: "var(--ok-soft)", color: "var(--ok)" },
  "Lista negra": { bg: "var(--text)", color: "var(--soft2)" },
  "Inmovilización documentación incompleta": { bg: "var(--bad-soft)", color: "var(--bad-ink2)" },
};

// Color del riel de la fila (mismo criterio que el badge) — para que la lista
// tenga el mismo formato con riel que Motos/Cartera.
function rielCliente(estado: ClienteEstado): string {
  return COLORES_ESTADO_CLIENTE[estado]?.color ?? "var(--muted)";
}

const CLIENTE_TONE: Record<ClienteEstado, BadgeTone> = {
  "En proceso": "neutral",
  "Listo para visita": "accent",
  "Pendiente evaluación": "warn",
  Aprobado: "ok",
  Rechazado: "bad",
  Activo: "ok",
  "En seguimiento": "accent",
  "En riesgo": "warn",
  "En mora": "bad",
  Retirado: "indigo",
  Egresado: "ok",
  "Lista negra": "bad",
  "Inmovilización documentación incompleta": "bad",
};

function ClienteBadge({ estado }: { estado: ClienteEstado }) {
  return <Badge tone={CLIENTE_TONE[estado] ?? "neutral"}>{estado}</Badge>;
}

// El acompañante solo aporta cédula y recibo (sin hoja de vida, licencia ni antecedentes)
// Si vive en la misma dirección que el cliente, no se le pide recibo aparte (usa el mismo).
const DOCS_ACOMPANANTE: Array<keyof DocumentoFlags> = ["cedula", "recibo1"];
const DOCS_ACOMPANANTE_MISMO_DOMICILIO: Array<keyof DocumentoFlags> = ["cedula"];

function docsAcompanante(mismoDomicilio: boolean): Array<keyof DocumentoFlags> {
  return mismoDomicilio ? DOCS_ACOMPANANTE_MISMO_DOMICILIO : DOCS_ACOMPANANTE;
}

function documentosAcompananteListos(doc: DocumentoFlags, mismoDomicilio: boolean) {
  return docsAcompanante(mismoDomicilio).every((k) => doc[k]?.ok);
}

function DocsSummary({ doc, only, role }: { doc: DocumentoFlags; only?: Array<keyof DocumentoFlags>; role?: string }) {
  const puedeVerArchivo = role !== "SECRETARIA";
  const todos: Array<[keyof DocumentoFlags, string]> = [
    ["cedula", "Cédula"],
    ["licencia", "Licencia"],
    ["recibo1", "Recibo público"],
    ["carta", "Carta"],
    ["antecedentes", "Antecedentes"],
    ["hojaVida", "Hoja de vida"],
  ];
  const labels = only ? todos.filter(([k]) => only.includes(k)) : todos;
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {labels.map(([key, label]) => {
        // Los clientes migrados por SQL traen documentos_cliente = {} (sin las claves),
        // así que doc[key] puede ser undefined — tratarlo como "no cargado" sin romper.
        const item = doc[key] ?? { ok: false, file: null };
        const estilo: React.CSSProperties = { padding: "5px 8px", borderRadius: 999, background: item.ok ? "var(--ok-soft)" : "var(--bad-soft)", color: item.ok ? "var(--ok-ink)" : "var(--bad-ink)", fontSize: 12, fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 };
        if (item.ok && esUrl(item.file) && puedeVerArchivo) {
          return (
            <a key={key} href={item.file!} target="_blank" rel="noreferrer" style={estilo} title="Ver documento"
               onClick={e => { e.preventDefault(); abrirDocumento(item.file); }}>
              {label} 🔍
            </a>
          );
        }
        return <span key={key} style={estilo}>{label}</span>;
      })}
    </div>
  );
}

function esUrl(s: string | null): boolean {
  return !!s && /^https?:\/\//.test(s);
}

function DocsChecklist({ doc, onChange, only, carpeta, subir }: {
  doc: DocumentoFlags;
  onChange: (next: DocumentoFlags) => void;
  only?: Array<keyof DocumentoFlags>;
  carpeta: string;
  subir: (file: File, carpeta: string, docKey: string) => Promise<{ url: string | null; error: string | null }>;
}) {
  const [subiendo, setSubiendo] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<{ key: string; msg: string } | null>(null);
  const todos: Array<[keyof DocumentoFlags, string]> = [
    ["cedula", "Cédula"],
    ["licencia", "Licencia (opcional)"],
    ["recibo1", "Recibo público"],
    ["carta", "Carta"],
    ["antecedentes", "Antecedentes"],
    ["hojaVida", "Hoja de vida"],
  ];
  const labels = only ? todos.filter(([k]) => only.includes(k)) : todos;

  async function setDocumento(key: keyof DocumentoFlags, file: File | undefined) {
    if (!file) return;
    setErrorKey(null);
    setSubiendo(key);
    const { url, error } = await subir(file, carpeta, key);
    setSubiendo(null);
    if (error || !url) { setErrorKey({ key, msg: error || "No se pudo subir" }); return; }
    onChange({ ...doc, [key]: { ok: true, file: url } });
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {labels.map(([key, label]) => (
        <div key={key} style={{ padding: 12, borderRadius: 14, background: "var(--soft2)", border: "1px solid var(--line)" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--muted2)", marginBottom: 8 }}>{label}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", padding: "7px 14px", borderRadius: 10, background: "var(--accent)", color: "var(--card)", fontWeight: 700, fontSize: 13 }}>
              📷 Cámara
              <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => setDocumento(key, e.target.files?.[0])} />
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", padding: "7px 14px", borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent-ink)", fontWeight: 700, fontSize: 13 }}>
              🖼 Galería
              <input type="file" accept="image/*,.pdf,.doc,.docx" style={{ display: "none" }} onChange={(e) => setDocumento(key, e.target.files?.[0])} />
            </label>
          </div>
          {subiendo === key ? (
            <div style={{ marginTop: 8, fontSize: 12, color: "var(--accent)", fontWeight: 700 }}>Subiendo…</div>
          ) : errorKey?.key === key ? (
            <div style={{ marginTop: 8, fontSize: 12, color: "var(--bad-ink)", fontWeight: 700 }}>⛔ {errorKey.msg}</div>
          ) : doc[key]?.ok ? (
            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>
                {esUrl(doc[key]?.file ?? null) ? (
                  <a href={doc[key]!.file!} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}
                     onClick={e => { e.preventDefault(); abrirDocumento(doc[key]!.file); }}>✔ Ver documento cargado</a>
                ) : (
                  <span style={{ color: "var(--ok)" }}>✔ Cargado</span>
                )}
              </div>
              <button
                onClick={() => onChange({ ...doc, [key]: { ok: false, file: null } })}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, fontWeight: 700, color: "var(--bad-ink)", padding: 0 }}
              >
                🗑️ Quitar / volver a intentar
              </button>
            </div>
          ) : (
            <div style={{ marginTop: 8, fontSize: 12, color: "var(--bad-ink)" }}>Documento pendiente</div>
          )}
        </div>
      ))}
    </div>
  );
}

function documentosFaltantes(cliente: Cliente) {
  const labels: Array<[keyof DocumentoFlags, string, "Cliente" | "Acompañante"]> = [
    ["cedula", "Cédula", "Cliente"],
    ["recibo1", "Recibo público", "Cliente"],
    ["carta", "Carta", "Cliente"],
    ["antecedentes", "Antecedentes", "Cliente"],
    ["hojaVida", "Hoja de vida", "Cliente"],
    ["cedula", "Cédula", "Acompañante"],
    ...(cliente.mismo_domicilio_acompanante ? [] : [["recibo1", "Recibo público", "Acompañante"] as [keyof DocumentoFlags, string, "Cliente" | "Acompañante"]]),
  ];
  return labels.filter(([key, , owner]) => {
    const doc = owner === "Cliente" ? cliente.documentos_cliente : cliente.documentos_acompanante;
    // doc[key] puede faltar en clientes migrados (documentos = {}) → cuenta como faltante.
    return !doc[key]?.ok;
  });
}

function plazoVencido(cliente: Cliente) {
  if (!cliente.excepcion_documental || !cliente.excepcion_plazo) return false;
  return cliente.excepcion_plazo < getToday();
}

function estadoVisual(cliente: Cliente): ClienteEstado {
  if (plazoVencido(cliente) && documentosFaltantes(cliente).length > 0) {
    return "Inmovilización documentación incompleta";
  }
  return cliente.estado;
}

function calcularEstado(docCliente: DocumentoFlags, docAcompanante: DocumentoFlags, mismoDomicilioAcompanante: boolean): ClienteEstado {
  if (documentosListos(docCliente) && documentosAcompananteListos(docAcompanante, mismoDomicilioAcompanante)) return "Listo para visita";
  return "En proceso";
}

function emptyForm(): NuevoCliente {
  return {
    nombre: "",
    cedula: "",
    fecha_nacimiento: null,
    direccion: "",
    fuente_llegada: "",
    referido_por_funcionario: null,
    telefono: "",
    mismo_whatsapp: true,
    whatsapp: "",
    acompanante_nombre: "",
    acompanante_cedula: "",
    acompanante_telefono: "",
    mismo_domicilio_acompanante: false,
    documentos_cliente: emptyDocs(),
    documentos_acompanante: emptyDocs(),
    estado: "En proceso",
    ruta_contrato: "diario",
    ingreso_inicial: null,
    ingreso_por_cesion: false,
    referido_por_cedula: "",
    referido_por_nombre: "",
    autorizacion_datos_firma_url: null,
    autorizacion_datos_huella_url: null,
    acompanante_huella_url: null,
    autorizacion_datos_fecha: null,
    foto_perfil_url: null,
  };
}

const INGRESO_MINIMO = 100000;
const INGRESO_IDEAL = 280500; // 55% de la base inicial de $510.000

const PREMIOS_REFERIDOS = [
  { hito: 2, premio: "Par de guantes de manejo" },
  { hito: 5, premio: "Intercomunicador" },
  { hito: 10, premio: "Casco" },
  { hito: 17, premio: "Combo completo" },
];

function calcularPremioReferidos(confirmados: number) {
  const alcanzados = PREMIOS_REFERIDOS.filter((p) => confirmados >= p.hito);
  const siguiente = PREMIOS_REFERIDOS.find((p) => confirmados < p.hito);
  return { alcanzados, siguiente };
}

function calcularSemaforo(cliente: Cliente, visitas: Visita[]) {
  const visita = visitas.filter((v) => v.cliente_id === cliente.id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];

  if (!visita) return { icono: "🔴", texto: "Sin visita", color: "var(--bad-ink)", bg: "var(--bad-soft)" };

  const viveAlli = visita.entrevista.viveAlli === "Sí";
  const tieneGps = !!visita.ubicacion;
  const tieneFoto = !!visita.fotos.clienteFuncionario || !!visita.fotos.fachada;

  if (!viveAlli || (!tieneGps && !tieneFoto)) return { icono: "🔴", texto: "Riesgo alto", color: "var(--bad-ink)", bg: "var(--bad-soft)" };

  const score = [viveAlli, tieneGps, tieneFoto].filter(Boolean).length;
  if (score === 3) return { icono: "🟢", texto: "Riesgo bajo", color: "var(--ok-ink)", bg: "var(--ok-soft)" };
  return { icono: "🟡", texto: "Revisar", color: "var(--warn-ink)", bg: "var(--warn-soft)" };
}

const FILTROS_CLIENTE = [
  { label: "Todos", filter: "" },
  { label: "En proceso", filter: "En proceso" },
  { label: "Listos visita", filter: "Listo para visita" },
  { label: "Pend. evaluación", filter: "Pendiente evaluación" },
  { label: "Aprobados", filter: "Aprobado" },
  { label: "Activos", filter: "Activo" },
  { label: "Clientes en riesgo", filter: "mora" },
  { label: "Rechazados", filter: "Rechazado" },
];

function PanelAprobacion({ clientes, visitas, role, onAprobar, onRepetir, onRechazar, onAsignarVisita, subadmins }: {
  clientes: Cliente[];
  visitas: Visita[];
  role: string;
  onAprobar: (clienteId: string, visitaId: string) => Promise<void>;
  onRepetir: (clienteId: string, visitaId: string) => Promise<void>;
  onRechazar: (clienteId: string, visitaId: string, motivo: string) => Promise<void>;
  onAsignarVisita?: (visitaId: string, subadminId: string | null) => Promise<void>;
  subadmins?: { id: string; nombre: string }[];
}) {
  const [expandido, setExpandido] = useState<string | null>(null);
  const [rechazando, setRechazando] = useState<string | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState("");
  const [procesando, setProcesando] = useState<string | null>(null);

  // Aprobar/rechazar cliente = acción "aprobar_visita" (default ADMIN, igual que antes).
  const { puede } = useAuth();
  const esAdmin = puede("aprobar_visita");

  if (clientes.length === 0) {
    return (
      <div style={{ marginTop: 20, padding: "32px 24px", background: "var(--card)", borderRadius: 16, textAlign: "center", boxShadow: "0 10px 30px rgba(15,23,42,0.08)" }}>
        <div style={{ fontSize: 32, marginBottom: 10 }}>✅</div>
        <div style={{ fontWeight: 700, color: "var(--ok-ink)" }}>No hay clientes pendientes de evaluación</div>
        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Todos los clientes han sido evaluados.</div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 20, display: "grid", gap: 14 }}>
      {clientes.map(cliente => {
        const visitasCliente = visitas.filter(v => v.cliente_id === cliente.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
        const visita = visitasCliente[0] ?? null;
        const semaforo = calcularSemaforo(cliente, visitas);
        const abierto = expandido === cliente.id;
        const esteRechazando = rechazando === cliente.id;

        return (
          <div key={cliente.id} style={{ background: "var(--card)", borderRadius: 16, boxShadow: "0 10px 30px rgba(15,23,42,0.08)", overflow: "hidden", borderLeft: `4px solid ${semaforo.color}` }}>

            {/* Header de la tarjeta */}
            <button onClick={() => setExpandido(abierto ? null : cliente.id)} style={{ width: "100%", background: "none", border: "none", cursor: "pointer", padding: "16px 20px", textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: semaforo.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                  {semaforo.icono}
                </div>
                <div style={{ minWidth: 0 }}>
                  {/* El nombre COMPLETO, en dos renglones si hace falta (dueño, 16-sep): "se mocha
                      en los laterales y no se alcanza a ver bien". Acá se lee uno por uno para
                      decidir, no se barre la lista de corrido: vale más el nombre entero que la
                      densidad. */}
                  <div style={{ fontWeight: 700, fontSize: 15, textTransform: "uppercase", color: "var(--text)", lineHeight: 1.25, wordBreak: "break-word" }}>{cliente.nombre}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                    {/* El semáforo ya está en la pastilla de la derecha: repetirlo acá solo robaba
                        el ancho que necesitan el nombre y la base. */}
                    C.C. {cliente.cedula}
                    {visita ? ` · Visita: ${new Date(visita.fecha + "T00:00:00").toLocaleDateString("es-CO")}` : " · Sin visita registrada"}
                  </div>
                  {/* CUÁNTO ENTREGÓ DE BASE — es el dato que decide si se le puede entregar moto.
                      Antes había que abrir la ficha de cada uno para verlo. */}
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 3, color: (cliente.ingreso_inicial ?? 0) > 0 ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                    Base entregada: $ {(cliente.ingreso_inicial ?? 0).toLocaleString("es-CO")}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                <span style={{ padding: "4px 10px", borderRadius: 999, background: semaforo.bg, color: semaforo.color, fontSize: 11, fontWeight: 700 }}>{semaforo.texto}</span>
                <span style={{ color: "var(--faint)", fontSize: 18 }}>{abierto ? "▲" : "▼"}</span>
              </div>
            </button>

            {/* Detalle expandido */}
            {abierto && (
              <div style={{ padding: "0 20px 20px", borderTop: "1px solid var(--soft)" }}>

                {/* Datos básicos del cliente */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginTop: 16 }}>
                  {[
                    { label: "Teléfono", value: cliente.telefono },
                    { label: "Dirección", value: cliente.direccion },
                    { label: "Ruta contrato", value: cliente.ruta_contrato === "diario" ? "Diario (ahorrando base)" : "Tiempo definido" },
                    { label: "Fuente", value: cliente.fuente_llegada || "—" },
                    { label: "Acompañante", value: cliente.acompanante_nombre || "—" },
                    { label: "C.C. acompañante", value: cliente.acompanante_cedula || "—" },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ padding: "10px 12px", borderRadius: 10, background: "var(--soft2)", border: "1px solid var(--line)" }}>
                      <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.3 }}>{label}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginTop: 3 }}>{value || "—"}</div>
                    </div>
                  ))}
                </div>

                {/* Entrevista de visita */}
                {visita ? (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--muted2)", marginBottom: 10 }}>Resultado de la visita domiciliaria</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8 }}>
                      {[
                        { label: "¿Vive allí?", value: visita.entrevista.viveAlli, alerta: visita.entrevista.viveAlli !== "Sí" },
                        { label: "Tiempo de residencia", value: visita.entrevista.tiempoResidencia },
                        { label: "Tipo de vivienda", value: visita.entrevista.tipoVivienda },
                        { label: "Composición familiar", value: visita.entrevista.composicionFamiliar },
                        { label: "Estabilidad laboral", value: visita.entrevista.estabilidadLaboral },
                        { label: "Dudas del cliente", value: visita.entrevista.dudasCliente || "Ninguna" },
                        { label: "Observaciones", value: visita.entrevista.observaciones || "—" },
                        { label: "Recomendación del visitador", value: visita.entrevista.recomendacion, alerta: visita.entrevista.recomendacion === "Rechazado" },
                        ...(visita.entrevista.guardaMotoAqui ? [{ label: "¿Guarda la moto aquí?", value: visita.entrevista.guardaMotoAqui, alerta: visita.entrevista.guardaMotoAqui === "No" }] : []),
                        ...(visita.entrevista.guardaMotoAqui === "No" ? [
                          { label: "¿Dónde guarda la moto?", value: visita.entrevista.dondeGuardaMoto || "—", alerta: true },
                          { label: "Condiciones del guardado", value: visita.entrevista.condicionesGuardado || "—", alerta: true },
                        ] : []),
                      ].map(({ label, value, alerta }) => (
                        <div key={label} style={{ padding: "10px 12px", borderRadius: 10, background: alerta ? "var(--bad-soft)" : "var(--accent-soft4)", border: `1px solid ${alerta ? "var(--bad-line)" : "var(--accent-line)"}` }}>
                          <div style={{ fontSize: 11, color: alerta ? "var(--bad-ink)" : "var(--accent-ink)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.3 }}>{label}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: alerta ? "var(--bad-ink)" : "var(--text)", marginTop: 3 }}>{value || "—"}</div>
                        </div>
                      ))}
                    </div>

                    {/* Fotos — solo ADMIN y ADMIN_PRINCIPAL tras completar la visita */}
                    {role !== "SUBADMIN" && (visita.fotos.clienteFuncionario || visita.fotos.fachada) && (
                      <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {visita.fotos.clienteFuncionario && (
                          <a href={visita.fotos.clienteFuncionario} target="_blank" rel="noreferrer"
                             onClick={e => { e.preventDefault(); abrirDocumento(visita.fotos.clienteFuncionario); }}>
                            <ImgPrivada src={visita.fotos.clienteFuncionario} alt="Cliente + funcionario" style={{ height: 100, borderRadius: 10, objectFit: "cover", border: "2px solid var(--line)" }} />
                          </a>
                        )}
                        {visita.fotos.fachada && (
                          <a href={visita.fotos.fachada} target="_blank" rel="noreferrer"
                             onClick={e => { e.preventDefault(); abrirDocumento(visita.fotos.fachada); }}>
                            <ImgPrivada src={visita.fotos.fachada} alt="Fachada" style={{ height: 100, borderRadius: 10, objectFit: "cover", border: "2px solid var(--line)" }} />
                          </a>
                        )}
                      </div>
                    )}

                    {/* GPS — mismo botón pastilla que la ficha del cliente y el historial de visitas */}
                    {visita.ubicacion && (
                      <div style={{ marginTop: 10 }}>
                        <a
                          href={`https://www.google.com/maps?q=${visita.ubicacion.lat},${visita.ubicacion.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 999, background: "var(--accent-soft)", color: "var(--accent-ink)", fontWeight: 700, fontSize: 13, textDecoration: "none" }}
                        >
                          📍 Ver ubicación en el mapa · {visita.ubicacion.lat.toFixed(4)}, {visita.ubicacion.lng.toFixed(4)}
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ marginTop: 14, padding: "12px 16px", borderRadius: 12, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", fontSize: 13, color: "var(--bad-ink)", fontWeight: 600 }}>
                    ⚠️ Sin visita domiciliaria registrada — no se puede aprobar sin visita
                  </div>
                )}

                {/* Documentos cargados — clic para verlos */}
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--muted2)", marginBottom: 8 }}>Documentos del cliente <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>(clic en 🔍 para ver)</span></div>
                  <DocsSummary doc={cliente.documentos_cliente} />
                  <div style={{ fontWeight: 700, fontSize: 13, color: "var(--muted2)", margin: "12px 0 8px" }}>Documentos del acompañante</div>
                  <DocsSummary doc={cliente.documentos_acompanante} only={docsAcompanante(cliente.mismo_domicilio_acompanante)} />
                  {cliente.excepcion_documental && (
                    <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 10, background: "var(--warn-soft)", border: "1px solid var(--warn-line)", fontSize: 12, color: "var(--warn-ink)" }}>
                      ⚠️ Excepción documental: {cliente.excepcion_motivo || "sin motivo"}{cliente.excepcion_plazo ? ` · plazo: ${cliente.excepcion_plazo}` : ""}
                    </div>
                  )}
                </div>

                {/* Asignación de visita a sub-admin */}
                {esAdmin && visita && onAsignarVisita && subadmins && subadmins.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted2)", marginBottom: 4 }}>Asignar visita a sub-admin</div>
                    <select
                      value={visita.asignada_a ?? ""}
                      onChange={e => onAsignarVisita(visita.id, e.target.value || null)}
                      style={{ width: "100%", padding: "8px 10px", borderRadius: 10, border: "1px solid var(--line2)", fontSize: 13 }}
                    >
                      <option value="">— Sin asignar —</option>
                      {subadmins.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                    </select>
                  </div>
                )}

                {/* Acciones */}
                {esAdmin && visita && (
                  <div style={{ marginTop: 16 }}>
                    {!esteRechazando ? (
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button
                          disabled={!!procesando}
                          onClick={async () => {
                            setProcesando(cliente.id);
                            await onAprobar(cliente.id, visita.id);
                            setProcesando(null);
                            setExpandido(null);
                          }}
                          style={{ background: "linear-gradient(90deg,var(--ok-ink),var(--ok2))", color: "var(--card)", border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 700, fontSize: 14, cursor: procesando ? "not-allowed" : "pointer", opacity: procesando ? 0.6 : 1 }}
                        >
                          {procesando === cliente.id ? "Procesando..." : "✅ Aprobar cliente"}
                        </button>
                        <button
                          disabled={!!procesando}
                          onClick={async () => {
                            setProcesando(cliente.id);
                            await onRepetir(cliente.id, visita.id);
                            setProcesando(null);
                            setExpandido(null);
                          }}
                          style={{ background: "var(--warn-soft)", color: "var(--warn-ink)", border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 700, fontSize: 14, cursor: procesando ? "not-allowed" : "pointer", opacity: procesando ? 0.6 : 1 }}
                        >
                          🔁 Repetir visita
                        </button>
                        <button
                          onClick={() => setRechazando(cliente.id)}
                          style={{ background: "var(--bad-soft)", color: "var(--bad-ink)", border: "none", borderRadius: 12, padding: "10px 20px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
                        >
                          ❌ Rechazar definitivo
                        </button>
                      </div>
                    ) : (
                      <div style={{ background: "var(--bad-soft)", border: "1px solid var(--bad-line)", borderRadius: 12, padding: 14 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "var(--bad-ink)", marginBottom: 8 }}>Motivo del rechazo (obligatorio)</div>
                        <textarea
                          value={motivoRechazo}
                          onChange={e => setMotivoRechazo(e.target.value)}
                          placeholder="Describe el motivo del rechazo..."
                          style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bad-line)", fontSize: 13, minHeight: 70, boxSizing: "border-box", resize: "vertical" }}
                        />
                        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                          <button
                            disabled={!motivoRechazo.trim() || !!procesando}
                            onClick={async () => {
                              if (!motivoRechazo.trim()) return;
                              setProcesando(cliente.id);
                              await onRechazar(cliente.id, visita.id, motivoRechazo);
                              setProcesando(null);
                              setRechazando(null);
                              setMotivoRechazo("");
                              setExpandido(null);
                            }}
                            style={{ background: "var(--bad-ink)", color: "var(--card)", border: "none", borderRadius: 10, padding: "9px 18px", fontWeight: 700, fontSize: 13, cursor: !motivoRechazo.trim() ? "not-allowed" : "pointer", opacity: !motivoRechazo.trim() ? 0.5 : 1 }}
                          >
                            Confirmar rechazo
                          </button>
                          <button onClick={() => { setRechazando(null); setMotivoRechazo(""); }} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 10, padding: "9px 18px", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!esAdmin && (
                  <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 10, background: "var(--soft2)", fontSize: 13, color: "var(--muted)" }}>
                    Solo ADMIN o ADMIN_PRINCIPAL puede aprobar o rechazar clientes.
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

import type { ViewKey } from "../App";

export default function ClientesView({ initialFilter = "", initialOpenForm = false, onNavigate }: { initialFilter?: string; initialOpenForm?: boolean; onNavigate?: (view: ViewKey, filter?: string) => void }) {
  const { profile, puede } = useAuth();
  const role = profile?.role ?? "SECRETARIA";

  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);

  const { clienteIdsPermitidos, filtrarVisitas, esSubadmin } = useScope();
  const { subadmins } = useSubadmins();
  const cedulasEquipo = useCedulasEquipo();
  const { clientes: todosClientes, loading, error, crearCliente, actualizarCliente, cambiarEstadoCliente, aplicarExcepcion, subirDocumento, asignarVisitaCliente } = useClientes();
  const { registrar: registrarAbonoBase } = useAbonosBase();
  const { visitas: todasVisitas, resolverVisita, asignarVisita } = useVisitas();
  const visitas = filtrarVisitas(todasVisitas);
  // Clientes con visita asignada a este SUBADMIN (embudo de ingreso) — considera tanto
  // visitas ya realizadas (asignada_a en visitas) como visitas pendientes por realizar
  // (visita_asignada_a en el cliente, antes de que exista el registro de visita).
  const clienteIdsConVisitaAsignada = esSubadmin
    ? new Set([
        ...visitas.map(v => v.cliente_id),
        ...todosClientes.filter(c => c.visita_asignada_a === profile?.id).map(c => c.id),
      ])
    : null;
  const clientes = esSubadmin && clienteIdsPermitidos
    ? todosClientes.filter(c => clienteIdsPermitidos.has(c.id) || !!(clienteIdsConVisitaAsignada?.has(c.id)))
    : todosClientes;

  const [clienteVisitaId, setClienteVisitaId] = useState<string | null>(null);
  const [clienteVisitaNombre, setClienteVisitaNombre] = useState("");
  const [open, setOpen] = useState(initialOpenForm);
  const [editOpen, setEditOpen] = useState(false);
  const [excepcionOpen, setExcepcionOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filtroEstado, setFiltroEstado] = useState(initialFilter);
  useEffect(() => { setFiltroEstado(initialFilter); }, [initialFilter]);
  const { contratos: todosContratosGrupo } = useContratos();
  const { motos: todasMotosGrupo } = useMotos();
  const { paraFiltrar: paraFiltrarGrupos } = useGrupos();
  const [filtroGrupo, setFiltroGrupo] = useState<"todos" | GrupoMoto>("todos");
  const grupoDelCliente = useMemo(() => {
    const map = new Map<string, GrupoMoto>();
    for (const c of todosContratosGrupo) {
      if (!c.moto_id) continue;
      const moto = todasMotosGrupo.find(m => m.id === c.moto_id);
      if (moto) map.set(c.cliente_id, moto.grupo);
    }
    return map;
  }, [todosContratosGrupo, todasMotosGrupo]);
  // El cliente que anda en una moto prestada → su contrato con el préstamo, para la marca de la lista.
  const prestamosReemplazo = usePrestadas();
  const contratoPrestadoDelCliente = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of prestamosReemplazo) {
      if (p.estado !== "activo") continue;
      const c = todosContratosGrupo.find(ct => ct.id === p.contrato_id);
      if (c) map.set(c.cliente_id, c.id);
    }
    return map;
  }, [prestamosReemplazo, todosContratosGrupo]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Atrás cierra el detalle del cliente en vez de saltar de módulo.
  useBackGuard(selectedId !== null, () => setSelectedId(null));
  const [excepcionMotivo, setExcepcionMotivo] = useState("");
  const [excepcionPlazo, setExcepcionPlazo] = useState("");
  const [guardando, setGuardando] = useState(false);
  // D-099: autorizaciones del administrador principal para que entre alguien de 18 a 21 años.
  const { de: excepcionEdadDe, recargar: recargarExcepcionesEdad, autorizar: autorizarMenor22 } = useExcepcionesEdad();
  const [autorizarEdadOpen, setAutorizarEdadOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<NuevoCliente>(emptyForm());
  const [editForm, setEditForm] = useState<(NuevoCliente & { id: string }) | null>(null);
  // El lector DigitalPersona solo lee UNO a la vez — se muestra un solo LectorHuella por vez.
  const [huellaActiva, setHuellaActiva] = useState<"cliente" | "acompanante">("cliente");
  // Recibo de base inicial: se abre automático al registrar y también desde la ficha.
  const [reciboBase, setReciboBase] = useState<TicketData | null>(null);
  // Cómo entregó la base (mig 091). Vive aparte de `form` a propósito: `form` se inserta tal cual
  // en `clientes`, y estos dos campos no son columnas de esa tabla — meterlos ahí reventaría el
  // insert. La base entra "mayormente en efectivo" (dueño), por eso ese es el default; pero si a
  // veces transfieren y no se pregunta, la caja diría que hay plata en la gaveta que no está.
  const [baseMetodo, setBaseMetodo] = useState<"Efectivo" | "Transferencia">("Efectivo");
  const [baseCuentaId, setBaseCuentaId] = useState<string | null>(null);
  // Atrás cierra el modal/formulario abierto más reciente antes de cambiar de módulo.
  useBackGuard(reciboBase !== null, () => setReciboBase(null));
  useBackGuard(editForm !== null, () => setEditForm(null));
  useBackGuard(clienteVisitaId !== null, () => setClienteVisitaId(null));
  useBackGuard(open, () => setOpen(false));

  // La PRIMERA visita de cada cliente, con cualquier resultado: define su puesto en la fila de
  // evaluación (ahí todavía no hay ninguna aprobada — están esperando esa decisión).
  const fechaVisitaDe = useMemo(() => {
    const m = new Map<string, string>();
    for (const v of visitas) {
      const prev = m.get(v.cliente_id);
      if (!prev || v.fecha < prev) m.set(v.cliente_id, v.fecha);
    }
    return m;
  }, [visitas]);

  // El día en que se le hizo la visita aprobada: define su puesto en la fila de entrega.
  const fechaVisitaAprobada = useMemo(() => {
    const m = new Map<string, string>();
    for (const v of visitas) {
      if (v.resultado !== "Aprobado") continue;
      const prev = m.get(v.cliente_id);
      if (!prev || v.fecha < prev) m.set(v.cliente_id, v.fecha);   // la PRIMERA, no la última
    }
    return m;
  }, [visitas]);

  const filtered = useMemo(() => {
    let list = clientes.filter((c) => [c.nombre, c.cedula, c.telefono].join(" ").toLowerCase().includes(query.toLowerCase()));
    if (filtroEstado === "mora") list = list.filter(c => c.estado === "En mora" || c.estado === "En riesgo");
    else if (filtroEstado) list = list.filter(c => c.estado === filtroEstado);
    if (filtroGrupo !== "todos") list = list.filter(c => grupoDelCliente.get(c.id) === filtroGrupo);
    // LA COLA DE ENTREGA VA POR ORDEN DE LLEGADA (regla del dueño, 16-sep): *"el primero al que se
    // le haga la visita, el primero que salga en el listado para entregar la moto"*. Es una FILA,
    // y una fila sin orden se vuelve "el que más insista". Solo aplica a los Aprobados —en las
    // demás listas el orden de siempre está bien. Sin visita van al final: todavía no hicieron fila.
    if (filtroEstado === "Aprobado") {
      list = [...list].sort((a, b) =>
        (fechaVisitaAprobada.get(a.id) ?? "9999-12-31").localeCompare(fechaVisitaAprobada.get(b.id) ?? "9999-12-31"));
    }
    return list;
  }, [clientes, query, filtroEstado, filtroGrupo, grupoDelCliente, fechaVisitaAprobada]);

  // Los grupos prendidos y los que todavía tengan motos (mig 217): ya no es una lista escrita a mano.
  const GRUPOS_FILTRO_CLIENTES: ("todos" | GrupoMoto)[] = ["todos", ...paraFiltrarGrupos(todasMotosGrupo.map(m => m.grupo))];
  function ChipsGrupo() {
    return (
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {GRUPOS_FILTRO_CLIENTES.map(g => (
          <Chip key={g} activo={filtroGrupo === g} onClick={() => setFiltroGrupo(g)}>
            {g === "todos" ? "Todos" : g}
          </Chip>
        ))}
      </div>
    );
  }

  const selectedCliente: Cliente | null = clientes.find(c => c.id === selectedId) ?? (isMobile ? null : filtered[0] ?? null);

  function visitasDelCliente(clienteId: string) {
    return visitas.filter((v) => v.cliente_id === clienteId).sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  async function handleGuardar() {
    if (!form.nombre.trim() || !form.cedula.trim() || !form.direccion.trim() || !form.telefono.trim()) {
      setFormError("Completa nombre, cédula, dirección y teléfono.");
      return;
    }

    // D-098 + D-099: para ingresar debe tener 22 años o más, o de 18 a 21 con la autorización
    // del administrador principal. La base frena igual (migs 233 y 236).
    let problemaEdad = problemaIngreso(form.fecha_nacimiento, hoyISO(), !!excepcionEdadDe(form.cedula));
    if (problemaEdad && !excepcionEdadDe(form.cedula) && entraPorExcepcion(form.fecha_nacimiento, hoyISO(), true)) {
      // Pudo autorizarlo hace un momento desde otro aparato: se vuelve a leer de la base.
      if (guardando) return;
      setGuardando(true);
      const frescas = await recargarExcepcionesEdad();
      setGuardando(false);
      problemaEdad = problemaIngreso(form.fecha_nacimiento, hoyISO(), frescas.has(soloDigitos(form.cedula)));
    }
    if (problemaEdad) { setFormError(`⛔ ${problemaEdad}`); return; }

    const enListaNegra = clientes.find((c) => c.cedula.trim() === form.cedula.trim() && c.lista_negra);
    if (enListaNegra) {
      setFormError(`⛔ Esta cédula está en lista negra${enListaNegra.lista_negra_reversible ? " (reversible — contacta al admin principal)" : " (irreversible)"}.`);
      return;
    }

    // Quien entra por cesión NO paga base: la hereda del que le cede (el ahorro vive en el
    // contrato, no en la persona). Exigirle el mínimo obligaría a teclear un monto inventado, y
    // eso mete a la caja plata que nadie recibió y deja una base fantasma reclamable.
    if (!form.ingreso_por_cesion && (!form.ingreso_inicial || form.ingreso_inicial < INGRESO_MINIMO)) {
      setFormError(`El ingreso inicial mínimo es $${INGRESO_MINIMO.toLocaleString("es-CO")}.`);
      return;
    }

    // Regla del dueño (19-ago): si viene referido, la cédula de quien lo refirió es OBLIGATORIA.
    // Es la constancia de que de verdad lo mandó esa persona — y ya viene escrita en la carta de
    // recomendación. Sin cédula no aplica el referido. Antes se podía escribir solo el nombre y
    // seguir de largo: ese referido quedaba invisible y nunca contaba para el premio de nadie
    // (casos reales: GABRIEL CAICEDO por CARLOS ALVAREZ, LINETH CASTELLAR por IVAN JIMENEZ).
    // Se exige en los dos sentidos: una cédula sin nombre tampoco identifica a nadie.
    const refNombre = (form.referido_por_nombre ?? "").trim();
    const refCedula = (form.referido_por_cedula ?? "").trim();
    if (refNombre && !refCedula) {
      setFormError("Falta la cédula de quien lo refirió. Es obligatoria: es la constancia del referido y debe venir en la carta de recomendación. Sin ella el referido no cuenta para ningún premio.");
      return;
    }
    if (refCedula && !refNombre) {
      setFormError("Falta el nombre de quien lo refirió. Si pones la cédula, pon también el nombre.");
      return;
    }

    setGuardando(true);
    setFormError(null);

    // La firma es opcional — si se capturó se sube a Storage al guardar.
    let firmaUrl = form.autorizacion_datos_firma_url;
    if (firmaUrl && firmaUrl.startsWith("data:")) {
      const blob = await (await fetch(firmaUrl)).blob();
      const archivo = new File([blob], "firma_autorizacion.png", { type: "image/png" });
      const { url, error: errSubida } = await subirDocumento(archivo, form.cedula.trim() || "sin-cedula", "autorizacion_datos");
      if (errSubida || !url) {
        setGuardando(false);
        setFormError(errSubida || "No se pudo subir la firma de autorización.");
        return;
      }
      firmaUrl = url;
    }

    // La huella es opcional (el lector puede fallar o no estar en ese PC) — si se capturó, se sube.
    let huellaUrl = form.autorizacion_datos_huella_url;
    if (huellaUrl && huellaUrl.startsWith("data:")) {
      const blob = await (await fetch(huellaUrl)).blob();
      const archivo = new File([blob], "huella_autorizacion.png", { type: "image/png" });
      const { url, error: errSubida } = await subirDocumento(archivo, form.cedula.trim() || "sin-cedula", "autorizacion_datos_huella");
      if (errSubida || !url) {
        setGuardando(false);
        setFormError(errSubida || "No se pudo subir la huella capturada.");
        return;
      }
      huellaUrl = url;
    }

    // Huella del acompañante (opcional al registrar; puede agregarse después editando).
    let acompHuellaUrl = form.acompanante_huella_url;
    if (acompHuellaUrl && acompHuellaUrl.startsWith("data:")) {
      const blob = await (await fetch(acompHuellaUrl)).blob();
      const archivo = new File([blob], "huella_acompanante.png", { type: "image/png" });
      const { url, error: errSubida } = await subirDocumento(archivo, form.cedula.trim() || "sin-cedula", "acompanante_huella");
      if (errSubida || !url) {
        setGuardando(false);
        setFormError(errSubida || "No se pudo subir la huella del acompañante.");
        return;
      }
      acompHuellaUrl = url;
    }

    // La foto de perfil es opcional — si se capturó, se sube.
    let fotoPerfilUrl = form.foto_perfil_url;
    if (fotoPerfilUrl && fotoPerfilUrl.startsWith("data:")) {
      const blob = await (await fetch(fotoPerfilUrl)).blob();
      const archivo = new File([blob], "foto_perfil.jpg", { type: "image/jpeg" });
      const { url, error: errSubida } = await subirDocumento(archivo, form.cedula.trim() || "sin-cedula", "foto_perfil");
      if (errSubida || !url) {
        setGuardando(false);
        setFormError(errSubida || "No se pudo subir la foto de perfil.");
        return;
      }
      fotoPerfilUrl = url;
    }

    const estado = calcularEstado(form.documentos_cliente, form.documentos_acompanante, form.mismo_domicilio_acompanante);

    const { error, id: clienteNuevoId } = await crearCliente({
      ...form,
      nombre: form.nombre.trim(),
      cedula: form.cedula.trim(),
      direccion: form.direccion.trim(),
      telefono: form.telefono.trim(),
      whatsapp: form.mismo_whatsapp ? form.telefono.trim() : (form.whatsapp ?? "").trim(),
      referido_por_cedula: form.referido_por_cedula?.trim() || null,
      referido_por_nombre: form.referido_por_nombre?.trim() || null,
      autorizacion_datos_firma_url: firmaUrl,
      autorizacion_datos_huella_url: huellaUrl,
      acompanante_huella_url: acompHuellaUrl,
      foto_perfil_url: fotoPerfilUrl,
      estado,
    });

    setGuardando(false);

    if (error) {
      setFormError(error);
      return;
    }

    // La base entra a la caja del día (mig 091). Antes solo se imprimía el recibo y la plata no
    // quedaba registrada en ninguna parte: la secretaria terminaba el día con más efectivo en la
    // gaveta del que el sistema decía, y la caja no podía cuadrar.
    // No se aborta si esto falla — el cliente YA quedó creado y su base guardada en su ficha; se
    // avisa para que alguien lo anote, pero no se le pierde el registro del cliente por esto.
    if (form.ingreso_inicial && form.ingreso_inicial > 0 && clienteNuevoId) {
      const { error: errAbono } = await registrarAbonoBase({
        cliente_id: clienteNuevoId,
        tipo: "abono",
        monto: form.ingreso_inicial,
        metodo: baseMetodo,
        cuenta_id: baseMetodo === "Transferencia" ? baseCuentaId : null,
        fecha: hoyISO(),
        fecha_registro: hoyISO(),
        registrado_por: profile?.id ?? null,
        nota: "Base inicial entregada al registrarse",
      });
      if (errAbono) {
        setFormError(`El cliente SÍ quedó registrado — no lo vuelvas a crear. Lo que falló fue anotar su base en la caja del día: ${errAbono}. Avísale a quien cierra la caja.`);
      }
    }

    // Recibo automático de la base inicial entregada (dinero que da para iniciar el proceso).
    if (form.ingreso_inicial && form.ingreso_inicial > 0) {
      setReciboBase(buildTicketBaseInicial(form.nombre.trim(), form.cedula.trim(), form.ingreso_inicial, profile?.nombre ?? ""));
    }
    setForm(emptyForm());
    setBaseMetodo("Efectivo");
    setBaseCuentaId(null);
    setOpen(false);
  }

  function abrirEdicion(cliente: Cliente) {
    setEditForm({
      id: cliente.id,
      nombre: cliente.nombre,
      cedula: cliente.cedula,
      fecha_nacimiento: cliente.fecha_nacimiento ?? null,
      direccion: cliente.direccion,
      fuente_llegada: cliente.fuente_llegada,
      referido_por_funcionario: cliente.referido_por_funcionario,
      telefono: cliente.telefono,
      mismo_whatsapp: cliente.mismo_whatsapp,
      whatsapp: cliente.whatsapp,
      acompanante_nombre: cliente.acompanante_nombre,
      acompanante_cedula: cliente.acompanante_cedula,
      acompanante_telefono: cliente.acompanante_telefono,
      mismo_domicilio_acompanante: cliente.mismo_domicilio_acompanante,
      documentos_cliente: JSON.parse(JSON.stringify(cliente.documentos_cliente)),
      documentos_acompanante: JSON.parse(JSON.stringify(cliente.documentos_acompanante)),
      estado: cliente.estado,
      ruta_contrato: cliente.ruta_contrato ?? "diario",
      ingreso_inicial: cliente.ingreso_inicial ?? null,
      ingreso_por_cesion: cliente.ingreso_por_cesion ?? false,
      referido_por_cedula: cliente.referido_por_cedula,
      referido_por_nombre: cliente.referido_por_nombre,
      autorizacion_datos_firma_url: cliente.autorizacion_datos_firma_url,
      autorizacion_datos_huella_url: cliente.autorizacion_datos_huella_url,
      acompanante_huella_url: cliente.acompanante_huella_url,
      autorizacion_datos_fecha: cliente.autorizacion_datos_fecha,
      foto_perfil_url: cliente.foto_perfil_url,
    });
    setEditOpen(true);
  }

  async function guardarEdicion() {
    if (guardando) return;
    if (!editForm) return;
    if (!puede("editar_cliente")) { setFormError("No tienes permiso para editar datos de clientes."); return; }

    if (!editForm.nombre.trim() || !editForm.cedula.trim() || !editForm.direccion.trim() || !editForm.telefono.trim()) {
      setFormError("Completa nombre, cédula, dirección y teléfono.");
      return;
    }

    // D-098: al editar, la fecha puede quedar vacía (los clientes de antes no la tienen) y no hay
    // mínimo, porque esa persona ya entró. El mínimo de 22 lo exigen el contrato y la cesión.
    const problemaEdad = problemaNacimiento(editForm.fecha_nacimiento, hoyISO(), "dato");
    if (problemaEdad) { setFormError(`⛔ ${problemaEdad}`); return; }

    // Misma regla que al registrar: nombre y cédula de quien refirió van juntos o no van. Si la
    // exigiera solo el formulario de registro, editar sería el hueco por donde se cuela el dato
    // a medias — y es justo aquí donde se van a corregir los que ya quedaron incompletos.
    const eRefNombre = (editForm.referido_por_nombre ?? "").trim();
    const eRefCedula = (editForm.referido_por_cedula ?? "").trim();
    if (eRefNombre && !eRefCedula) {
      setFormError("Falta la cédula de quien lo refirió. Es obligatoria: es la constancia del referido y debe venir en la carta de recomendación. Sin ella el referido no cuenta para ningún premio.");
      return;
    }
    if (eRefCedula && !eRefNombre) {
      setFormError("Falta el nombre de quien lo refirió. Si pones la cédula, pon también el nombre.");
      return;
    }

    // Solo la etapa documental se recalcula desde los documentos. Cualquier estado más avanzado
    // (Pendiente evaluación, Aprobado, Activo, Egresado, etc.) se respeta tal cual: editar datos o
    // documentos NUNCA retrocede el embudo. Antes una lista de "estados fijos" olvidaba "Pendiente
    // evaluación" → editar un cliente con visita ya hecha lo devolvía a "Listo para visita".
    const enEtapaDocumental = editForm.estado === "En proceso" || editForm.estado === "Listo para visita";
    const estadoFinal = enEtapaDocumental
      ? calcularEstado(editForm.documentos_cliente, editForm.documentos_acompanante, editForm.mismo_domicilio_acompanante)
      : editForm.estado;

    setGuardando(true);
    try {
      // Firma, huella y foto de perfil son opcionales — si se capturaron de nuevo (dataURL), se suben a Storage.
      let firmaUrl = editForm.autorizacion_datos_firma_url;
      if (firmaUrl && firmaUrl.startsWith("data:")) {
        const blob = await (await fetch(firmaUrl)).blob();
        const archivo = new File([blob], "firma_autorizacion.png", { type: "image/png" });
        const { url, error: errSubida } = await subirDocumento(archivo, editForm.cedula.trim() || "sin-cedula", "autorizacion_datos");
        if (errSubida || !url) {
          setFormError(errSubida || "No se pudo subir la firma de autorización.");
          return;
        }
        firmaUrl = url;
      }

      let huellaUrl = editForm.autorizacion_datos_huella_url;
      if (huellaUrl && huellaUrl.startsWith("data:")) {
        const blob = await (await fetch(huellaUrl)).blob();
        const archivo = new File([blob], "huella_autorizacion.png", { type: "image/png" });
        const { url, error: errSubida } = await subirDocumento(archivo, editForm.cedula.trim() || "sin-cedula", "autorizacion_datos_huella");
        if (errSubida || !url) {
          setFormError(errSubida || "No se pudo subir la huella capturada.");
          return;
        }
        huellaUrl = url;
      }

      let acompHuellaUrl = editForm.acompanante_huella_url;
      if (acompHuellaUrl && acompHuellaUrl.startsWith("data:")) {
        const blob = await (await fetch(acompHuellaUrl)).blob();
        const archivo = new File([blob], "huella_acompanante.png", { type: "image/png" });
        const { url, error: errSubida } = await subirDocumento(archivo, editForm.cedula.trim() || "sin-cedula", "acompanante_huella");
        if (errSubida || !url) {
          setFormError(errSubida || "No se pudo subir la huella del acompañante.");
          return;
        }
        acompHuellaUrl = url;
      }

      let fotoPerfilUrl = editForm.foto_perfil_url;
      if (fotoPerfilUrl && fotoPerfilUrl.startsWith("data:")) {
        const blob = await (await fetch(fotoPerfilUrl)).blob();
        const archivo = new File([blob], "foto_perfil.jpg", { type: "image/jpeg" });
        const { url, error: errSubida } = await subirDocumento(archivo, editForm.cedula.trim() || "sin-cedula", "foto_perfil");
        if (errSubida || !url) {
          setFormError(errSubida || "No se pudo subir la foto de perfil.");
          return;
        }
        fotoPerfilUrl = url;
      }

      const { error } = await actualizarCliente(editForm.id, {
        ...editForm,
        whatsapp: editForm.mismo_whatsapp ? editForm.telefono : editForm.whatsapp,
        estado: estadoFinal,
        autorizacion_datos_firma_url: firmaUrl,
        autorizacion_datos_huella_url: huellaUrl,
        acompanante_huella_url: acompHuellaUrl,
        foto_perfil_url: fotoPerfilUrl,
      });

      if (error) {
        setFormError(error);
        return;
      }

      setEditOpen(false);
      setEditForm(null);
      setFormError(null);
    } finally {
      setGuardando(false);
    }
  }

  function abrirExcepcion(cliente: Cliente) {
    if (documentosFaltantes(cliente).length === 0) {
      alert("Este cliente ya tiene los documentos obligatorios completos.");
      return;
    }
    setExcepcionMotivo(cliente.excepcion_motivo || "");
    setExcepcionPlazo(cliente.excepcion_plazo || "");
    setExcepcionOpen(true);
  }

  async function confirmarExcepcion() {
    if (guardando) return;
    if (!selectedCliente) return;
    if (!excepcionMotivo.trim()) {
      alert("Debes escribir la nota exacta de por qué se permite continuar sin todos los documentos.");
      return;
    }
    if (!excepcionPlazo) {
      alert("Debes definir un plazo máximo para ingresar los documentos faltantes.");
      return;
    }
    setGuardando(true);
    try {
      await aplicarExcepcion(selectedCliente.id, excepcionMotivo.trim(), excepcionPlazo);
      setExcepcionOpen(false);
    } finally {
      setGuardando(false);
    }
  }

  // "Aprobar visita" solo valida que la visita se hizo bien; el cliente queda en
  // "Pendiente evaluación" para la decisión final (Aprobar/Rechazar cliente).
  async function handleAprobarVisita(id: string, clienteId: string) {
    if (!confirm("¿Aprobar esta visita? El cliente pasará a evaluación para poder crear su contrato.")) return;
    await resolverVisita(id, "Aprobado");
    await cambiarEstadoCliente(clienteId, "Pendiente evaluación");
  }

  // "Repetir visita" devuelve al cliente a "Listo para visita" para una nueva visita.
  async function handleRepetirVisita(id: string, clienteId: string) {
    await resolverVisita(id, "Repetir");
    await cambiarEstadoCliente(clienteId, "Listo para visita");
  }

  async function handleEliminarCliente(clienteId: string) {
    if (!confirm("¿Eliminar este cliente por completo? Esta acción no se puede deshacer.")) return;
    const { data: contratos } = await supabase
      .from("contratos")
      .select("id")
      .eq("cliente_id", clienteId)
      .in("estado", ["Activo", "En proceso"])
      .limit(1);
    if (contratos && contratos.length > 0) {
      alert("No se puede eliminar: el cliente tiene contratos activos.");
      return;
    }
    const { error } = await supabase.from("clientes").delete().eq("id", clienteId);
    if (error) { alert("Error al eliminar: " + error.message); return; }
    setSelectedId(null);
  }

  if (loading) return (
    <div style={{ padding: "16px 12px", maxWidth: 1040, margin: "0 auto" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {[64, 78, 92, 70, 84].map((w, i) => <div key={i} style={{ width: w, height: 30, borderRadius: 999, background: "var(--line)", animation: "mgPulsa 1.5s ease-in-out infinite" }} />)}
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {[1, 2, 3, 4, 5, 6].map(i => <div key={i} style={{ height: 62, borderRadius: 10, background: "var(--line)", animation: "mgPulsa 1.5s ease-in-out infinite" }} />)}
      </div>
    </div>
  );

  const CHIPS_CLIENTES = [
    { label: "Todos", count: clientes.length, filter: "" },
    { label: "🔘 En proceso", count: clientes.filter(c => c.estado === "En proceso").length, filter: "En proceso" },
    { label: "🏠 Para visita", count: clientes.filter(c => c.estado === "Listo para visita").length, filter: "Listo para visita" },
    { label: "🟡 Pend. aprob.", count: clientes.filter(c => c.estado === "Pendiente evaluación").length, filter: "Pendiente evaluación" },
    { label: "🟢 Aprobados", count: clientes.filter(c => c.estado === "Aprobado").length, filter: "Aprobado" },
    { label: "✅ Activos", count: clientes.filter(c => c.estado === "Activo").length, filter: "Activo" },
    { label: "🔴 En riesgo", count: clientes.filter(c => c.estado === "En mora" || c.estado === "En riesgo").length, filter: "mora" },
  ];

  // `esNuevo`: el método de pago de la base solo se pregunta al REGISTRAR. Al editar no aplica —
  // editar el monto no significa que el cliente haya vuelto a entregar plata.
  function renderClienteForm(data: NuevoCliente, update: (patch: Partial<NuevoCliente>) => void, esNuevo = false) {
    // La tarjeta «Referido por» con lo guardado en Usuarios (D-062): ver utils/referidoEquipo.
    const delEquipo = data.referido_por_funcionario ? subadmins.find(s2 => s2.id === data.referido_por_funcionario) : undefined;
    const tarjetaDeLaApp = tarjetaLlenadaPorLaApp(data, subadmins, cedulasEquipo);
    const faltaCedulaEquipo = !!delEquipo && !cedulasEquipo.has(delEquipo.id) && !(data.referido_por_cedula ?? "").trim()
      && ROLES_QUE_VEN_CEDULAS_EQUIPO.has(role);
    const estiloTarjeta = tarjetaDeLaApp ? { ...inputStyle, background: "var(--soft)", cursor: "default" } : inputStyle;
    return (
      <div style={{ display: "grid", gap: 20, marginTop: 18 }}>

        {/* Foto de perfil */}
        <FotoPerfil
          label="Foto de perfil"
          valorInicial={data.foto_perfil_url}
          onChange={(dataUrl) => update({ foto_perfil_url: dataUrl })}
        />

        {/* Ruta del cliente */}
        <div style={{ padding: 16, borderRadius: 16, background: "var(--accent-soft4)", border: "2px solid var(--accent)" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)", marginBottom: 12 }}>Ruta del cliente</div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {([
              { value: "diario", label: "Diario", desc: "Ahorrando base inicial ($510.000)", badge: { bg: "var(--accent-soft3)", color: "var(--accent-ink)" } },
              { value: "tiempo_definido", label: "Tiempo definido", desc: "Ya tiene la base, pago semanal/quincenal/mensual", badge: { bg: "var(--ok-soft)", color: "var(--ok-ink)" } },
            ] as { value: RutaContrato; label: string; desc: string; badge: { bg: string; color: string } }[]).map((op) => (
              <button
                key={op.value}
                type="button"
                onClick={() => update({ ruta_contrato: op.value })}
                style={{
                  flex: "1 1 220px", padding: 18, borderRadius: 16, cursor: "pointer", textAlign: "left",
                  border: data.ruta_contrato === op.value ? `2px solid ${op.badge.color}` : "2px solid var(--line)",
                  background: data.ruta_contrato === op.value ? op.badge.bg : "var(--card)",
                  transition: "all 0.15s",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <span style={{ padding: "4px 12px", borderRadius: 999, background: op.badge.bg, color: op.badge.color, fontSize: 13, fontWeight: 700, border: `1px solid ${op.badge.color}` }}>
                    {op.label}
                  </span>
                  {data.ruta_contrato === op.value && (
                    <span style={{ fontSize: 16, color: op.badge.color }}>✔</span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: "var(--muted3)", lineHeight: 1.4 }}>{op.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Cómo ingresa: define si paga base o la hereda. Va ANTES del monto para que la decisión
            se tome primero y nadie termine tecleando una cifra que no corresponde. */}
        {esNuevo && (
          <div style={{ padding: 16, borderRadius: 16, background: "var(--soft)", border: "1px solid var(--line2)" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>¿Cómo ingresa este cliente?</div>
            <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", gap: 8 }}>
              {([
                { v: false, t: "Paga base inicial", d: "Lo normal: entrega su plata para arrancar." },
                { v: true, t: "Recibe un contrato por cesión", d: "No paga base — la hereda de quien le cede." },
              ] as const).map(o => (
                <button
                  key={String(o.v)}
                  type="button"
                  onClick={() => update({ ingreso_por_cesion: o.v, ...(o.v ? { ingreso_inicial: null } : {}) })}
                  style={{
                    flex: 1, minWidth: 0, textAlign: "left", padding: "10px 12px", borderRadius: 12, cursor: "pointer",
                    border: data.ingreso_por_cesion === o.v ? "2px solid var(--accent)" : "1px solid var(--line2)",
                    background: data.ingreso_por_cesion === o.v ? "var(--accent-soft)" : "var(--card)",
                    boxSizing: "border-box",
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{o.t}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{o.d}</div>
                </button>
              ))}
            </div>
            {data.ingreso_por_cesion && (
              <div style={{ marginTop: 10, fontSize: 12, color: "var(--warn-ink)", background: "var(--warn-soft2)", padding: "8px 10px", borderRadius: 10 }}>
                No se registra ningún movimiento de plata ni se imprime recibo. Quedará marcado como
                <strong> pendiente de cesión</strong> hasta que se le pase el contrato, y saldrá en alertas si pasan días.
              </div>
            )}
          </div>
        )}

        {/* Ingreso inicial — no aplica si viene por cesión: no entrega plata. */}
        {!data.ingreso_por_cesion && (
        <div style={{ padding: 16, borderRadius: 16, background: "var(--warn-soft2)", border: "2px solid #fbbf24" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--warn-ink)", marginBottom: 6 }}>Ingreso inicial</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>
            Mínimo ${INGRESO_MINIMO.toLocaleString("es-CO")} · Ideal ${INGRESO_IDEAL.toLocaleString("es-CO")} (55% de la base de $510.000)
          </div>
          <MoneyInput
            value={data.ingreso_inicial != null ? String(data.ingreso_inicial) : ""}
            onChange={(v) => update({ ingreso_inicial: v === "" ? null : Number(v) })}
          />
          {data.ingreso_inicial != null && data.ingreso_inicial > 0 && (
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: data.ingreso_inicial < INGRESO_MINIMO ? "var(--bad-ink)" : data.ingreso_inicial >= INGRESO_IDEAL ? "var(--ok-ink)" : "var(--warn-ink)" }}>
              {data.ingreso_inicial < INGRESO_MINIMO
                ? `⛔ Por debajo del mínimo ($${INGRESO_MINIMO.toLocaleString("es-CO")})`
                : data.ingreso_inicial >= INGRESO_IDEAL
                ? "✔ Cumple el ideal"
                : "✓ Cumple el mínimo (por debajo del ideal)"}
            </div>
          )}

          {/* Cómo entregó la plata: define a qué lado de la caja entra. El efectivo se cuenta en
              la gaveta y la transferencia contra el extracto — si se confunden, el arqueo de ese
              día no cuadra y nadie sabe por qué. */}
          {esNuevo && (data.ingreso_inicial ?? 0) > 0 && (
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--warn-line)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--warn-ink)", marginBottom: 6 }}>¿Cómo entregó esta plata?</div>
              <div style={{ display: "flex", gap: 8 }}>
                {(["Efectivo", "Transferencia"] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => { setBaseMetodo(m); if (m === "Efectivo") setBaseCuentaId(null); }}
                    style={{
                      flex: 1, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 13,
                      border: baseMetodo === m ? "2px solid var(--accent)" : "1px solid var(--line2)",
                      background: baseMetodo === m ? "var(--accent-soft)" : "var(--card)",
                      color: baseMetodo === m ? "var(--accent-ink)" : "var(--muted2)",
                    }}
                  >
                    {m === "Efectivo" ? "💵 Efectivo" : "🏦 Transferencia"}
                  </button>
                ))}
              </div>
              {baseMetodo === "Transferencia" && (
                <div style={{ marginTop: 10 }}>
                  {/* Todavía no tiene moto, así que no hay grupo: se ofrecen todas las cuentas. */}
                  <SelectorCuentaBanco grupo={null} value={baseCuentaId} onChange={setBaseCuentaId} />
                </div>
              )}
            </div>
          )}
        </div>
        )}

        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--muted2)", marginBottom: 10 }}>Datos personales</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><div style={labelStyle}>Nombre</div><input style={{ ...inputStyle, textTransform: "uppercase" }} value={data.nombre} onChange={(e) => update({ nombre: e.target.value.toUpperCase() })} /></div>
            <div><div style={labelStyle}>Cédula</div><input style={inputStyle} value={data.cedula} onChange={(e) => update({ cedula: e.target.value })} /></div>
            {/* D-098: 22 años o más para ingresar. Al registrar es obligatoria; al editar a uno de
                antes puede quedar vacía. El aviso sale apenas se escribe, antes de tocar Guardar. */}
            <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
              <div style={labelStyle}>Fecha de nacimiento (está en la cédula){esNuevo ? "" : " · si no la tiene, déjela vacía"}</div>
              <input type="date" style={inputStyle} max={hoyISO()} value={data.fecha_nacimiento ?? ""}
                onChange={(e) => update({ fecha_nacimiento: e.target.value || null })} />
              {data.fecha_nacimiento && (() => {
                // D-099: al registrar, la autorización del administrador principal deja entrar de 18 a 21.
                const excepcion = esNuevo ? excepcionEdadDe(data.cedula) : null;
                const problema = esNuevo
                  ? problemaIngreso(data.fecha_nacimiento, hoyISO(), !!excepcion)
                  : problemaNacimiento(data.fecha_nacimiento, hoyISO(), "dato");
                if (problema) return <div style={{ marginTop: 4, fontSize: 12, fontWeight: 600, color: "var(--bad-ink)" }}>⛔ {problema}</div>;
                const edad = edadEnAnios(data.fecha_nacimiento, hoyISO());
                if (excepcion && entraPorExcepcion(data.fecha_nacimiento, hoyISO(), true)) {
                  return <AvisoExcepcionEdad texto={`${edad} años. Entra por excepción`} excepcion={excepcion} />;
                }
                return <div style={{ marginTop: 4, fontSize: 12, color: "var(--muted2)" }}>{edad} {edad === 1 ? "año" : "años"}</div>;
              })()}
            </div>
            <div><div style={labelStyle}>Dirección</div><input style={inputStyle} value={data.direccion} onChange={(e) => update({ direccion: e.target.value })} /></div>
            <div><div style={labelStyle}>Fuente de llegada</div><input style={inputStyle} value={data.fuente_llegada ?? ""} onChange={(e) => update({ fuente_llegada: e.target.value })} /></div>
            {/* QUIÉN LO TRAJO (mig 153). Si es alguien del equipo, esa persona cobra $30.000 en su
                nómina la semana en que este cliente reciba su moto. Va junto a "Fuente de llegada"
                porque responde la misma pregunta —de dónde salió este cliente— pero con un nombre
                al que sí se le puede pagar, en vez de un texto suelto. */}
            <div>
              <div style={labelStyle}>¿Alguien del equipo lo trajo?</div>
              <select
                style={inputStyle}
                value={data.referido_por_funcionario ?? ""}
                onChange={(e) => update(alEscogerDelEquipo(e.target.value || null, subadmins, cedulasEquipo))}
              >
                <option value="">— Nadie / llegó por su cuenta —</option>
                {subadmins.map(s2 => <option key={s2.id} value={s2.id}>{s2.nombre}</option>)}
              </select>
              {data.referido_por_funcionario && (
                <div style={{ fontSize: 11.5, color: "var(--ok-ink)", marginTop: 4, lineHeight: 1.45 }}>
                  Se le pagarán $ 30.000 en su nómina, una sola vez, cuando este cliente reciba su moto.
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--muted2)", marginBottom: 10 }}>Contacto</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><div style={labelStyle}>Teléfono principal</div><input style={inputStyle} value={data.telefono} onChange={(e) => update({ telefono: e.target.value })} /></div>
            <div>
              <div style={labelStyle}>¿Tiene WhatsApp en este número?</div>
              <select style={inputStyle} value={data.mismo_whatsapp ? "si" : "no"} onChange={(e) => update({ mismo_whatsapp: e.target.value === "si" })}>
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
            </div>
            {!data.mismo_whatsapp && (
              <div><div style={labelStyle}>WhatsApp</div><input style={inputStyle} value={data.whatsapp ?? ""} onChange={(e) => update({ whatsapp: e.target.value })} /></div>
            )}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--muted2)", marginBottom: 10 }}>Acompañante <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>(debe ser mujer — obligatorio)</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><div style={labelStyle}>Nombre</div><input style={{ ...inputStyle, textTransform: "uppercase" }} value={data.acompanante_nombre ?? ""} onChange={(e) => update({ acompanante_nombre: e.target.value.toUpperCase() })} /></div>
            <div><div style={labelStyle}>Cédula</div><input style={inputStyle} value={data.acompanante_cedula ?? ""} onChange={(e) => update({ acompanante_cedula: e.target.value })} /></div>
            <div><div style={labelStyle}>Teléfono</div><input style={inputStyle} value={data.acompanante_telefono ?? ""} onChange={(e) => update({ acompanante_telefono: e.target.value })} /></div>
            <div>
              <div style={labelStyle}>¿Vive en la misma dirección que el cliente?</div>
              <select style={inputStyle} value={data.mismo_domicilio_acompanante ? "si" : "no"} onChange={(e) => update({ mismo_domicilio_acompanante: e.target.value === "si" })}>
                <option value="no">No</option>
                <option value="si">Sí</option>
              </select>
            </div>
          </div>
        </div>

        <div style={{ padding: 14, borderRadius: 16, background: "var(--ok-soft)", border: "1px solid var(--ok-line)" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ok-ink)", marginBottom: 10 }}>Referido por (opcional)</div>
          <div style={{ fontSize: 12, color: "var(--ok-ink)", marginBottom: 12 }}>Solo se valida cuando al nuevo cliente se le entrega la moto.</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><div style={labelStyle}>Nombre de quien refirió</div><input style={{ ...estiloTarjeta, textTransform: "uppercase" }} readOnly={tarjetaDeLaApp} value={data.referido_por_nombre ?? ""} onChange={(e) => update({ referido_por_nombre: e.target.value.toUpperCase() })} /></div>
            <div><div style={labelStyle}>Cédula de quien refirió</div><input style={estiloTarjeta} readOnly={tarjetaDeLaApp} value={data.referido_por_cedula ?? ""} onChange={(e) => update({ referido_por_cedula: e.target.value })} /></div>
          </div>
          {tarjetaDeLaApp && delEquipo && (
            <div style={{ fontSize: 12, color: "var(--ok-ink)", marginTop: 8, lineHeight: 1.45 }}>
              Llenada con los datos de <span style={{ textTransform: "uppercase" }}>{delEquipo.nombre}</span> en Usuarios. Para cambiarla, escoja otra persona en «¿Alguien del equipo lo trajo?».
            </div>
          )}
          {faltaCedulaEquipo && delEquipo && (
            <div style={{ fontSize: 12, color: "var(--ok-ink)", marginTop: 8, lineHeight: 1.45 }}>
              Escriba la cédula a mano: <span style={{ textTransform: "uppercase" }}>{delEquipo.nombre}</span> todavía no la tiene guardada en Usuarios.
            </div>
          )}
        </div>

        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--muted2)", marginBottom: 10 }}>Documentos cliente</div>
          <DocsChecklist doc={data.documentos_cliente} onChange={(next) => update({ documentos_cliente: next })} carpeta={data.cedula || "sin-cedula"} subir={subirDocumento} />
        </div>

        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--muted2)", marginBottom: 10 }}>Documentos acompañante <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>(sin hoja de vida ni licencia)</span></div>
          {data.mismo_domicilio_acompanante && (
            <div style={{ marginBottom: 10, padding: "8px 12px", borderRadius: 10, background: "var(--accent-soft4)", border: "1px solid var(--accent-line)", fontSize: 12, color: "var(--accent-ink)", fontWeight: 600 }}>
              ℹ️ Vive con el cliente — usa el mismo recibo público, no se pide uno aparte.
            </div>
          )}
          <DocsChecklist doc={data.documentos_acompanante} onChange={(next) => update({ documentos_acompanante: next })} only={docsAcompanante(data.mismo_domicilio_acompanante)} carpeta={`${data.cedula || "sin-cedula"}-acomp`} subir={subirDocumento} />
        </div>

        <div style={{ padding: 16, borderRadius: 16, background: "#fef9f2", border: "2px solid var(--warn2)" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--warn-ink)", marginBottom: 8 }}>Autorización de tratamiento de datos personales</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12, lineHeight: 1.5 }}>
            De acuerdo con la Ley 1581 de 2012, el cliente autoriza a Club Moteros Cartagena a recolectar, almacenar y tratar sus datos personales
            con fines de identificación, gestión del contrato de arrendamiento y cobro de cartera.
            La firma y huella son opcionales — pueden completarse después.
          </div>
          <CanvasFirma
            label="Firma del cliente"
            modal
            valorInicial={data.autorizacion_datos_firma_url ?? null}
            onChange={(dataUrl) => update({
              autorizacion_datos_firma_url: dataUrl,
              autorizacion_datos_fecha: dataUrl ? new Date().toISOString() : null,
            })}
          />
          <div style={{ marginTop: 12, borderTop: "1px dashed #e7d9c0", paddingTop: 12 }}>
            <div style={{ fontSize: 12, color: "var(--warn-ink)", fontWeight: 700, marginBottom: 8 }}>
              Huellas (índice derecho) — el lector solo lee una a la vez, elija de quién capturar:
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              {(["cliente", "acompanante"] as const).map(w => {
                const yaTiene = w === "cliente"
                  ? data.autorizacion_datos_huella_url
                  : data.acompanante_huella_url;
                return (
                  <button key={w} type="button" onClick={() => setHuellaActiva(w)}
                    style={{ flex: 1, padding: "8px 10px", borderRadius: 10, border: `2px solid ${huellaActiva === w ? "var(--accent)" : "var(--line)"}`, background: huellaActiva === w ? "var(--accent-soft2)" : "var(--card)", color: huellaActiva === w ? "var(--accent)" : "var(--muted)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                    {w === "cliente" ? "Cliente" : "Acompañante"}{yaTiene && !yaTiene.startsWith("data:") ? " ✔" : ""}
                  </button>
                );
              })}
            </div>
            {huellaActiva === "cliente" ? (
              <>
                {data.autorizacion_datos_huella_url && !data.autorizacion_datos_huella_url.startsWith("data:") && (
                  <div style={{ marginBottom: 8, padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, color: "var(--ok-ink)", fontWeight: 600 }}>
                    ✔ Huella del cliente ya registrada — capture de nuevo solo si quiere reemplazarla
                  </div>
                )}
                <LectorHuella key="huella-cliente" label="Huella dactilar del cliente" onChange={(dataUrl) => update({ autorizacion_datos_huella_url: dataUrl })} />
              </>
            ) : (
              <>
                {data.acompanante_huella_url && !data.acompanante_huella_url.startsWith("data:") && (
                  <div style={{ marginBottom: 8, padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, color: "var(--ok-ink)", fontWeight: 600 }}>
                    ✔ Huella del acompañante ya registrada — capture de nuevo solo si quiere reemplazarla
                  </div>
                )}
                <LectorHuella key="huella-acompanante" label="Huella dactilar del acompañante" onChange={(dataUrl) => update({ acompanante_huella_url: dataUrl })} />
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header — oculto en móvil (el header de la app ya dice "Clientes") */}
      {!isMobile && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <h2 style={{ fontSize: 20, margin: 0, color: "var(--text)" }}>Clientes</h2>
          {role === "ADMIN_PRINCIPAL" && <BotonAutorizarMenor22 onClick={() => setAutorizarEdadOpen(true)} />}
        </div>
      )}
      {/* D-099: en el celular el botón va encima de los filtros, porque el título no se muestra. */}
      {isMobile && role === "ADMIN_PRINCIPAL" && !selectedId && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
          <BotonAutorizarMenor22 onClick={() => setAutorizarEdadOpen(true)} />
        </div>
      )}

      {error && <div style={{ marginBottom: 10, color: "var(--bad-ink)", fontSize: 13 }}>Error: {error}</div>}

      {/* Chips de filtro */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: isMobile ? 8 : 14 }}>
        {CHIPS_CLIENTES.map(chip => (
          <Chip
            key={chip.filter}
            activo={filtroEstado === chip.filter}
            count={chip.count}
            onClick={() => { setFiltroEstado(chip.filter); setSelectedId(null); }}
          >
            {chip.label}
          </Chip>
        ))}
      </div>

      {filtroEstado === "Pendiente evaluación" ? (
        <PanelAprobacion
          // MISMA FILA QUE LA DE ENTREGA (regla del dueño, 16-sep): el primero al que se le hizo
          // la visita es el primero que se atiende. Venían de la más nueva a la más vieja, que es
          // justo al revés — el que lleva más esperando quedaba de último.
          clientes={clientes
            .filter(c => c.estado === "Pendiente evaluación")
            .sort((a, b) => (fechaVisitaDe.get(a.id) ?? "9999-12-31").localeCompare(fechaVisitaDe.get(b.id) ?? "9999-12-31"))}
          visitas={visitas}
          role={role}
          onAprobar={async (clienteId, visitaId) => {
            await resolverVisita(visitaId, "Aprobado");
            await cambiarEstadoCliente(clienteId, "Aprobado");
          }}
          onRepetir={async (clienteId, visitaId) => {
            await resolverVisita(visitaId, "Repetir");
            await cambiarEstadoCliente(clienteId, "Listo para visita");
          }}
          onRechazar={async (clienteId, visitaId, motivo) => {
            await resolverVisita(visitaId, "Rechazado");
            await cambiarEstadoCliente(clienteId, "Rechazado");
            if (motivo) await actualizarCliente(clienteId, { estado: "Rechazado" } as never);
          }}
          onAsignarVisita={async (visitaId, subadminId) => { await asignarVisita(visitaId, subadminId); }}
          subadmins={subadmins}
        />
      ) : (
        isMobile ? (
          /* ---- MOBILE LAYOUT ---- */
          selectedId && selectedCliente ? (
            <div>
              <button
                onClick={() => setSelectedId(null)}
                style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--accent)", fontWeight: 700, fontSize: 14, cursor: "pointer", marginBottom: 14, padding: 0 }}
              >
                ← Volver
              </button>
              <div style={{ ...card }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                  <FotoCliente url={selectedCliente.foto_perfil_url} nombre={selectedCliente.nombre} tamano={64}
                    borde={rielCliente(estadoVisual(selectedCliente))} ampliable />
                  {/* Ancho mínimo de 200px: si el nombre no cabe al lado de las etiquetas, las etiquetas bajan.
                      Con `flex: 1` y una palabra larga (MIGUELUCHIRODRIGUEZ) quedaba una letra por renglón. */}
                  <span style={{ fontWeight: 700, fontSize: 18, textTransform: "uppercase", color: "var(--text)", flex: "1 1 200px", minWidth: 0, overflowWrap: "anywhere" }}>{selectedCliente.nombre}</span>
                  <ClienteBadge estado={estadoVisual(selectedCliente)} />
                  <span style={{
                    display: "inline-block", padding: "5px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700,
                    background: selectedCliente.ruta_contrato === "diario" ? "var(--accent-soft3)" : "var(--ok-soft)",
                    color: selectedCliente.ruta_contrato === "diario" ? "var(--accent-ink)" : "var(--ok-ink)",
                  }}>
                    {selectedCliente.ruta_contrato === "diario" ? "Diario" : "Tiempo definido"}
                  </span>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate("ficha_cliente", selectedCliente.id)}
                    style={{ marginBottom: 14, background: "var(--accent-soft2)", color: "var(--accent)", border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
                  >
                    Ver ficha completa →
                  </button>
                )}
                <DetalleClienteContenido
                  selectedCliente={selectedCliente}
                  role={role}
                  visitas={visitasDelCliente(selectedCliente.id)}
                  onEdit={() => abrirEdicion(selectedCliente)}
                  onVisita={() => { setClienteVisitaId(selectedCliente.id); setClienteVisitaNombre(selectedCliente.nombre); }}
                  onExcepcion={() => abrirExcepcion(selectedCliente)}
                  onEstado={cambiarEstadoCliente}
                  onAprobarVisita={handleAprobarVisita}
                  onRepetirVisita={handleRepetirVisita}
                  onEliminar={() => handleEliminarCliente(selectedCliente.id)}
                  subadmins={subadmins}
                  onAsignarVisitaCliente={async (clienteId, subadminId) => { await asignarVisitaCliente(clienteId, subadminId); }}
                  onMarcarVisitaAprobada={visitaId => resolverVisita(visitaId, "Aprobado")}
                  excepcionEdad={excepcionEdadDe(selectedCliente.cedula)}
                />
              </div>
            </div>
          ) : (
            <div>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="🔍 Buscar por nombre, cédula o teléfono..." style={{ ...inputStyle, marginBottom: 10 }} />
              <ChipsGrupo />
              {filtered.length === 0 && clientes.length === 0 ? (
                <div style={{ ...card, textAlign: "center", padding: "40px 24px" }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Sin clientes registrados</div>
                  <button onClick={() => setOpen(true)} style={{ background: "linear-gradient(90deg, var(--accent) 0%, var(--ok2) 100%)", color: "var(--card)", border: "none", borderRadius: 14, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>+ Nuevo cliente</button>
                </div>
              ) : filtered.length === 0 ? (
                <div style={{ ...card, textAlign: "center", padding: 24, color: "var(--muted)" }}>No hay clientes en este filtro.</div>
              ) : (
                <ListBox isMobile>
                  {filtered.map((cliente) => (
                    <ItemLista
                      key={cliente.id}
                      foto={<FotoCliente url={cliente.foto_perfil_url} nombre={cliente.nombre} borde={rielCliente(estadoVisual(cliente))} ampliable />}
                      titulo={cliente.nombre}
                      subtitulo={`${cliente.cedula} · ${cliente.telefono}`}
                      tituloCompleto={filtroEstado === "Aprobado"}
                      marca={etiquetaPrestada(contratoPrestadoDelCliente.get(cliente.id), prestamosReemplazo, todasMotosGrupo)}
                      extra={filtroEstado === "Aprobado" && (
                        // LOS QUE ESPERAN MOTO se leen uno por uno, no de corrido: acá importa el
                        // nombre entero y cuánto entregó de base. Antes el nombre se cortaba en los
                        // laterales y la base no salía: había que abrir la ficha de cada uno.
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
                          <span style={{ fontWeight: 700, color: (cliente.ingreso_inicial ?? 0) > 0 ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                            Base entregada: $ {(cliente.ingreso_inicial ?? 0).toLocaleString("es-CO")}
                          </span>
                          <span style={{ color: "var(--muted)" }}>
                            {fechaVisitaAprobada.get(cliente.id)
                              ? `Visita: ${new Date(fechaVisitaAprobada.get(cliente.id)! + "T12:00:00").toLocaleDateString("es-CO", { day: "2-digit", month: "short" })}`
                              : "Sin visita aprobada"}
                          </span>
                        </div>
                      )}
                      rielColor={rielCliente(estadoVisual(cliente))}
                      right={<>
                        <ClienteBadge estado={estadoVisual(cliente)} />
                        <span style={{
                          display: "inline-block", padding: "3px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
                          background: cliente.ruta_contrato === "diario" ? "var(--accent-soft3)" : "var(--ok-soft)",
                          color: cliente.ruta_contrato === "diario" ? "var(--accent-ink)" : "var(--ok-ink)",
                        }}>{cliente.ruta_contrato === "diario" ? "Diario" : "Tiempo definido"}</span>
                        {(cliente.referidos_confirmados ?? 0) > 0 && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--ok-ink)", whiteSpace: "nowrap" }}>👥 {cliente.referidos_confirmados}</span>
                        )}
                      </>}
                      seleccionado={selectedId === cliente.id}
                      onClick={() => setSelectedId(cliente.id)}
                    />
                  ))}
                </ListBox>
              )}
            </div>
          )
        ) : (
          /* ---- DESKTOP LAYOUT ---- */
          <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
            {/* Left panel */}
            <div style={{ ...card, flex: "1 1 0", minWidth: 0 }}>
              <div style={{ marginBottom: 10 }}>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="🔍 Buscar por nombre, cédula o teléfono..." style={inputStyle} />
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                {FILTROS_CLIENTE.map(f => (
                  <Chip key={f.filter} activo={filtroEstado === f.filter} onClick={() => setFiltroEstado(f.filter)}>
                    {f.label}
                  </Chip>
                ))}
              </div>
              <ChipsGrupo />
              {filtered.length === 0 && clientes.length === 0 ? (
                <div style={{ ...card, textAlign: "center", padding: "40px 24px" }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Sin clientes registrados</div>
                  <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>Registra el primer cliente</div>
                  <button onClick={() => setOpen(true)} style={{ background: "linear-gradient(90deg, var(--accent) 0%, var(--ok2) 100%)", color: "var(--card)", border: "none", borderRadius: 14, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>+ Nuevo cliente</button>
                </div>
              ) : filtered.length === 0 ? (
                <div style={{ ...card, textAlign: "center", padding: 24, color: "var(--muted)" }}>No hay clientes en este filtro.</div>
              ) : (
                <ListBox isMobile>
                  {filtered.map((cliente) => {
                    const activo = selectedId === cliente.id || (!selectedId && filtered[0]?.id === cliente.id);
                    return (
                      <ItemLista
                        key={cliente.id}
                        foto={<FotoCliente url={cliente.foto_perfil_url} nombre={cliente.nombre} borde={rielCliente(estadoVisual(cliente))} ampliable />}
                        titulo={cliente.nombre}
                        subtitulo={`${cliente.cedula} · ${cliente.telefono}`}
                        tituloCompleto={filtroEstado === "Aprobado"}
                        marca={etiquetaPrestada(contratoPrestadoDelCliente.get(cliente.id), prestamosReemplazo, todasMotosGrupo)}
                        extra={filtroEstado === "Aprobado" && (
                          // Misma información que en la lista de celular: esta pantalla tiene las
                          // dos listas separadas y arreglar una sola deja la mitad sin arreglar.
                          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
                            <span style={{ fontWeight: 700, color: (cliente.ingreso_inicial ?? 0) > 0 ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                              Base entregada: $ {(cliente.ingreso_inicial ?? 0).toLocaleString("es-CO")}
                            </span>
                            <span style={{ color: "var(--muted)" }}>
                              {fechaVisitaAprobada.get(cliente.id)
                                ? `Visita: ${new Date(fechaVisitaAprobada.get(cliente.id)! + "T12:00:00").toLocaleDateString("es-CO", { day: "2-digit", month: "short" })}`
                                : "Sin visita aprobada"}
                            </span>
                          </div>
                        )}
                        rielColor={rielCliente(estadoVisual(cliente))}
                        right={<>
                          <ClienteBadge estado={estadoVisual(cliente)} />
                          <span style={{
                            display: "inline-block", padding: "2px 7px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                            background: cliente.ruta_contrato === "diario" ? "var(--accent-soft3)" : "var(--ok-soft)",
                            color: cliente.ruta_contrato === "diario" ? "var(--accent-ink)" : "var(--ok-ink)",
                          }}>{cliente.ruta_contrato === "diario" ? "Diario" : "T. definido"}</span>
                          {cliente.estado === "Listo para visita" && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setClienteVisitaId(cliente.id); setClienteVisitaNombre(cliente.nombre); }}
                              style={{ background: "var(--accent-soft3)", color: "var(--accent-ink)", border: "none", borderRadius: 999, padding: "4px 9px", fontWeight: 700, fontSize: 11, cursor: "pointer" }}
                            >
                              🏠 Visita
                            </button>
                          )}
                        </>}
                        seleccionado={activo}
                        onClick={() => setSelectedId(cliente.id)}
                      />
                    );
                  })}
                </ListBox>
              )}
            </div>

            {/* Right panel */}
            <div style={{ ...card, flex: "0 0 360px" }}>
              {selectedCliente ? (
                <>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
                    <FotoCliente url={selectedCliente.foto_perfil_url} nombre={selectedCliente.nombre} tamano={64}
                      borde={rielCliente(estadoVisual(selectedCliente))} ampliable />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 18, textTransform: "uppercase", color: "var(--text)", overflowWrap: "anywhere" }}>{selectedCliente.nombre}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                        <ClienteBadge estado={estadoVisual(selectedCliente)} />
                        <span style={{
                          display: "inline-block", padding: "5px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700,
                          background: selectedCliente.ruta_contrato === "diario" ? "var(--accent-soft3)" : "var(--ok-soft)",
                          color: selectedCliente.ruta_contrato === "diario" ? "var(--accent-ink)" : "var(--ok-ink)",
                        }}>
                          {selectedCliente.ruta_contrato === "diario" ? "Diario" : "Tiempo definido"}
                        </span>
                      </div>
                    </div>
                  </div>
                  {onNavigate && (
                    <button
                      onClick={() => onNavigate("ficha_cliente", selectedCliente.id)}
                      style={{ marginBottom: 14, background: "var(--accent-soft2)", color: "var(--accent)", border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
                    >
                      Ver ficha completa →
                    </button>
                  )}
                  <DetalleClienteContenido
                    selectedCliente={selectedCliente}
                    role={role}
                    visitas={visitasDelCliente(selectedCliente.id)}
                    onEdit={() => abrirEdicion(selectedCliente)}
                    onVisita={() => { setClienteVisitaId(selectedCliente.id); setClienteVisitaNombre(selectedCliente.nombre); }}
                    onExcepcion={() => abrirExcepcion(selectedCliente)}
                    onEstado={cambiarEstadoCliente}
                    onAprobarVisita={handleAprobarVisita}
                    onRepetirVisita={handleRepetirVisita}
                    onEliminar={() => handleEliminarCliente(selectedCliente.id)}
                    subadmins={subadmins}
                    onAsignarVisitaCliente={async (clienteId, subadminId) => { await asignarVisitaCliente(clienteId, subadminId); }}
                  onMarcarVisitaAprobada={visitaId => resolverVisita(visitaId, "Aprobado")}
                  excepcionEdad={excepcionEdadDe(selectedCliente.cedula)}
                  />
                </>
              ) : (
                <div style={{ color: "var(--muted)", fontSize: 14, padding: "20px 0" }}>Selecciona un cliente para ver su detalle.</div>
              )}
            </div>
          </div>
        )
      )}

      {/* FAB — Nuevo cliente */}
      <button
        onClick={() => setOpen(true)}
        style={{
          position: "fixed",
          bottom: isMobile ? 80 : 28,
          right: 20,
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "linear-gradient(135deg, var(--accent) 0%, var(--ok2) 100%)",
          color: "var(--card)",
          border: "none",
          fontSize: 28,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: "0 4px 18px rgba(2,132,199,0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 50,
        }}
        title="Nuevo cliente"
      >
        +
      </button>

      {open && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 80 }} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 900, background: "var(--card)", borderRadius: 16, padding: 24, maxHeight: "calc(100dvh - 160px)", overflowY: "auto" }}>
            <h3 style={{ margin: 0 }}>Ingresar cliente nuevo</h3>
            {renderClienteForm(form, (patch) => setForm((p) => ({ ...p, ...patch })), true)}
            {formError && <div style={{ marginTop: 12, color: "var(--bad-ink)", fontWeight: 600 }}>{formError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => setOpen(false)} style={secondaryBtn}>Cancelar</button>
              <button onClick={handleGuardar} disabled={guardando} style={primaryBtn}>{guardando ? "Guardando..." : "Guardar cliente"}</button>
            </div>
          </div>
        </div>
      )}

      {editOpen && editForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 60 }} onClick={() => setEditOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 900, background: "var(--card)", borderRadius: 16, padding: 24, maxHeight: "calc(100dvh - 160px)", overflowY: "auto" }}>
            <h3 style={{ margin: 0 }}>Actualizar cliente</h3>
            {renderClienteForm(editForm, (patch) => setEditForm((p) => (p ? { ...p, ...patch } : p)))}
            {formError && <div style={{ marginTop: 12, color: "var(--bad-ink)", fontWeight: 600 }}>{formError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => { setEditOpen(false); setFormError(null); }} style={secondaryBtn}>Cancelar</button>
              <button onClick={guardarEdicion} disabled={guardando} style={primaryBtn}>{guardando ? "Guardando..." : "Guardar cambios"}</button>
            </div>
          </div>
        </div>
      )}

      {autorizarEdadOpen && (
        <ModalAutorizarMenor22
          onCerrar={() => setAutorizarEdadOpen(false)}
          onAutorizar={autorizarMenor22}
          yaAutorizada={excepcionEdadDe}
        />
      )}

      {excepcionOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 70 }} onClick={() => setExcepcionOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, background: "var(--card)", borderRadius: 16, padding: 24 }}>
            <h3 style={{ margin: 0 }}>Permitir continuar por excepción</h3>
            <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
              <div>
                <div style={labelStyle}>Motivo de la excepción</div>
                <textarea style={{ ...inputStyle, minHeight: 80 }} value={excepcionMotivo} onChange={(e) => setExcepcionMotivo(e.target.value)} />
              </div>
              <div>
                <div style={labelStyle}>Plazo máximo</div>
                <input type="date" style={inputStyle} value={excepcionPlazo} onChange={(e) => setExcepcionPlazo(e.target.value)} />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => setExcepcionOpen(false)} style={secondaryBtn}>Cancelar</button>
              <button onClick={confirmarExcepcion} disabled={guardando} style={primaryBtn}>{guardando ? "Guardando..." : "Confirmar excepción"}</button>
            </div>
          </div>
        </div>
      )}

      {clienteVisitaId && (
        <ModalVisita
          clienteId={clienteVisitaId}
          clienteNombre={clienteVisitaNombre}
          onClose={() => setClienteVisitaId(null)}
          onGuardada={() => { setClienteVisitaId(null); }}
        />
      )}

      {reciboBase && <ReciboBaseModal datos={reciboBase} onCerrar={() => setReciboBase(null)} />}

    </div>
  );
}

type DetalleProps = {
  selectedCliente: Cliente;
  role: string;
  visitas: Visita[];
  onEdit: () => void;
  onVisita: () => void;
  onExcepcion: () => void;
  onEstado: (id: string, estado: ClienteEstado) => Promise<{ error: string | null }> | void;
  onAprobarVisita: (id: string, clienteId: string) => void;
  onRepetirVisita: (id: string, clienteId: string) => void;
  onEliminar?: () => void;
  subadmins?: { id: string; nombre: string }[];
  onAsignarVisitaCliente?: (clienteId: string, subadminId: string | null) => Promise<void>;
  /** Marca como aprobada la visita que quedó sin resultado, al aprobar al cliente en la decisión final. */
  onMarcarVisitaAprobada?: (visitaId: string) => Promise<{ error: string | null }>;
  /** D-099: la autorización de edad de su cédula, si la tiene. */
  excepcionEdad?: ExcepcionEdad | null;
};

function miniBtn2(bg: string, color: string): React.CSSProperties {
  return { background: bg, color, border: "none", borderRadius: 999, padding: "8px 12px", fontWeight: 700, fontSize: 13, cursor: "pointer" };
}

function DetalleClienteContenido({ selectedCliente, role, visitas, onEdit, onVisita, onExcepcion, onEstado, onAprobarVisita, onRepetirVisita, onEliminar, subadmins, onAsignarVisitaCliente, onMarcarVisitaAprobada, excepcionEdad }: DetalleProps) {
  const { puede } = useAuth();
  const esPrincipal = role === "ADMIN_PRINCIPAL";
  // Aprobar/repetir visita y la decisión final usan el permiso por persona (igual que
  // PanelAprobacion), no el rol quemado — un override tipo LUMAR debe funcionar aquí también.
  const puedeAprobarVisita = puede("aprobar_visita");
  // Cliente ya operando con contrato: la salida es por Liquidación (cierra contrato + libera
  // moto), no por cambiar el estado a mano — eso dejaría contrato/moto colgados. Por eso se
  // ocultan Rechazar/Retirar/Eliminar en estos estados.
  const conContrato = ["Activo", "En seguimiento", "En riesgo", "En mora"].includes(selectedCliente.estado);
  const { alcanzados, siguiente } = calcularPremioReferidos(selectedCliente.referidos_confirmados ?? 0);
  const [verAnteriores, setVerAnteriores] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  // Devolver la base a quien se retira antes de recibir moto (mig 091). No aplica a quien ya
  // tiene contrato: esa salida es por Liquidación, que además cierra contrato y libera la moto.
  const [devolviendoBase, setDevolviendoBase] = useState(false);
  const baseEntregada = selectedCliente.ingreso_inicial ?? 0;
  const visitasVisibles = verAnteriores ? visitas : visitas.slice(0, 1);

  return (
    <div style={{ marginTop: 16, display: "grid", gap: 12 }}>

      {selectedCliente.lista_negra && (
        <div style={{ padding: 14, borderRadius: 16, background: "var(--text)", color: "var(--soft2)", fontWeight: 700, fontSize: 14 }}>
          ⛔ LISTA NEGRA{selectedCliente.lista_negra_reversible ? " (reversible)" : " (irreversible)"}
          {selectedCliente.motivo_lista_negra && <div style={{ marginTop: 6, fontSize: 13, fontWeight: 400, color: "#d1d5db" }}>{selectedCliente.motivo_lista_negra}</div>}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <InfoBox label="Cédula" value={selectedCliente.cedula} />
        <InfoBox label="Edad" value={textoEdad(selectedCliente.fecha_nacimiento, hoyISO())} />
        <InfoBox label="Teléfono" value={selectedCliente.telefono} />
        <InfoBox label="WhatsApp" value={selectedCliente.whatsapp || "Sin registrar"} />
        <InfoBox label="Fuente" value={selectedCliente.fuente_llegada || "Sin registrar"} full />
        <InfoBox label="Ruta" value={selectedCliente.ruta_contrato === "tiempo_definido" ? "Tiempo definido" : "Diario (acumula base)"} full />
        <InfoBox label="Dirección" value={selectedCliente.direccion} full />
        <InfoBox label="Acompañante" value={`${selectedCliente.acompanante_nombre || "Sin registrar"} · Tel: ${selectedCliente.acompanante_telefono || "Sin teléfono"}`} full />
        {/* D-099: el rastro de la autorización de edad, a la vista de quien abre al cliente. */}
        {excepcionEdad && (
          <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
            <AvisoExcepcionEdad texto="Autorizado por excepción (menor de 22)" excepcion={excepcionEdad} />
          </div>
        )}
      </div>

      {(selectedCliente.referido_por_nombre || selectedCliente.referido_por_cedula) && (
        <div style={{ background: "var(--ok-soft)", borderRadius: 16, padding: 14, border: "1px solid var(--ok-line)" }}>
          <div style={{ fontSize: 12, color: "var(--ok-ink)", fontWeight: 700, marginBottom: 4 }}>REFERIDO POR</div>
          <div style={{ fontSize: 14 }}>{selectedCliente.referido_por_nombre || "Sin nombre"} — {selectedCliente.referido_por_cedula || "Sin cédula"}</div>
        </div>
      )}

      {/* Contador de referidos con premios */}
      {(selectedCliente.referidos_confirmados ?? 0) > 0 || alcanzados.length > 0 ? (
        <div style={{ background: "var(--warn-soft2)", borderRadius: 16, padding: 14, border: "1px solid var(--warn-line)" }}>
          <div style={{ fontSize: 12, color: "var(--warn-ink)", fontWeight: 700, marginBottom: 8 }}>REFERIDOS CONFIRMADOS: {selectedCliente.referidos_confirmados ?? 0}</div>
          {alcanzados.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              {alcanzados.map((p) => (
                <div key={p.hito} style={{ fontSize: 13, color: "var(--ok-ink)" }}>
                  ✔ {p.hito} referidos — {p.premio} {(selectedCliente.premio_referidos_entregado ?? 0) >= p.hito ? "(entregado)" : "⚠ pendiente de entrega"}
                </div>
              ))}
            </div>
          )}
          {siguiente && (
            <div style={{ fontSize: 13, color: "var(--muted)" }}>
              Siguiente premio: {siguiente.premio} con {siguiente.hito} referidos ({siguiente.hito - (selectedCliente.referidos_confirmados ?? 0)} pendientes)
            </div>
          )}
        </div>
      ) : null}

      <div>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Historial de visitas</div>
        {visitas.length === 0 ? (
          <div style={{ color: "var(--muted)", fontSize: 14 }}>Sin visitas registradas.</div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {visitasVisibles.map((v) => (
              <div key={v.id} style={{ padding: 12, borderRadius: 14, background: "var(--soft2)", border: "1px solid var(--line)", display: "grid", gap: 6, fontSize: 13 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 700 }}>{formatDate(v.fecha)}</span>
                  {v.resultado === "Repetir" && (
                    <span style={{ padding: "3px 9px", borderRadius: 999, background: "var(--warn-soft)", color: "var(--warn-ink)", fontSize: 11, fontWeight: 700 }}>🔁 Repetir visita ordenada</span>
                  )}
                  {v.resultado === "Aprobado" && (
                    <span style={{ padding: "3px 9px", borderRadius: 999, background: "var(--ok-soft)", color: "var(--ok-ink)", fontSize: 11, fontWeight: 700 }}>✔ Visita aprobada</span>
                  )}
                  {v.resultado === null && (
                    <span style={{ padding: "3px 9px", borderRadius: 999, background: "var(--line)", color: "var(--muted3)", fontSize: 11, fontWeight: 700 }}>Pendiente de revisar</span>
                  )}
                  {/* La opinión de quien FUE, separada de la decisión de quien APRUEBA. Antes
                      compartían el mismo campo y "✔ Visita aprobada" salía sin que nadie revisara. */}
                  {v.entrevista?.recomendacion && (
                    <span style={{ padding: "3px 9px", borderRadius: 999, background: "var(--accent-soft)", color: "var(--accent-ink)", fontSize: 11, fontWeight: 700 }}>
                      🗒 Recomendó: {v.entrevista.recomendacion}
                    </span>
                  )}
                </div>
                <div><b>Vive allí:</b> {v.entrevista.viveAlli || "Sin registrar"} {v.entrevista.tiempoResidencia ? `· ${v.entrevista.tiempoResidencia}` : ""}</div>
                <div><b>Tipo vivienda:</b> {v.entrevista.tipoVivienda || "Sin registrar"}</div>
                {v.entrevista.composicionFamiliar && <div><b>Familia:</b> {v.entrevista.composicionFamiliar}</div>}
                {v.entrevista.estabilidadLaboral && <div><b>Ingresos:</b> {v.entrevista.estabilidadLaboral}</div>}
                {v.entrevista.dudasCliente && <div><b>Dudas del cliente:</b> {v.entrevista.dudasCliente}</div>}
                <div><b>Recomendación:</b> {v.entrevista.recomendacion || "Sin definir"}</div>
                <div><b>Observaciones:</b> {v.entrevista.observaciones || "Sin observaciones"}</div>
                {v.entrevista.guardaMotoAqui && (
                  <div><b>Guarda la moto aquí:</b> {v.entrevista.guardaMotoAqui}
                    {v.entrevista.guardaMotoAqui === "No" && ` · Dónde: ${v.entrevista.dondeGuardaMoto || "—"}${v.entrevista.condicionesGuardado ? ` (${v.entrevista.condicionesGuardado})` : ""}`}
                  </div>
                )}
                {(v.fotos.clienteFuncionario || v.fotos.fachada) && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                    {v.fotos.clienteFuncionario && (
                      esUrl(v.fotos.clienteFuncionario) ? (
                        <a href={v.fotos.clienteFuncionario} target="_blank" rel="noreferrer" title="Funcionario + visitados"
                           onClick={e => { e.preventDefault(); abrirDocumento(v.fotos.clienteFuncionario); }}>
                          <ImgPrivada src={v.fotos.clienteFuncionario} alt="Funcionario + visitados" style={{ height: 90, borderRadius: 10, objectFit: "cover", border: "2px solid var(--line)" }} />
                        </a>
                      ) : (
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>📎 Personas + funcionario: {v.fotos.clienteFuncionario}</div>
                      )
                    )}
                    {v.fotos.fachada && (
                      esUrl(v.fotos.fachada) ? (
                        <a href={v.fotos.fachada} target="_blank" rel="noreferrer" title="Fachada"
                           onClick={e => { e.preventDefault(); abrirDocumento(v.fotos.fachada); }}>
                          <ImgPrivada src={v.fotos.fachada} alt="Fachada" style={{ height: 90, borderRadius: 10, objectFit: "cover", border: "2px solid var(--line)" }} />
                        </a>
                      ) : (
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>📎 Fachada: {v.fotos.fachada}</div>
                      )
                    )}
                  </div>
                )}
                {v.ubicacion && (
                  <div style={{ marginTop: 4 }}>
                    <a
                      href={`https://www.google.com/maps?q=${v.ubicacion.lat},${v.ubicacion.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: "var(--accent-soft)", color: "var(--accent-ink)", fontWeight: 700, fontSize: 12, textDecoration: "none" }}
                    >
                      📍 Ver ubicación en mapa · {v.ubicacion.lat.toFixed(4)}, {v.ubicacion.lng.toFixed(4)}
                    </a>
                  </div>
                )}
                {/* Antes esto exigía `v.resultado === null` y los botones DESAPARECÍAN.
                    El campo `resultado` lo llena el propio visitador con su "Recomendación"
                    (ModalVisita:151, así desde el 22-jun), así que desde que existe el rol
                    VISITADOR (29-jul) —gente dedicada que sí llena esa casilla— el admin se
                    quedó sin poder mandar una visita a repetir. Nadie cambió código: cambió
                    quién lo usa. La decisión del admin debe estar SIEMPRE disponible. */}
                {puedeAprobarVisita && (
                  <div style={{ display: "flex", gap: 8, marginTop: 4, flexWrap: "wrap", alignItems: "center" }}>
                    {v.resultado !== null && (
                      <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600 }}>
                        Recomendación del visitador: <strong>{v.resultado}</strong> — tu decisión:
                      </span>
                    )}
                    <button onClick={() => onAprobarVisita(v.id, selectedCliente.id)} style={miniBtn2("var(--ok-soft)", "var(--ok-ink)")}>✅ Aprobar visita</button>
                    <button onClick={() => onRepetirVisita(v.id, selectedCliente.id)} style={miniBtn2("var(--warn-soft)", "var(--warn-ink)")}>🔁 Repetir visita</button>
                  </div>
                )}
              </div>
            ))}
            {visitas.length > 1 && (
              <button
                onClick={() => setVerAnteriores((x) => !x)}
                style={{ background: "none", border: "none", color: "var(--muted)", fontWeight: 700, fontSize: 13, cursor: "pointer", textAlign: "left", padding: "4px 2px" }}
              >
                {verAnteriores ? "▾ Ocultar visitas anteriores" : `▸ Visitas anteriores (${visitas.length - 1})`}
              </button>
            )}
          </div>
        )}
      </div>

      <div>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Documentos cliente</div>
        <DocsSummary doc={selectedCliente.documentos_cliente} role={role} />
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Documentos acompañante</div>
        <DocsSummary doc={selectedCliente.documentos_acompanante} only={docsAcompanante(selectedCliente.mismo_domicilio_acompanante)} role={role} />
      </div>

      {documentosFaltantes(selectedCliente).length > 0 && (
        <div style={{ padding: 14, borderRadius: 16, background: "var(--orange-soft)", border: "1px solid var(--orange-soft)", color: "var(--orange-ink)" }}>
          <div style={{ fontWeight: 700 }}>Documentos obligatorios pendientes</div>
          <div style={{ marginTop: 8, display: "grid", gap: 4, fontSize: 13 }}>
            {documentosFaltantes(selectedCliente).map(([key, label, owner]) => (
              <div key={`${owner}-${key}`}>• {owner}: {label}</div>
            ))}
          </div>
          {selectedCliente.excepcion_documental && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--orange-soft)" }}>
              <div><b>Excepción activa:</b> Sí</div>
              <div><b>Motivo:</b> {selectedCliente.excepcion_motivo}</div>
              <div><b>Plazo máximo:</b> {selectedCliente.excepcion_plazo ? formatDate(selectedCliente.excepcion_plazo) : "Sin plazo"}</div>
              {plazoVencido(selectedCliente) && (
                <div style={{ marginTop: 6, fontWeight: 700, color: "var(--bad-ink)" }}>Plazo vencido: inmovilización por documentación incompleta.</div>
              )}
            </div>
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <ClienteBadge estado={estadoVisual(selectedCliente)} />
        {puede("editar_cliente") && <button onClick={onEdit} style={miniBtn2("var(--accent-soft)", "var(--accent-ink)")}>Actualizar datos / documentos</button>}
        {/* RE-VISITA (mig 113, pedido del dueño 22-ago): a un cliente que YA tiene contrato se le
            puede pedir una visita nueva — ej. cambio de moto entregado hoy y la verificación se
            hace después. La regla de siempre del embudo queda idéntica; esto solo AGREGA los
            estados con contrato. Al registrarse, la asignación se limpia sola (trigger 113). */}
        {(() => {
          const esEmbudo = selectedCliente.estado === "Listo para visita";
          const esRevisita = ["Aprobado", "Activo", "En seguimiento", "En riesgo", "En mora"].includes(selectedCliente.estado);
          if (!esEmbudo && !esRevisita) return null;
          return (
            <>
              <button onClick={onVisita} style={miniBtn2("var(--accent-soft3)", "var(--accent-ink)")}>
                {esEmbudo ? "Registrar visita" : "Registrar re-visita"}
              </button>
              {puedeAprobarVisita && subadmins && subadmins.length > 0 && onAsignarVisitaCliente && (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
                    {esEmbudo ? "Asignar a:" : "🏠 Pedir re-visita a:"}
                  </span>
                  <select
                    value={selectedCliente.visita_asignada_a ?? ""}
                    onChange={e => onAsignarVisitaCliente(selectedCliente.id, e.target.value || null)}
                    style={{ padding: "6px 10px", borderRadius: 10, border: "1px solid var(--line2)", fontSize: 12 }}
                  >
                    <option value="">— Sin asignar —</option>
                    {subadmins.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                  </select>
                </div>
              )}
            </>
          );
        })()}
        {puedeAprobarVisita && (
          <>
            {/* "Activar cliente" manual ELIMINADO (caso SERAFIN): ponía Activo a un cliente
                sin contrato — estado mentiroso que además bloqueaba el wizard (exige Aprobado).
                El ÚNICO camino a Activo es el wizard paso 6 (entrega de la moto). */}
            {selectedCliente.estado === "Aprobado" && (
              <>
                <button onClick={() => onEstado(selectedCliente.id, "En seguimiento")} style={miniBtn2("var(--accent-soft)", "var(--accent-ink)")}>En seguimiento</button>
                <button onClick={() => onEstado(selectedCliente.id, "En riesgo")} style={miniBtn2("var(--warn-soft)", "var(--warn-ink)")}>Marcar en riesgo</button>
                <button onClick={() => onEstado(selectedCliente.id, "En mora")} style={miniBtn2("var(--bad-soft)", "var(--bad-ink)")}>En mora</button>
              </>
            )}
            {documentosFaltantes(selectedCliente).length > 0 && (
              <button onClick={onExcepcion} style={miniBtn2("var(--warn-soft)", "var(--warn-ink)")}>Permitir continuar por excepción</button>
            )}
            {!conContrato && (
              <>
                <button onClick={() => onEstado(selectedCliente.id, "Rechazado")} style={miniBtn2("var(--bad-soft)", "var(--bad)")}>Rechazar</button>
                <button onClick={() => onEstado(selectedCliente.id, "Retirado")} style={miniBtn2("var(--indigo-soft)", "var(--violet)")}>Retirar</button>
              </>
            )}
          </>
        )}
        {/* Se retira Y le devuelven su plata: un solo paso que además deja la firma como prueba.
            "Retirar" a secas sigue existiendo para quien no entregó base o no la reclama. */}
        {!conContrato && baseEntregada > 0 && puede("devolver_base") && (
          <button onClick={() => setDevolviendoBase(true)} style={miniBtn2("var(--warn-soft)", "var(--warn-ink)")}>
            ↩️ Devolver base $ {Math.round(baseEntregada).toLocaleString("es-CO")}
          </button>
        )}
        {esPrincipal && onEliminar && !conContrato && (
          <button
            onClick={() => setEliminando(true)}
            style={miniBtn2("var(--bad-soft)", "var(--bad-ink)")}
          >
            🗑 Eliminar cliente
          </button>
        )}
      </div>

      {devolviendoBase && (
        <ModalDevolucionBase
          clienteId={selectedCliente.id}
          nombre={selectedCliente.nombre}
          cedula={selectedCliente.cedula ?? ""}
          montoEntregado={baseEntregada}
          onClose={() => setDevolviendoBase(false)}
        />
      )}

      {eliminando && (
        <>
          <div onClick={() => setEliminando(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", zIndex: 90 }} />
          <div style={{
            position: "fixed", zIndex: 91, top: "50%", left: "50%", transform: "translate(-50%, -50%)",
            width: "min(420px, calc(100vw - 32px))", background: "var(--card)", borderRadius: 18,
            padding: 22, boxShadow: "0 30px 80px rgba(15,23,42,0.35)",
          }}>
            <div style={{ fontSize: 40, textAlign: "center", marginBottom: 8 }}>🗑</div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "var(--text)", textAlign: "center", marginBottom: 8 }}>¿Eliminar a {selectedCliente.nombre}?</div>
            <div style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", marginBottom: 18 }}>Esta acción no se puede deshacer. Solo es posible si el cliente no tiene contratos activos.</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setEliminando(false)} style={{ flex: 1, padding: "11px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--card)", cursor: "pointer", fontWeight: 700, fontSize: 14, color: "var(--muted2)" }}>Cancelar</button>
              <button onClick={() => { setEliminando(false); onEliminar?.(); }} style={{ flex: 1, padding: "11px", borderRadius: 12, border: "none", background: "var(--bad-ink)", color: "var(--card)", cursor: "pointer", fontWeight: 700, fontSize: 14 }}>Sí, eliminar</button>
            </div>
          </div>
        </>
      )}

      {/* Decisión final — siempre al final del detalle */}
      {puedeAprobarVisita && selectedCliente.estado === "Pendiente evaluación" && (
        <DecisionFinal clienteId={selectedCliente.id} onEstado={async (id, estado) => {
          const r = (await onEstado(id, estado)) ?? { error: null };
          if (estado !== "Aprobado" || r.error) return r;
          // Aprobar al cliente aprueba su visita (2-oct): antes la visita quedaba sin resultado y en
          // Reportes salía como "sin anotar" aunque el cliente ya tuviera su moto (7 visitas así).
          const sinMarcar = visitas.filter(v => v.estado !== "Pendiente" && !v.resultado)
            .sort((a, b) => (b.fecha ?? "").localeCompare(a.fecha ?? ""))[0];
          if (!sinMarcar || !onMarcarVisitaAprobada) return r;
          const m = await onMarcarVisitaAprobada(sinMarcar.id);
          return m.error ? { error: `El cliente quedó aprobado, pero no se pudo marcar su visita (${m.error}).` } : r;
        }} />
      )}
    </div>
  );
}

function DecisionFinal({ clienteId, onEstado }: { clienteId: string; onEstado: (id: string, estado: ClienteEstado) => Promise<{ error: string | null }> | void }) {
  const [procesando, setProcesando] = useState<"Aprobado" | "Rechazado" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function decidir(estado: "Aprobado" | "Rechazado") {
    if (procesando) return;
    setProcesando(estado);
    setErrorMsg(null);
    try {
      const result = await onEstado(clienteId, estado);
      if (result && result.error) setErrorMsg(result.error);
    } catch (e) {
      setErrorMsg(String(e));
    } finally {
      setProcesando(null);
    }
  }

  return (
    <div style={{ padding: 16, borderRadius: 16, background: "var(--accent-soft4)", border: "2px solid var(--accent)", marginTop: 4 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)", marginBottom: 4 }}>Decisión final del cliente</div>
      <div style={{ fontSize: 12, color: "var(--muted3)", marginBottom: 12 }}>Tras revisar la visita y los documentos, decide si el cliente queda aprobado o rechazado definitivamente.</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          onClick={() => decidir("Aprobado")}
          disabled={!!procesando}
          style={{ flex: 1, padding: "12px 20px", background: procesando ? "var(--faint)" : "linear-gradient(90deg,var(--ok-ink),var(--ok2))", color: "var(--card)", border: "none", borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: procesando ? "not-allowed" : "pointer", opacity: procesando ? 0.7 : 1 }}
        >
          {procesando === "Aprobado" ? "Aprobando..." : "✅ Aprobar cliente"}
        </button>
        <button
          onClick={() => decidir("Rechazado")}
          disabled={!!procesando}
          style={{ flex: 1, padding: "12px 20px", background: "var(--bad-soft)", color: "var(--bad-ink)", border: "2px solid var(--bad-line)", borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: procesando ? "not-allowed" : "pointer", opacity: procesando ? 0.7 : 1 }}
        >
          {procesando === "Rechazado" ? "Rechazando..." : "❌ Rechazar cliente"}
        </button>
      </div>
      {errorMsg && (
        <div style={{ marginTop: 10, padding: "10px 14px", borderRadius: 10, background: "var(--bad-soft)", color: "var(--bad-ink)", fontWeight: 700, fontSize: 13 }}>
          ⚠️ Error: {errorMsg}
        </div>
      )}
    </div>
  );
}

function InfoBox({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div style={{ background: "var(--soft2)", borderRadius: 10, padding: "5px 10px", gridColumn: full ? "1 / -1" : undefined }}>
      <div style={{ fontSize: 9, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 0.3, fontWeight: 700 }}>{label}</div>
      <div style={{ marginTop: 1, fontSize: 12, fontWeight: 600, color: "var(--text)" }}>{value}</div>
    </div>
  );
}
