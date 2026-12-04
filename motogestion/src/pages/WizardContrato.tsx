import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Cliente } from "../hooks/useClientes";
import type { Moto } from "../hooks/useMotos";
import type { Contrato, FormaPago } from "../hooks/useContratos";
import { calcularFechaFinContrato, useContratos } from "../hooks/useContratos";
import { useLiquidaciones } from "../hooks/useLiquidaciones";
import { generarHTMLContrato, generarHTMLPagare, generarHTMLCertificado, generarHTMLActaEntrega, type FirmasDoc } from "../hooks/useDocumentos";
import Placa from "../components/Placa";
import { htmlAPdfBlob, urlADataUrl } from "../utils/pdf";
import MoneyInput from "../components/MoneyInput";
import CanvasFirma from "../components/CanvasFirma";
import LectorHuella from "../components/LectorHuella";
import ModalConvenio from "../components/ModalConvenio";
import { calcularProrrateoInicial, proximoDiaPago, totalCajasContrato } from "../utils/cicloPago";
import { hoyISO } from "../utils/fecha";
import { edadEnAnios, entraPorExcepcion, problemaIngreso } from "../utils/edad";
import { useExcepcionesEdad } from "../hooks/useExcepcionesEdad";
import { AvisoExcepcionEdad } from "../components/ExcepcionEdad";
import { papelesMoto, resumenPapeles, textoBloqueo } from "../utils/papelesMoto";
import { ANGULOS_FOTO, IconoAngulo, type AnguloFoto } from "../components/FotosAngulos";
import { CONCEPTO_CONVENIO_BASE } from "../utils/cuentaLiquidacion";
import { PISO_BASE } from "../utils/excedenteBase";

type Props = {
  clientes: Cliente[];
  motos: Moto[];
  contratos: Contrato[];
  contratoInicial?: Contrato;
  stepInicial?: number;
  onClose: () => void;
  onCompletado: () => void;
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "11px 13px", borderRadius: 12, border: "1px solid var(--line2)",
  outline: "none", fontSize: 14, boxSizing: "border-box",
};
const labelStyle: React.CSSProperties = { marginBottom: 5, fontSize: 13, fontWeight: 700, color: "var(--muted2)", display: "block" };
const btnPrimary: React.CSSProperties = {
  flex: 1, padding: "12px", borderRadius: 12, border: "none",
  background: "linear-gradient(90deg,var(--accent),var(--accent-ink))", color: "var(--card)",
  fontWeight: 700, fontSize: 14, cursor: "pointer",
};
const btnSecondary: React.CSSProperties = {
  padding: "12px 18px", borderRadius: 12, border: "1px solid var(--line)",
  background: "var(--card)", fontWeight: 700, cursor: "pointer", color: "var(--muted)", fontSize: 13,
};

function fmt(n: number) { return Math.round(n).toLocaleString("es-CO"); }

const CHECKLIST = [
  "Luces delanteras funcionando",
  "Luces traseras funcionando",
  "Frenos funcionando correctamente",
  "Espejos completos",
  "Llantas en buen estado",
  "Tanque con combustible",
  "Prueba de sirena activada",
  "Prueba de apagado remoto",
  "Sin daños visibles",
];


// Prorrateo del primer pago: día entrega NO incluido, primer día de pago SÍ incluido.
// Usa el ciclo compartido (cicloPago.ts) — funciona igual para día de semana (Semanal)
// y fechas de calendario (Quincenal/Mensual).
function calcPrimerPago(
  fecha: string,
  contratoParcial: { forma_pago: FormaPago; dia_pago: string; dias_pago_mes: number[] },
  pagoDiaLS: number,
  pagoDiaDom: number,
) {
  const ctx = { ...contratoParcial, fecha_entrega: fecha, tarifa_diaria: pagoDiaLS, ahorro_diario: 0, tarifa_domingo: pagoDiaDom, ahorro_domingo: 0 };
  const valor = calcularProrrateoInicial(ctx);
  const base = new Date(fecha + "T00:00:00");
  const objetivo = proximoDiaPago(ctx, base);
  const dias = Math.round((objetivo.getTime() - base.getTime()) / 86400000);
  return { dias, fecha: objetivo.toISOString().slice(0, 10), valor };
}

/** Una foto de la entrega, achicada a lo ancho del acta y como dataURL (html2canvas no ve imágenes por enlace). */
async function fotoAchicada(file: File, max = 900): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((ok, mal) => { img.onload = () => ok(); img.onerror = () => mal(new Error("no se pudo leer la foto")); img.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const PASOS_LABELS = ["Datos", "Moto", "Contrato", "Pagaré", "Certificado", "Entrega", "Acta"];

export default function WizardContrato({ clientes, motos, contratos, contratoInicial, stepInicial, onClose, onCompletado }: Props) {
  const { eliminarContratoEnProceso } = useContratos();
  const [step, setStep] = useState(stepInicial ?? 1);
  const [contratoId, setContratoId] = useState<string | null>(contratoInicial?.id ?? null);
  const [contratoData, setContratoData] = useState<Contrato | null>(contratoInicial ?? null);
  const [motoId, setMotoId] = useState<string | null>(contratoInicial?.moto_id ?? null);
  // LA REVISIÓN FINAL (dueño, 16-sep): *"que al final salga a confirmar los datos como nombre y
  // placa bien claros y llamativos, para que se tenga que leer sí o sí, porque a veces hay errores
  // humanos"*. Es una casilla y no un `confirm()` a propósito: un popup se cierra de memoria sin
  // leerlo; marcar una casilla que está AL LADO de los datos obliga a mirarlos.
  const [revisado, setRevisado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [motoEligiendo, setMotoEligiendo] = useState<string | null>(null);
  const entregandoRef = useRef(false);   // anti-doble-toque al entregar (ver handleStep6)
  const [error, setError] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);
  // Convenio obligatorio cuando la base inicial quedó incompleta al crear el contrato.
  const [convenioPendiente, setConvenioPendiente] = useState<{ contratoId: string; falta: number } | null>(null);

  async function handleCancelarYEliminar() {
    if (!contratoId || !contratoData || eliminando) return;
    if (!confirm("¿Eliminar este intento de contrato? Se borrará por completo (moto liberada, fotos/firmas eliminadas). No se puede deshacer.")) return;
    setEliminando(true);
    try {
      const { error: err } = await eliminarContratoEnProceso({ ...contratoData, moto_id: motoId });
      if (err) { setError(err); return; }
      onClose();
    } finally {
      setEliminando(false);
    }
  }
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  // Step 1 form
  const hoy = hoyISO();
  const [form, setForm] = useState({
    cliente_id: contratoInicial?.cliente_id ?? "",
    forma_pago: (contratoInicial?.forma_pago ?? "Semanal") as FormaPago,
    tarifa_ls: String(contratoInicial?.tarifa_diaria ?? 27000),
    tarifa_dom: String(contratoInicial?.tarifa_domingo ?? 14000),
    ahorro_ls: String(contratoInicial?.ahorro_diario ?? 4000),
    ahorro_dom: String(contratoInicial?.ahorro_domingo ?? 2000),
    dia_pago: contratoInicial?.dia_pago ?? "Lunes",
    dias_pago_mes: contratoInicial?.dias_pago_mes ?? ([] as number[]),
    meses: String(contratoInicial?.meses ?? ""),
    ahorro_inicial: String(contratoInicial?.ahorro_inicial ?? ""),
    fecha_entrega: contratoInicial?.fecha_entrega ?? hoy,
  });

  // Step 2 moto
  const [motoBusqueda, setMotoBusqueda] = useState("");

  // Steps 3-4 firmas
  const [firmaContrato, setFirmaContrato] = useState<string | null>(null);
  const [firmaContratoAcomp, setFirmaContratoAcomp] = useState<string | null>(null);
  const [leido3, setLeido3] = useState(false);
  const [firmaPagare, setFirmaPagare] = useState<string | null>(null);
  const [firmaPagareAcomp, setFirmaPagareAcomp] = useState<string | null>(null);
  const [leido4, setLeido4] = useState(false);
  // Huellas (se comparten entre contrato y pagaré — misma persona, mismo dedo).
  // Cliente: se reutiliza la del registro; solo si falta se captura fresca aquí.
  // Acompañante: se captura en el momento de firmar.
  const [huellaClienteFresh, setHuellaClienteFresh] = useState<string | null>(null);
  const [huellaAcompanante, setHuellaAcompanante] = useState<string | null>(null);

  // Step 5 certificado
  const [fotoCert, setFotoCert] = useState<File | null>(null);
  const inputCertCamRef = useRef<HTMLInputElement>(null);
  const inputCertGalRef = useRef<HTMLInputElement>(null);

  // Step 6 entrega
  const [kmInicial, setKmInicial] = useState("");
  // Paso 7 — acta de entrega (mig 202): se firma ANTES de activar el contrato.
  // Las firmas del acta son las del CONTRATO (paso 3, mismo día) — pedido del dueño: «para que no sean
  // tantas firmas». Se traen de donde quedaron guardadas, no de la pantalla: el wizard se puede retomar
  // en el paso 6 otro día y ahí la memoria de la pantalla ya no las tiene.
  const [firmasActa, setFirmasActa] = useState<{ cliente: string | null; acomp: string | null; listo: boolean }>({ cliente: null, acomp: null, listo: false });
  const [leido7, setLeido7] = useState(false);
  const [fotosEntrega, setFotosEntrega] = useState<Partial<Record<AnguloFoto, File>>>({});
  const [checklist, setChecklist] = useState<boolean[]>(CHECKLIST.map(() => false));
  // Las fotos de la entrega para que el cliente las vea en el acta antes de firmar.
  const fotosVista = useMemo(
    () => ANGULOS_FOTO.filter(a => fotosEntrega[a.key]).map(a => ({ label: a.label, url: URL.createObjectURL(fotosEntrega[a.key]!) })),
    [fotosEntrega],
  );
  useEffect(() => () => fotosVista.forEach(f => URL.revokeObjectURL(f.url)), [fotosVista]);

  const clienteActual = clientes.find(c => c.id === (contratoData?.cliente_id ?? form.cliente_id));
  const motoActual = motos.find(m => m.id === motoId);
  // 🔴 LA LIQUIDACIÓN VIEJA QUE QUEDÓ SIN CERRAR (11-sep-2026).
  //
  // Pregunta del dueño: *"¿qué pasa si deja una liquidación pendiente porque sabe que va a quedar
  // debiendo, y llega después a pedir otra pensando que nadie se acordaría?"*. Hoy no pasaba
  // nada: el sistema no lo miraba. Estaba bloqueado por ACCIDENTE —el cliente queda en estado
  // "Activo" y el wizard solo ofrece los "Aprobado"— así que el día que alguien lo aprobara para
  // devolverle una moto, se la entregaba sin decir una palabra.
  //
  // Y ya estaba pasando: 9 liquidaciones sin cerrar donde el cliente queda debiendo, $5.362.000.
  //
  // La regla (decisión del dueño): si la vieja lo deja DEBIENDO, no hay moto nueva hasta
  // resolverla — es plata de la empresa. Si quedó a favor o en ceros y solo falta la firma, sale
  // el aviso pero se puede seguir: no se frena un negocio bueno por un papel.
  const { liquidaciones } = useLiquidaciones();
  const liqPendienteDelCliente = useMemo(() => {
    if (!form.cliente_id) return null;
    const abiertas = liquidaciones.filter(l => l.cliente_id === form.cliente_id && l.estado !== "cerrada" && l.estado !== "anulada");
    if (abiertas.length === 0) return null;
    // Si hay varias, manda la que lo deje debiendo más: es la que decide si se bloquea.
    return abiertas.sort((a, b) => a.saldo_final - b.saldo_final)[0];
  }, [liquidaciones, form.cliente_id]);
  const quedaDebiendo = !!liqPendienteDelCliente && liqPendienteDelCliente.saldo_final < 0;

  // D-098 (3-dic-2026): para ingresar debe tener 22 años o más. Los que se registraron antes de
  // la regla no tienen la fecha: se les pide aquí, antes de la moto. D-099 (4-dic): de 18 a 21
  // entra si el administrador principal autorizó su cédula. La base frena igual al crear el
  // contrato (migs 233 y 236).
  const { de: excepcionEdadDe } = useExcepcionesEdad();
  const excepcionEdadCliente = clienteActual ? excepcionEdadDe(clienteActual.cedula) : null;
  const problemaEdadCliente = clienteActual
    ? (clienteActual.fecha_nacimiento
        ? problemaIngreso(clienteActual.fecha_nacimiento, hoyISO(), !!excepcionEdadCliente)
        : "Falta su fecha de nacimiento. Llénela en Clientes, con «Actualizar datos / documentos», antes de hacerle el contrato.")
    : null;
  const edadPorExcepcion = !!clienteActual && !problemaEdadCliente
    && entraPorExcepcion(clienteActual.fecha_nacimiento, hoyISO(), !!excepcionEdadCliente);

  const clientesAprobados = clientes.filter(c => {
    if (c.estado !== "Aprobado") return false;
    const tieneContrato = contratos.some(ct => ct.cliente_id === c.id && (ct.estado === "Activo" || ct.estado === "En proceso") && ct.id !== contratoId);
    return !tieneContrato;
  });
  // D-077 (11-nov-2026): ninguna moto se entrega si la liquidación del cliente anterior no está
  // cerrada (con o sin firma), sin excepciones. La regla vive en la base (mig 222,
  // `motivo_moto_sin_liquidar`); acá solo se lee para mostrar el candado antes de elegir.
  const [sinLiquidar, setSinLiquidar] = useState<Map<string, string>>(new Map());
  const [errSinLiquidar, setErrSinLiquidar] = useState<string | null>(null);
  useEffect(() => {
    if (step !== 2) return;
    let vivo = true;
    supabase.from("motos_sin_liquidar").select("moto_id, motivo").then(({ data, error }) => {
      if (!vivo) return;
      setErrSinLiquidar(error ? error.message : null);
      setSinLiquidar(new Map((data ?? []).map((r: { moto_id: string; motivo: string }) => [r.moto_id, r.motivo])));
    });
    return () => { vivo = false; };
  }, [step]);

  const motosDisponibles = motos.filter(m => {
    if (motoBusqueda) {
      const q = motoBusqueda.toLowerCase();
      return (m.estado === "Disponible") && (m.placa.toLowerCase().includes(q) || m.marca.toLowerCase().includes(q) || m.modelo.toLowerCase().includes(q));
    }
    return m.estado === "Disponible";
  }).map(m => {
    const papeles = papelesMoto(m, hoy);
    const liquidacion = sinLiquidar.get(m.id) ?? null;
    return { m, papeles, liquidacion, puede: papeles.puedeEntregar && !liquidacion };
  })
    // Las que no se pueden entregar van al final, para que no tapen a las que sí.
    .sort((a, b) => Number(b.puede) - Number(a.puede));

  const tarifaDiaria = Number(form.tarifa_ls) || 0;
  const tarifaDomingo = Number(form.tarifa_dom) || 0;
  const ahorroLS = Number(form.ahorro_ls) || 0;
  const ahorroDom = Number(form.ahorro_dom) || 0;
  const pagoDiaLS = tarifaDiaria + ahorroLS;
  const pagoDiaDom = tarifaDomingo + ahorroDom;
  const valorSemanal = tarifaDiaria > 0 && tarifaDomingo > 0 ? 6 * pagoDiaLS + pagoDiaDom : 0;
  const valorQuincenal = valorSemanal > 0 ? 2 * valorSemanal + pagoDiaLS : 0;
  const valorMensual = valorSemanal > 0 ? 4 * valorSemanal + 2 * pagoDiaLS : 0;
  const valorPeriodo = form.forma_pago === "Semanal" ? valorSemanal
    : form.forma_pago === "Quincenal" ? valorQuincenal
    : form.forma_pago === "Mensual" ? valorMensual : 0;
  const tarifaSemana = 6 * tarifaDiaria + tarifaDomingo;
  const ahorroSemana = valorSemanal > 0 ? valorSemanal - tarifaSemana : 0;
  const baseRequerida = form.forma_pago === "Diario" ? 0
    : form.forma_pago === "Semanal" ? PISO_BASE + valorSemanal
    : form.forma_pago === "Quincenal" ? PISO_BASE + valorQuincenal
    : PISO_BASE + valorMensual;
  const ahorroEntregado = Number(form.ahorro_inicial) || 0;
  const baseSuficiente = ahorroEntregado >= baseRequerida;
  // LIBRO DE CAJAS (spec 11-jul, ver CLAUDE.md): de la base entregada, el período adelantado
  // COMPLETO ($202.000) va a la Caja 1 como pago interno 'adelanto_base' (el trigger de la BD
  // le acredita sus $26.000 de ahorro al llenarla). Lo que queda ($308.000) es el ahorro de
  // apertura. Si entregó menos que el período: todo va al adelanto (caja parcial), apertura 0.
  // Diario NO usa apertura ni cajas: todo lo entregado va a ahorro_acumulado como siempre.
  const ahorroPeriodo = form.forma_pago === "Semanal" ? ahorroSemana
    : form.forma_pago === "Quincenal" ? 2 * ahorroSemana + ahorroLS
    : form.forma_pago === "Mensual" ? 4 * ahorroSemana + 2 * ahorroLS : 0;
  void ahorroPeriodo; // (referencia del desglose; el ahorro de la adelantada lo acredita la BD)
  const adelantoValor = form.forma_pago === "Diario" ? 0 : Math.min(ahorroEntregado, valorPeriodo);
  const aperturaInicial = form.forma_pago === "Diario"
    ? 0
    : Math.max(ahorroEntregado - valorPeriodo, 0);

  const primerLunes = form.forma_pago === "Semanal" && valorSemanal > 0
    ? calcPrimerPago(form.fecha_entrega, { forma_pago: form.forma_pago, dia_pago: "Lunes", dias_pago_mes: [] }, pagoDiaLS, pagoDiaDom) : null;
  const primerMiercoles = form.forma_pago === "Semanal" && valorSemanal > 0
    ? calcPrimerPago(form.fecha_entrega, { forma_pago: form.forma_pago, dia_pago: "Miércoles", dias_pago_mes: [] }, pagoDiaLS, pagoDiaDom) : null;

  // Vista previa del primer pago para Quincenal/Mensual — según las fechas de calendario elegidas.
  const diasCalendarioCompletos = form.forma_pago === "Quincenal"
    ? form.dias_pago_mes.length === 2
    : form.forma_pago === "Mensual"
      ? form.dias_pago_mes.length === 1
      : false;
  const previewCalendario = diasCalendarioCompletos && valorSemanal > 0
    ? calcPrimerPago(form.fecha_entrega, { forma_pago: form.forma_pago, dia_pago: "Lunes", dias_pago_mes: form.dias_pago_mes }, pagoDiaLS, pagoDiaDom)
    : null;

  // Primer día de pago del contrato según lo elegido — ancla de la Caja 1 (fecha_inicio_cajas)
  // y valor del prorrateo (Caja 0) para el motor v2.
  const primerPagoSel = form.forma_pago === "Semanal"
    ? (form.dia_pago === "Lunes" ? primerLunes : primerMiercoles)
    : previewCalendario;
  // Ahorro contenido en el prorrateo: día a día (domingos con su ahorro propio).
  const prorrateoAhorroSel = (() => {
    if (!primerPagoSel || form.forma_pago === "Diario") return 0;
    const base = new Date(form.fecha_entrega + "T00:00:00");
    let total = 0;
    for (let i = 1; i <= primerPagoSel.dias; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      total += d.getDay() === 0 ? ahorroDom : ahorroLS;
    }
    return total;
  })();

  // Paso 7: trae las firmas que el cliente y la acompañante dejaron en el contrato (paso 3).
  useEffect(() => {
    if (step !== 7 || !contratoId) return;
    let vivo = true;
    setFirmasActa({ cliente: null, acomp: null, listo: false });
    const traer = (archivo: string) =>
      urlADataUrl(supabase.storage.from("documentos").getPublicUrl(`firmas/${contratoId}/${archivo}`).data.publicUrl).catch(() => null);
    Promise.all([traer("contrato.png"), traer("contrato_acompanante.png")]).then(([cliente, acomp]) => {
      if (vivo) setFirmasActa({ cliente, acomp, listo: true });
    });
    return () => { vivo = false; };
  }, [step, contratoId]);

  async function subirArchivo(file: File, path: string): Promise<string | null> {
    const { error } = await supabase.storage.from("documentos").upload(path, file, { upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from("documentos").getPublicUrl(path);
    return data.publicUrl;
  }

  async function subirFirmaCanvas(dataUrl: string, path: string): Promise<string | null> {
    const blob = await (await fetch(dataUrl)).blob();
    const { error } = await supabase.storage.from("documentos").upload(path, blob, { contentType: "image/png", upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from("documentos").getPublicUrl(path);
    return data.publicUrl;
  }

  async function subirBlob(blob: Blob, path: string, contentType: string): Promise<string | null> {
    const { error } = await supabase.storage.from("documentos").upload(path, blob, { contentType, upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from("documentos").getPublicUrl(path);
    return data.publicUrl;
  }

  // Arma el objeto de firmas/huellas para incrustar en el PDF. La huella del cliente se
  // reutiliza de su registro (autorizacion_datos_huella_url); si no existe, la fresca
  // capturada aquí. La huella se convierte a dataURL para que html2canvas no la pierda.
  async function construirFirmas(firmaCliente: string, firmaAcomp: string): Promise<FirmasDoc> {
    // Huellas: se reutilizan las capturadas en la oficina (registro/edición). Solo si
    // faltan se usa la fresca capturada aquí como respaldo.
    const huellaRegistroCli = clienteActual?.autorizacion_datos_huella_url
      ? await urlADataUrl(clienteActual.autorizacion_datos_huella_url)
      : null;
    const huellaRegistroAcomp = clienteActual?.acompanante_huella_url
      ? await urlADataUrl(clienteActual.acompanante_huella_url)
      : null;
    const selloFecha = `Firmado digitalmente el ${new Date().toLocaleString("es-CO", { dateStyle: "long", timeStyle: "short" })}`;
    return {
      firmaCliente,
      huellaCliente: huellaRegistroCli ?? huellaClienteFresh,
      firmaAcompanante: firmaAcomp,
      huellaAcompanante: huellaRegistroAcomp ?? huellaAcompanante,
      folio: (contratoId ?? "").slice(0, 8).toUpperCase(),
      selloFecha,
    };
  }

  // Las dos huellas deben existir (registradas en oficina o capturadas aquí) antes de firmar.
  function faltaHuella(): string | null {
    if (!(clienteActual?.autorizacion_datos_huella_url || huellaClienteFresh))
      return "Falta la huella del cliente. Captúrala en la oficina (ficha del cliente) antes de firmar.";
    if (!(clienteActual?.acompanante_huella_url || huellaAcompanante))
      return "Falta la huella del acompañante. Captúrala en la oficina (ficha del cliente) antes de firmar.";
    return null;
  }

  // ── STEP 1: Guardar contrato ──────────────────────────────────────────────
  async function handleStep1() {
    if (!form.cliente_id) { setError("Selecciona un cliente."); return; }
    if (!form.tarifa_ls || !form.tarifa_dom) { setError("Ingresa la tarifa diaria y la tarifa del domingo."); return; }
    if (form.forma_pago !== "Diario" && !form.meses) { setError("Ingresa la duración en meses."); return; }
    if (form.forma_pago === "Quincenal" && form.dias_pago_mes.length !== 2) { setError("Elige las 2 fechas del mes en que paga."); return; }
    if (form.forma_pago === "Mensual" && form.dias_pago_mes.length !== 1) { setError("Elige la fecha del mes en que paga."); return; }
    const cliente = clientes.find(c => c.id === form.cliente_id);
    if (!cliente) { setError("Cliente no encontrado."); return; }
    if (cliente.estado !== "Aprobado") { setError("El cliente debe estar en estado 'Aprobado' para crear un contrato."); return; }
    if (problemaEdadCliente) { setError(`⛔ ${problemaEdadCliente}`); return; }
    if (quedaDebiendo && liqPendienteDelCliente) {
      setError(
        `No se le puede entregar otra moto: tiene la liquidación ${liqPendienteDelCliente.numero} sin cerrar y queda debiendo `
        + `$${Math.abs(liqPendienteDelCliente.saldo_final).toLocaleString("es-CO")}. `
        + "Ciérrala primero en Liquidaciones (cobrando o dejando la deuda registrada) y vuelve.");
      return;
    }

    const diaPago = form.forma_pago === "Diario" ? "Diario" : form.forma_pago === "Semanal" ? form.dia_pago : form.forma_pago;
    const diasPagoMes = form.forma_pago === "Quincenal" || form.forma_pago === "Mensual" ? form.dias_pago_mes : null;

    if (guardando) return;
    setGuardando(true); setError(null);
    try {
      const { data, error: err } = await supabase.from("contratos").insert({
        cliente_id: form.cliente_id,
        forma_pago: form.forma_pago,
        dia_pago: diaPago,
        dias_pago_mes: diasPagoMes,
        valor_semanal: form.forma_pago === "Diario" ? tarifaDiaria : valorSemanal,
        meses: form.forma_pago === "Diario" ? 0 : Number(form.meses),  // Diario no tiene plazo; 0 = sin plazo (la columna es NOT NULL)
        ahorro_inicial: ahorroEntregado,
        fecha_entrega: form.fecha_entrega,
        fecha_fin_contrato: form.forma_pago === "Diario" ? null : calcularFechaFinContrato(form.fecha_entrega, Number(form.meses)),
        tipo_ruta: cliente.ruta_contrato ?? "tiempo_definido",
        tarifa_diaria: tarifaDiaria,
        tarifa_domingo: tarifaDomingo,
        ahorro_diario: ahorroLS,
        ahorro_domingo: ahorroDom,
        base_inicial: baseRequerida || 510000,
        estado: "En proceso",
        // LIBRO DE CAJAS: apertura = entregado − período adelantado (la adelantada entra
        // como pago interno en el paso 6); acumulado arranca en 0 y solo crece pagando.
        // Diario: sin cajas — todo a acumulado (el trigger de base mira esa columna).
        ahorro_apertura: aperturaInicial,
        ahorro_acumulado: form.forma_pago === "Diario" ? ahorroEntregado : 0,
        base_completada: false,
        // Motor v2 (mig 045) — el reparto de pagos lo hace la BD:
        motor_v2: form.forma_pago !== "Diario",
        total_cajas: form.forma_pago === "Diario" ? null : totalCajasContrato(form.forma_pago, Number(form.meses) || 0),
        fecha_inicio_cajas: form.forma_pago === "Diario" ? null : (primerPagoSel?.fecha ?? null),
        prorrateo_total: form.forma_pago === "Diario" ? 0 : (primerPagoSel?.valor ?? 0),
        prorrateo_pagado: 0,
        prorrateo_ahorro: form.forma_pago === "Diario" ? 0 : prorrateoAhorroSel,
      }).select("*").single();
      if (err) { setError(err.message); return; }
      setContratoId(data.id);
      setContratoData(data as Contrato);

      // SALDO CON ORIGEN (mig 115): si la liquidación de su contrato anterior le dejó plata
      // reservada "a favor para el contrato nuevo", entra acá — con la marca de dónde viene en
      // la auditoría, y la liquidación queda apuntando a este contrato para que no se pueda
      // reclamar dos veces. Pedido del dueño (22-ago): "que siempre quede marcado de dónde
      // viene y a dónde se aplica cuando se aplique".
      const { data: liqsConSaldo } = await supabase
        .from("liquidaciones")
        .select("id, numero, saldo_para_nueva")
        .eq("cliente_id", form.cliente_id)
        .eq("estado", "cerrada")
        .gt("saldo_para_nueva", 0)
        .is("contrato_destino_id", null)
        .limit(1);
      const liqOrigen = liqsConSaldo?.[0];
      if (liqOrigen) {
        const { error: errSaldo } = await supabase.from("contratos")
          .update({ saldo_favor_apertura: liqOrigen.saldo_para_nueva })
          .eq("id", data.id);
        if (!errSaldo) {
          await supabase.from("liquidaciones")
            .update({ contrato_destino_id: data.id })
            .eq("id", liqOrigen.id);
          const { data: u } = await supabase.auth.getUser();
          await supabase.from("contratos_auditoria").insert({
            contrato_id: data.id,
            campo: "Saldo a favor de apertura",
            valor_anterior: "0",
            valor_nuevo: `${liqOrigen.saldo_para_nueva} — viene de la liquidación ${liqOrigen.numero}`,
            editado_por: u?.user?.id ?? null,
          });
        }
      }
      if (form.forma_pago !== "Diario" && !baseSuficiente) {
        // El acuerdo de base lleva SOLO el ahorro que falta. Si lo entregado no alcanzó ni para el
        // período adelantado, ese período queda a medio pagar en el libro de cajas y se lo cobran sus
        // semanas normales; meterlo también aquí era cobrárselo dos veces (JORDAN, 26-sep: $45.000).
        setConvenioPendiente({ contratoId: data.id, falta: Math.min(baseRequerida - ahorroEntregado, PISO_BASE) });
      } else {
        setStep(2);
      }
    } finally {
      setGuardando(false);
    }
  }

  // ── STEP 2: Asignar moto ─────────────────────────────────────────────────
  async function handleStep2(mId: string) {
    if (!contratoId) return;
    if (guardando) return;
    const elegida = motos.find(m => m.id === mId);
    if (elegida) {
      const r = papelesMoto(elegida, hoyISO());
      if (!r.puedeEntregar) { setError(textoBloqueo(elegida.placa, r)); return; }
    }
    setGuardando(true); setError(null);
    try {
      // D-077: si la liquidación del cliente anterior no está cerrada, NO se asigna (antes solo
      // avisaba y dejaba seguir). Se pregunta a la base en el momento, no a la lista ya cargada:
      // alguien pudo abrir una liquidación mientras tanto. Si no se puede revisar, tampoco se sigue.
      const { data: motivoLiq, error: errLiq } = await supabase.rpc("motivo_moto_sin_liquidar", { p_moto_id: mId });
      if (errLiq) { setError(`No se pudo revisar la cuenta del cliente anterior de esta moto: ${errLiq.message}`); return; }
      if (motivoLiq) {
        // El aviso de la base ya dice de quién es la moto y qué hacer (mig 235).
        setError(`No se puede entregar ${elegida?.placa ?? "esta moto"}: ${motivoLiq}`);
        return;
      }
      const motoAntes = contratoData?.moto_id ?? null;
      const { error: e1 } = await supabase.from("contratos").update({ moto_id: mId }).eq("id", contratoId);
      if (e1) { setError(e1.message); return; }
      const { error: e2 } = await supabase.from("motos").update({ estado: "Reservada" }).eq("id", mId);
      if (e2) {
        // El candado de la base (mig 222) pudo frenar la reserva: el contrato no se queda apuntando a esta moto.
        await supabase.from("contratos").update({ moto_id: motoAntes }).eq("id", contratoId);
        setError(e2.message);
        return;
      }
      setMotoId(mId);
      setContratoData(prev => prev ? { ...prev, moto_id: mId } : prev);
      setStep(3);
    } finally {
      setGuardando(false);
    }
  }

  // ── STEP 3: Guardar firma contrato ────────────────────────────────────────
  async function handleStep3() {
    if (!leido3) { setError("Confirma que has leído el documento."); return; }
    if (!firmaContrato) { setError("Dibuja la firma del cliente antes de continuar."); return; }
    if (!firmaContratoAcomp) { setError("Dibuja la firma del acompañante antes de continuar."); return; }
    { const fh = faltaHuella(); if (fh) { setError(fh); return; } }
    if (!contratoId || !contratoData || !clienteActual) return;
    if (guardando) return;
    setGuardando(true); setError(null);
    try {
      // Se guarda la firma cruda (auditoría) y se genera el PDF congelado del contrato
      // con firma + huella de ambos incrustadas.
      await subirFirmaCanvas(firmaContrato, `firmas/${contratoId}/contrato.png`);
      await subirFirmaCanvas(firmaContratoAcomp, `firmas/${contratoId}/contrato_acompanante.png`);
      const firmas = await construirFirmas(firmaContrato, firmaContratoAcomp);
      const html = generarHTMLContrato(contratoData, clienteActual, motoActual ?? null, firmas);
      const pdf = await htmlAPdfBlob(html);
      const url = await subirBlob(pdf, `contratos/${contratoId}/contrato.pdf`, "application/pdf");
      if (url) await supabase.from("contratos").update({ contrato_pdf_url: url }).eq("id", contratoId);
      else { setError("No se pudo generar el PDF del contrato. Intenta de nuevo."); return; }
      setStep(4);
    } catch (e) {
      setError("Error al generar el PDF del contrato: " + ((e as Error)?.message ?? String(e)));
    } finally {
      setGuardando(false);
    }
  }

  // ── STEP 4: Guardar firma pagaré ─────────────────────────────────────────
  async function handleStep4() {
    if (!leido4) { setError("Confirma que has leído el documento."); return; }
    if (!firmaPagare) { setError("Dibuja la firma del cliente antes de continuar."); return; }
    if (!firmaPagareAcomp) { setError("Dibuja la firma del acompañante antes de continuar."); return; }
    { const fh = faltaHuella(); if (fh) { setError(fh); return; } }
    if (!contratoId || !contratoData || !clienteActual) return;
    if (guardando) return;
    setGuardando(true); setError(null);
    try {
      await subirFirmaCanvas(firmaPagare, `firmas/${contratoId}/pagare.png`);
      await subirFirmaCanvas(firmaPagareAcomp, `firmas/${contratoId}/pagare_acompanante.png`);
      const firmas = await construirFirmas(firmaPagare, firmaPagareAcomp);
      const html = generarHTMLPagare(contratoData, clienteActual, firmas);
      const pdf = await htmlAPdfBlob(html);
      const url = await subirBlob(pdf, `contratos/${contratoId}/pagare.pdf`, "application/pdf");
      if (url) await supabase.from("contratos").update({ pagare_pdf_url: url }).eq("id", contratoId);
      else { setError("No se pudo generar el PDF del pagaré. Intenta de nuevo."); return; }
      setStep(5);
    } catch (e) {
      setError("Error al generar el PDF del pagaré: " + ((e as Error)?.message ?? String(e)));
    } finally {
      setGuardando(false);
    }
  }

  // ── STEP 5: Subir foto certificado ───────────────────────────────────────
  async function handleStep5() {
    if (!fotoCert) { setError("Sube la foto del certificado de conocimiento."); return; }
    if (!contratoId) return;
    if (guardando) return;
    setGuardando(true); setError(null);
    try {
      const url = await subirArchivo(fotoCert, `certificados/${contratoId}/certificado.${fotoCert.name.split(".").pop()}`);
      await supabase.from("contratos").update({ certificado_pdf_url: url, firma_cliente: true }).eq("id", contratoId);
      setStep(6);
    } catch (e) {
      setError("Error al subir el certificado: " + ((e as Error)?.message ?? String(e)));
    } finally {
      setGuardando(false);
    }
  }

  // ── STEP 6: Revisar la entrega y pasar al acta ──────────────────────────
  function handleStep6() {
    if (!kmInicial) { setError("Ingresa el kilometraje inicial."); return; }
    const faltantes = ANGULOS_FOTO.filter(a => !fotosEntrega[a.key]);
    if (faltantes.length > 0) { setError(`Falta la foto: ${faltantes.map(a => a.label).join(", ")}.`); return; }
    if (motoActual) {
      const r = papelesMoto(motoActual, hoyISO());
      if (!r.puedeEntregar) { setError(textoBloqueo(motoActual.placa, r)); return; }
    }
    setError(null);
    setStep(7);
  }

  // ── STEP 7: Firmar el acta de entrega, entregar y activar ───────────────
  // El acta se guarda ANTES de activar: si no queda firmada y guardada, el contrato no se activa
  // (y repetir es seguro: el acta se reescribe y `activar_entrega` no duplica).
  async function handleStep7() {
    if (!kmInicial) { setError("Ingresa el kilometraje inicial."); setStep(6); return; }
    const faltantes = ANGULOS_FOTO.filter(a => !fotosEntrega[a.key]);
    if (faltantes.length > 0) { setError(`Falta la foto: ${faltantes.map(a => a.label).join(", ")}.`); setStep(6); return; }
    if (!leido7) { setError("Confirma que el cliente leyó el acta."); return; }
    if (!firmasActa.cliente) { setError("No se encontró la firma del contrato (paso 3). Revise la conexión y vuelva a entrar al paso 7."); return; }
    { const fh = faltaHuella(); if (fh) { setError(fh); return; } }
    if (!motoId || !contratoId || !clienteActual) return;
    // Anti-doble-toque inmediato (el estado `guardando` llega un redibujo tarde).
    if (guardando || entregandoRef.current) return;
    entregandoRef.current = true;
    setGuardando(true); setError(null);
    const noQuedoNada = "No quedó nada a medias: revise la conexión y vuelva a tocar Confirmar acta y activar contrato.";
    try {
      // Sin papeles al día no se entrega (27-oct-2026). Se lee la moto otra vez de la base: entre
      // el paso 2 y hoy pudo vencerse algo, o alguien pudo corregir la fecha.
      const { data: papelesBD, error: errPapeles } = await supabase.from("motos")
        .select("placa, fecha_seguro, fecha_tecnomecanica").eq("id", motoId).single();
      if (errPapeles || !papelesBD) { setError(`No se pudo revisar el SOAT y la tecnomecánica de la moto. ${noQuedoNada}`); return; }
      const rPapeles = papelesMoto(papelesBD, hoyISO());
      if (!rPapeles.puedeEntregar) { setError(textoBloqueo(papelesBD.placa, rPapeles)); return; }
      // 1. Las fotos primero. Antes, si una no subía, la entrega seguía sin ella y nadie se enteraba.
      const urls: Record<string, string> = {};
      for (const { key, label } of ANGULOS_FOTO) {
        const file = fotosEntrega[key]!;
        const url = await subirArchivo(file, `entregas/${contratoId}/${key}.${file.name.split(".").pop()}`);
        if (!url) { setError(`No se pudo subir la foto "${label}". ${noQuedoNada}`); return; }
        urls[key] = url;
      }
      // 2. El acta firmada (mig 202). Las fotos van achicadas y como dataURL: html2canvas pierde las
      //    imágenes por enlace, y seis fotos de celular a tamaño completo harían un PDF enorme.
      try {
        const fotosActa = [];
        for (const { key, label } of ANGULOS_FOTO) fotosActa.push({ label, url: await fotoAchicada(fotosEntrega[key]!) });
        const firmas = await construirFirmas(firmasActa.cliente, firmasActa.acomp ?? "");
        firmas.selloFecha = `Firmas tomadas del contrato de arrendamiento firmado por el cliente${firmasActa.acomp ? " y su acompañante" : ""} · ${firmas.selloFecha ?? ""}`;
        const html = generarHTMLActaEntrega(contratoData ?? ({ id: contratoId } as Contrato), clienteActual, motoActual ?? null, {
          km: Number(kmInicial), fotos: fotosActa, checklist: CHECKLIST.map((item, i) => ({ item, ok: checklist[i] })),
        }, firmas);
        const pdf = await htmlAPdfBlob(html, { cortesSeguros: true });
        const urlActa = await subirBlob(pdf, `contratos/${contratoId}/acta_entrega.pdf`, "application/pdf");
        if (!urlActa) { setError(`No se pudo guardar el acta de entrega. ${noQuedoNada}`); return; }
        const { error: errActa } = await supabase.from("contratos").update({ acta_entrega_pdf_url: urlActa }).eq("id", contratoId);
        if (errActa) { setError(`No se guardó el acta de entrega: ${errActa.message} ${noQuedoNada}`); return; }
      } catch (e) {
        setError(`No se pudo armar el acta de entrega: ${(e as Error)?.message ?? String(e)}. ${noQuedoNada}`);
        return;
      }
      // 3. Todo lo demás DE UN SOLO GOLPE en la base (mig 193, 8-oct-2026): la moto (km y fotos), el
      //    contrato "Activo", la moto "Asignada", el cliente "Activo" y la semana adelantada de la base
      //    — o nada. Antes eran cinco llamadas sueltas que no miraban si fallaban: un corte en la mitad
      //    dejaba la entrega a medias sin aviso. Repetirla no duplica (si ya quedó, contesta "ya_estaba").
      //    La semana adelantada sigue siendo un pago interno (`adelanto_base`), fuera de la caja del día:
      //    esa plata ya entró como base inicial.
      const { error: errEntrega } = await supabase.rpc("activar_entrega", {
        p_contrato_id: contratoId,
        p_moto_id: motoId,
        p_cliente_id: clienteActual.id,
        p_km: Number(kmInicial),
        p_fotos: urls,
        p_adelanto: contratoData?.forma_pago !== "Diario" && adelantoValor > 0 ? adelantoValor : 0,
        p_fecha: form.fecha_entrega,
      });
      if (errEntrega) { setError(`No se guardó la entrega: ${errEntrega.message} ${noQuedoNada}`); return; }
      onCompletado();
    } catch (e) {
      setError(`No se guardó la entrega: ${(e as Error)?.message ?? String(e)}. ${noQuedoNada}`);
    } finally {
      setGuardando(false);
      entregandoRef.current = false;
    }
  }

  const pasoTitulos = ["Datos del contrato", "Asignar moto", "Firma — Contrato de arrendamiento", "Firma — Pagaré y carta", "Certificado de conocimiento", "Entrega de la moto", "Acta de entrega — firma"];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 0 : 16, zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 600, background: "var(--card)",
        borderRadius: isMobile ? 0 : 22, display: "flex", flexDirection: "column",
        maxHeight: isMobile ? "100dvh" : "96vh", height: isMobile ? "100dvh" : undefined,
        overflow: "hidden", boxShadow: "0 24px 80px rgba(15,23,42,0.3)",
      }}>

        {/* Header */}
        <div style={{ padding: "16px 20px 12px", background: "var(--ink)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent-hi)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 3 }}>
                Paso {step} de {PASOS_LABELS.length}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--card)" }}>{pasoTitulos[step - 1]}</div>
              {clienteActual && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, textTransform: "uppercase" }}>{clienteActual.nombre}</div>}
              {/* LA PLACA, EN TODOS LOS PASOS (dueño, 16-sep). Desde que se elige la moto queda a
                  la vista hasta el final: en un proceso de seis pasos es fácil creer que se está
                  entregando otra, y el error se descubre con la moto ya afuera. */}
              {motoActual && (
                <div style={{ marginTop: 6, display: "inline-flex", alignItems: "center", gap: 7, background: "rgba(255,255,255,0.1)", borderRadius: 8, padding: "4px 10px" }}>
                  <Placa placa={motoActual.placa} size="sm" />
                  <span style={{ fontSize: 11.5, color: "var(--muted3)" }}>{motoActual.marca} {motoActual.modelo}</span>
                </div>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {contratoId && (
                <button
                  onClick={handleCancelarYEliminar}
                  disabled={eliminando}
                  title="Eliminar este intento de contrato por completo"
                  style={{ background: "rgba(248,113,113,0.15)", border: "none", borderRadius: 999, padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", color: "var(--bad-line)", opacity: eliminando ? 0.6 : 1 }}
                >
                  {eliminando ? "Eliminando..." : "🗑️ Cancelar y eliminar"}
                </button>
              )}
              <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", width: 32, height: 32, borderRadius: "50%", fontSize: 18, cursor: "pointer", color: "var(--card)", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
            </div>
          </div>
          {/* Stepper */}
          <div style={{ display: "flex", gap: 4, marginTop: 12 }}>
            {PASOS_LABELS.map((lbl, i) => (
              <div key={lbl} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{
                  width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 10, fontWeight: 700,
                  background: i + 1 < step ? "var(--ok)" : i + 1 === step ? "var(--accent)" : "rgba(255,255,255,0.1)",
                  color: "var(--card)",
                }}>
                  {i + 1 < step ? "✓" : i + 1}
                </div>
                <div style={{ fontSize: 9, color: i + 1 === step ? "var(--card)" : "var(--muted3)", fontWeight: i + 1 === step ? 700 : 400, textAlign: "center" }}>{lbl}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>

          {/* ── PASO 1: Datos ── */}
          {step === 1 && (
            <div style={{ display: "grid", gap: 14 }}>
              <div>
                <label style={labelStyle}>Cliente</label>
                <select style={inputStyle} value={form.cliente_id} onChange={e => {
                  const c = clientes.find(cl => cl.id === e.target.value);
                  setForm(p => ({
                    ...p,
                    cliente_id: e.target.value,
                    // La ruta "diario" ya no crea contratos Diarios: arrancan Semanal como todos.
                    forma_pago: p.forma_pago === "Diario" ? "Semanal" : p.forma_pago,
                    // Siempre refleja lo pagado al registrarse — el campo no es editable en el wizard.
                    ahorro_inicial: c ? String(c.ingreso_inicial ?? 0) : "",
                  }));
                }}>
                  <option value="">Seleccionar cliente aprobado</option>
                  {clientesAprobados.map(c => <option key={c.id} value={c.id}>{c.nombre.toUpperCase()} · {c.cedula}</option>)}
                </select>

                {/* El aviso va JUNTO AL SELECTOR, no al final: si sale cuando ya llenó tarifas,
                    días de pago y meses, el funcionario ya perdió el trabajo — y la próxima vez
                    aprende a ignorarlo. Rojo si debe (no va a poder seguir), amarillo si solo
                    falta la firma (puede seguir, pero que quede sabiendo). */}
                {liqPendienteDelCliente && (
                  <div style={{
                    marginTop: 10, padding: "11px 13px", borderRadius: 12, fontSize: 13, lineHeight: 1.5,
                    background: quedaDebiendo ? "var(--bad-soft)" : "var(--warn-soft)",
                    border: `1px solid ${quedaDebiendo ? "var(--bad-line)" : "var(--warn-line)"}`,
                    color: quedaDebiendo ? "var(--bad-ink)" : "var(--warn-ink)",
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: 3 }}>
                      {quedaDebiendo
                        ? `Tiene la liquidación ${liqPendienteDelCliente.numero} sin cerrar y queda debiendo $${Math.abs(liqPendienteDelCliente.saldo_final).toLocaleString("es-CO")}`
                        : `Tiene la liquidación ${liqPendienteDelCliente.numero} sin cerrar`}
                    </div>
                    {quedaDebiendo
                      ? <>No se le puede entregar otra moto hasta resolverla. Ciérrala en Liquidaciones
                         —cobrando, o dejando la deuda registrada— y vuelve.</>
                      : <>No lo frena: no quedó debiendo, solo falta terminarla. Pero ciérrala, porque
                         mientras tanto su moto anterior sigue amarrada a ese contrato.</>}
                  </div>
                )}

                {/* Igual que la liquidación: el aviso sale al elegir, no después de llenar todo. */}
                {problemaEdadCliente && (
                  <div style={{
                    marginTop: 10, padding: "11px 13px", borderRadius: 12, fontSize: 13, lineHeight: 1.5,
                    background: "var(--bad-soft)", border: "1px solid var(--bad-line)", color: "var(--bad-ink)",
                  }}>
                    ⛔ {problemaEdadCliente}
                  </div>
                )}
                {edadPorExcepcion && clienteActual && excepcionEdadCliente && (
                  <div style={{ marginTop: 10 }}>
                    <AvisoExcepcionEdad
                      texto={`${clienteActual.nombre.toUpperCase()} tiene ${edadEnAnios(clienteActual.fecha_nacimiento, hoyISO())} años y entra por excepción`}
                      excepcion={excepcionEdadCliente}
                    />
                  </div>
                )}
              </div>

              <div>
                <label style={labelStyle}>Modalidad</label>
                {/* "Diario" se RETIRÓ de los contratos nuevos (decisión del dueño, 22-ago: "ya
                    diarios no habrán más" — la ruta diaria pasa a pagar semanal para tener los
                    ciclos controlados). Además el motor de cajas nunca cubrió al Diario y su
                    reparto nacía torcido (caso ADOLFO). Los diarios EXISTENTES siguen normales. */}
                <select style={inputStyle} value={form.forma_pago} onChange={e => setForm(p => ({ ...p, forma_pago: e.target.value as FormaPago }))}>
                  <option value="Semanal">Semanal — pago cada semana</option>
                  <option value="Quincenal">Quincenal — pago cada 15 días</option>
                  <option value="Mensual">Mensual — pago cada mes</option>
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <MoneyInput label="Tarifa L-S / día" value={form.tarifa_ls} onChange={v => setForm(p => ({ ...p, tarifa_ls: v }))} placeholder="$ 27.000" />
                <MoneyInput label="Tarifa domingo" value={form.tarifa_dom} onChange={v => setForm(p => ({ ...p, tarifa_dom: v }))} placeholder="$ 14.000" />
              </div>

              {form.forma_pago !== "Diario" && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <MoneyInput label="Ahorro L-S / día" value={form.ahorro_ls} onChange={v => setForm(p => ({ ...p, ahorro_ls: v }))} placeholder="$ 4.000" />
                    <MoneyInput label="Ahorro domingo" value={form.ahorro_dom} onChange={v => setForm(p => ({ ...p, ahorro_dom: v }))} placeholder="$ 2.000" />
                  </div>

                  {valorSemanal > 0 && (
                    <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--accent-soft4)", border: "1px solid var(--accent-line)", fontSize: 13 }}>
                      <div style={{ fontWeight: 700, color: "var(--accent-ink)", marginBottom: 8 }}>Desglose del período</div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4, fontSize: 12, color: "var(--muted2)", marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, color: "var(--muted)" }}>Día</div>
                        <div style={{ fontWeight: 700, color: "var(--muted)" }}>Tarifa empresa</div>
                        <div style={{ fontWeight: 700, color: "var(--ok-ink)" }}>Ahorro cliente</div>
                        <div style={{ fontWeight: 700, color: "var(--muted)" }}>Pago día</div>
                        <div>L–S (×6)</div>
                        <div>$ {fmt(tarifaDiaria)}</div>
                        <div style={{ color: "var(--ok-ink)", fontWeight: 700 }}>$ {fmt(ahorroLS)}</div>
                        <div style={{ fontWeight: 700 }}>$ {fmt(pagoDiaLS)}</div>
                        <div>Domingo</div>
                        <div>$ {fmt(tarifaDomingo)}</div>
                        <div style={{ color: "var(--ok-ink)", fontWeight: 700 }}>$ {fmt(ahorroDom)}</div>
                        <div style={{ fontWeight: 700 }}>$ {fmt(pagoDiaDom)}</div>
                      </div>
                      <div style={{ borderTop: "1px solid var(--accent-line)", paddingTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                          <span style={{ color: "var(--muted)", fontSize: 12 }}>Empresa/sem: <strong>$ {fmt(tarifaSemana)}</strong></span>
                          <span style={{ color: "var(--ok-ink)", fontSize: 12 }}>Ahorro/sem: <strong>$ {fmt(ahorroSemana)}</strong></span>
                          <span style={{ color: "var(--muted)", fontSize: 12 }}>Total/sem: <strong>$ {fmt(valorSemanal)}</strong></span>
                        </div>
                        {form.forma_pago !== "Semanal" && (
                          <div style={{ background: "var(--accent)", color: "var(--card)", borderRadius: 8, padding: "6px 10px", fontWeight: 700, fontSize: 13, textAlign: "center" }}>
                            Total {form.forma_pago}: $ {fmt(valorPeriodo)}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {form.forma_pago === "Semanal" && (
                    <div>
                      <label style={labelStyle}>Día de pago</label>
                      <div style={{ display: "flex", gap: 10 }}>
                        {(["Lunes", "Miércoles"] as const).map(dia => {
                          const p = dia === "Lunes" ? primerLunes : primerMiercoles;
                          const active = form.dia_pago === dia;
                          return (
                            <button key={dia} onClick={() => setForm(prev => ({ ...prev, dia_pago: dia }))} style={{
                              flex: 1, padding: "10px 12px", borderRadius: 12, border: `2px solid ${active ? "var(--accent)" : "var(--line)"}`,
                              background: active ? "var(--accent-soft2)" : "var(--card)", cursor: "pointer", textAlign: "left",
                            }}>
                              <div style={{ fontWeight: 700, fontSize: 13, color: active ? "var(--accent)" : "var(--muted2)" }}>{dia}</div>
                              {p && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                                Primer pago: {new Date(p.fecha + "T00:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "short" })}<br />
                                <span style={{ fontWeight: 700, color: active ? "var(--accent)" : "var(--muted2)" }}>$ {fmt(p.valor)}</span> ({p.dias} días)
                              </div>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {(form.forma_pago === "Quincenal" || form.forma_pago === "Mensual") && (
                    <div>
                      <label style={labelStyle}>
                        {form.forma_pago === "Quincenal" ? "Fechas de pago del mes (2)" : "Fecha de pago del mes"}
                      </label>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                        {(form.forma_pago === "Quincenal"
                          ? [[5, 20], [10, 25], [15, 30]]
                          : [[5], [10], [15], [20], [25], [30]]
                        ).map(preset => {
                          const active = form.dias_pago_mes.length === preset.length && preset.every(d => form.dias_pago_mes.includes(d));
                          return (
                            <button key={preset.join("-")} onClick={() => setForm(p => ({ ...p, dias_pago_mes: preset }))} style={{
                              padding: "6px 12px", borderRadius: 10, border: `1px solid ${active ? "var(--accent)" : "var(--line)"}`,
                              background: active ? "var(--accent-soft2)" : "var(--card)", color: active ? "var(--accent)" : "var(--muted)",
                              fontWeight: 700, fontSize: 12, cursor: "pointer",
                            }}>
                              {preset.join(" y ")}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ display: "flex", gap: 10 }}>
                        <div style={{ flex: 1 }}>
                          <input type="number" min="1" max="31" style={inputStyle}
                            value={form.dias_pago_mes[0] ?? ""}
                            placeholder="Día 1 (1-31)"
                            onChange={e => {
                              const v = Math.min(31, Math.max(1, Number(e.target.value) || 1));
                              setForm(p => ({ ...p, dias_pago_mes: form.forma_pago === "Mensual" ? [v] : [v, p.dias_pago_mes[1] ?? v] }));
                            }} />
                        </div>
                        {form.forma_pago === "Quincenal" && (
                          <div style={{ flex: 1 }}>
                            <input type="number" min="1" max="31" style={inputStyle}
                              value={form.dias_pago_mes[1] ?? ""}
                              placeholder="Día 2 (1-31)"
                              onChange={e => {
                                const v = Math.min(31, Math.max(1, Number(e.target.value) || 1));
                                setForm(p => ({ ...p, dias_pago_mes: [p.dias_pago_mes[0] ?? v, v] }));
                              }} />
                          </div>
                        )}
                      </div>
                      {form.forma_pago === "Quincenal" && form.dias_pago_mes.length === 2 && form.dias_pago_mes[0] === form.dias_pago_mes[1] && (
                        <div style={{ fontSize: 12, color: "var(--bad-ink)", marginTop: 4 }}>Las 2 fechas deben ser distintas.</div>
                      )}
                      {previewCalendario && (
                        <div style={{ marginTop: 8, padding: "10px 12px", borderRadius: 12, border: "2px solid var(--accent)", background: "var(--accent-soft2)" }}>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>
                            Primer pago: {new Date(previewCalendario.fecha + "T00:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "short" })}
                          </div>
                          <span style={{ fontWeight: 700, fontSize: 13, color: "var(--accent)" }}>$ {fmt(previewCalendario.valor)}</span>
                          <span style={{ fontSize: 12, color: "var(--muted)" }}> ({previewCalendario.dias} días)</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label style={labelStyle}>Duración (meses)</label>
                    <input type="number" min="1" max="24" style={inputStyle} value={form.meses}
                      onChange={e => setForm(p => ({ ...p, meses: e.target.value }))} placeholder="Máx. 24 meses" />
                    {form.meses && (
                      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent-ink)", marginTop: 3 }}>
                        = {totalCajasContrato(form.forma_pago, Number(form.meses) || 0)} cuotas {form.forma_pago === "Semanal" ? "semanales" : form.forma_pago === "Quincenal" ? "quincenales" : "mensuales"} (calendario real)
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={labelStyle}>Base inicial entregada <span style={{ fontWeight: 400, fontSize: 11, color: "var(--faint)" }}>(del registro del cliente)</span></label>
                    <div style={{
                      padding: "6px 10px", borderRadius: 10, fontSize: 12, lineHeight: 1.4, textAlign: "center",
                      background: form.cliente_id && baseRequerida > 0 ? (baseSuficiente ? "var(--ok-soft)" : "var(--warn-soft)") : "var(--soft)",
                      border: `1px solid ${form.cliente_id && baseRequerida > 0 ? (baseSuficiente ? "var(--ok-line)" : "var(--warn-line)") : "var(--line)"}`,
                    }}>
                      <div>
                        <span style={{ fontWeight: 700, color: "var(--text)" }}>$ {fmt(ahorroEntregado)}</span>
                        {form.cliente_id && valorSemanal > 0 && baseRequerida > 0 && (
                          <span style={{ color: "var(--muted)" }}> de $ {fmt(baseRequerida)}</span>
                        )}
                      </div>
                      {form.cliente_id && valorSemanal > 0 && baseRequerida > 0 && (
                        <div style={{ fontWeight: 700, color: baseSuficiente ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                          {baseSuficiente ? "✅ suficiente" : `falta $ ${fmt(baseRequerida - ahorroEntregado)}`}
                        </div>
                      )}
                      {/* Lo que no alcanzó para el período adelantado se cobra en sus semanas; el
                          acuerdo lleva solo el ahorro. Se dice aquí para que las dos cifras no choquen. */}
                      {form.cliente_id && valorSemanal > 0 && !baseSuficiente && baseRequerida - ahorroEntregado > PISO_BASE && (
                        <div style={{ color: "var(--muted)", marginTop: 2 }}>
                          $ {fmt(baseRequerida - ahorroEntregado - PISO_BASE)} de su primer período se cobran en sus cuotas ·
                          $ {fmt(PISO_BASE)} de ahorro van en el acuerdo
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label style={labelStyle}>Fecha de entrega</label>
                <input type="date" style={inputStyle} value={form.fecha_entrega}
                  onChange={e => setForm(p => ({ ...p, fecha_entrega: e.target.value }))} />
              </div>
            </div>
          )}

          {/* ── PASO 2: Moto ── */}
          {step === 2 && (
            <div>
              <input style={{ ...inputStyle, marginBottom: 12 }} placeholder="Buscar por placa, marca o modelo..."
                value={motoBusqueda} onChange={e => setMotoBusqueda(e.target.value)} />
              {motosDisponibles.length === 0 && (
                <div style={{ textAlign: "center", padding: "32px 16px", color: "var(--muted)", fontSize: 14 }}>
                  No hay motos disponibles{motoBusqueda ? " con ese filtro" : ""}.
                </div>
              )}
              {errSinLiquidar && (
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--bad-ink)", background: "var(--bad-soft)", border: "1px solid var(--bad-line)", borderRadius: 12, padding: "12px 14px", marginBottom: 12 }}>
                  No se pudo revisar si estas motos tienen la liquidación del cliente anterior sin cerrar. Al elegir una, se revisa otra vez.
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {motosDisponibles.slice(0, 30).map(({ m, papeles, liquidacion, puede }) => puede ? (
                  <button key={m.id} onClick={() => {
                    if (!confirm(`¿Confirmas la moto ${m.placa} (${m.marca} ${m.modelo}) para ${(clienteActual?.nombre ?? "").toUpperCase()}?`)) return;
                    setMotoEligiendo(m.id);
                    handleStep2(m.id);
                  }} disabled={guardando} style={{
                    width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)",
                    background: "var(--card)", cursor: "pointer", textAlign: "left", opacity: guardando ? 0.6 : 1,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "var(--accent)" }}>{m.placa}</div>
                        <div style={{ fontSize: 13, color: "var(--muted2)" }}>{m.marca} {m.modelo} · {m.color}</div>
                        <div style={{ fontSize: 11, color: "var(--faint)" }}>{m.grupo} · {m.cilindraje}</div>
                        <div style={{ fontSize: 12, color: "var(--muted2)", marginTop: 4 }}>{resumenPapeles(papeles)}</div>
                        {papeles.avisos.map(a => (
                          <div key={a} style={{ fontSize: 12, fontWeight: 600, color: "var(--warn-ink)", marginTop: 4 }}>{a}. Se puede entregar; renuévelo.</div>
                        ))}
                      </div>
                      {guardando && motoEligiendo === m.id
                        ? <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)" }}>Asignando...</div>
                        : <div style={{ fontSize: 22, color: "var(--accent)" }}>→</div>}
                    </div>
                  </button>
                ) : (
                  // No es un botón: no se puede escoger, y la tarjeta misma dice por qué y dónde arreglarlo.
                  <div key={m.id} style={{
                      width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--bad-line)",
                      background: "var(--bad-soft)", textAlign: "left", boxSizing: "border-box",
                    }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--bad-ink)" }}>{m.placa} · No se puede entregar</div>
                    <div style={{ fontSize: 13, color: "var(--muted2)" }}>{m.marca} {m.modelo} · {m.color}</div>
                    {liquidacion && (
                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--bad-ink)", marginTop: 4 }}>🔒 {liquidacion}</div>
                    )}
                    {papeles.bloqueos.map(b => (
                      <div key={b} style={{ fontSize: 12, fontWeight: 600, color: "var(--bad-ink)", marginTop: 4 }}>{b}</div>
                    ))}
                    {papeles.bloqueos.length > 0 && (
                      <div style={{ fontSize: 12, color: "var(--bad-ink)", marginTop: 4 }}>Actualice la fecha en Motos › {m.placa} › Editar.</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── PASO 3: Firma contrato ── */}
          {step === 3 && clienteActual && contratoData && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", maxHeight: 280, overflowY: "auto", padding: "12px 16px" }}>
                <div style={{ fontSize: 11, lineHeight: 1.7, color: "var(--muted2)" }}
                  dangerouslySetInnerHTML={{ __html: generarHTMLContrato(contratoData, clienteActual, motoActual ?? null) }} />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={leido3} onChange={e => setLeido3(e.target.checked)}
                  style={{ width: 18, height: 18, accentColor: "var(--accent)" }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--muted2)" }}>He leído y acepto el contrato de arrendamiento</span>
              </label>
              <CanvasFirma key="firma-contrato-cliente" label="Firma del cliente" modal opcional={false} onChange={setFirmaContrato} />
              <CanvasFirma key="firma-contrato-acomp" label="Firma del acompañante" modal opcional={false} onChange={setFirmaContratoAcomp} />
              <div style={{ borderTop: "1px dashed var(--line2)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.4 }}>Huellas</div>
                {clienteActual.autorizacion_datos_huella_url ? (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, fontWeight: 600, color: "var(--ok-ink)" }}>
                    ✔ Se usará la huella registrada del cliente
                  </div>
                ) : (
                  <LectorHuella label="Huella del cliente (no está registrada)" onChange={setHuellaClienteFresh} />
                )}
                {clienteActual.acompanante_huella_url ? (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, fontWeight: 600, color: "var(--ok-ink)" }}>
                    ✔ Se usará la huella registrada del acompañante
                  </div>
                ) : huellaAcompanante ? (
                  <LectorHuella label="Huella del acompañante" onChange={setHuellaAcompanante} />
                ) : (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", fontSize: 13, fontWeight: 600, color: "var(--bad-ink)" }}>
                    ⚠ Falta la huella del acompañante — captúrala en la oficina (ficha del cliente → Editar) antes de firmar.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── PASO 4: Firma pagaré ── */}
          {step === 4 && clienteActual && contratoData && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", maxHeight: 280, overflowY: "auto", padding: "12px 16px" }}>
                <div style={{ fontSize: 11, lineHeight: 1.7, color: "var(--muted2)" }}
                  dangerouslySetInnerHTML={{ __html: generarHTMLPagare(contratoData, clienteActual) }} />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={leido4} onChange={e => setLeido4(e.target.checked)}
                  style={{ width: 18, height: 18, accentColor: "var(--accent)" }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--muted2)" }}>He leído y acepto el pagaré y carta de instrucciones</span>
              </label>
              <CanvasFirma key="firma-pagare-cliente" label="Firma del cliente" modal opcional={false} onChange={setFirmaPagare} />
              <CanvasFirma key="firma-pagare-acomp" label="Firma del acompañante" modal opcional={false} onChange={setFirmaPagareAcomp} />
              <div style={{ borderTop: "1px dashed var(--line2)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.4 }}>Huellas</div>
                {(clienteActual.autorizacion_datos_huella_url || huellaClienteFresh) && (clienteActual.acompanante_huella_url || huellaAcompanante) ? (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, fontWeight: 600, color: "var(--ok-ink)" }}>
                    ✔ Se usarán las huellas registradas (cliente y acompañante)
                  </div>
                ) : (
                  <>
                    {!clienteActual.autorizacion_datos_huella_url && !huellaClienteFresh && (
                      <LectorHuella label="Huella del cliente (no está registrada)" onChange={setHuellaClienteFresh} />
                    )}
                    {!clienteActual.acompanante_huella_url && !huellaAcompanante && (
                      <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", fontSize: 13, fontWeight: 600, color: "var(--bad-ink)" }}>
                        ⚠ Falta la huella del acompañante — captúrala en la oficina (ficha del cliente → Editar) antes de firmar.
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── PASO 5: Foto certificado ── */}
          {step === 5 && clienteActual && contratoData && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ padding: "14px 16px", borderRadius: 12, background: "var(--accent-soft4)", border: "1px solid var(--accent-line)" }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--accent-ink)", marginBottom: 6 }}>📋 Certificado de conocimiento</div>
                <div style={{ fontSize: 13, color: "var(--muted2)", lineHeight: 1.6 }}>
                  Verifica que el cliente haya leído y firmado el documento físico. El contenido del certificado es:
                </div>
              </div>
              <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", maxHeight: 300, overflowY: "auto", padding: "12px 16px" }}>
                <div style={{ fontSize: 11, lineHeight: 1.7, color: "var(--muted2)" }}
                  dangerouslySetInnerHTML={{ __html: generarHTMLCertificado(contratoData, clienteActual) }} />
              </div>
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--warn-soft)", border: "1px solid var(--warn-line)", fontSize: 12, color: "var(--warn-ink)", fontWeight: 600 }}>
                Ahora toma una foto al documento físico firmado y súbela como evidencia.
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <label style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "12px", borderRadius: 12, border: "1px solid var(--line2)", background: "var(--soft2)", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>
                  📷 Cámara
                  <input ref={inputCertCamRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }}
                    onChange={e => { const f = e.target.files?.[0]; if (f) setFotoCert(f); }} />
                </label>
                <label style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "12px", borderRadius: 12, border: "1px solid var(--line2)", background: "var(--soft2)", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>
                  🖼 Galería
                  <input ref={inputCertGalRef} type="file" accept="image/*,application/pdf" style={{ display: "none" }}
                    onChange={e => { const f = e.target.files?.[0]; if (f) setFotoCert(f); }} />
                </label>
              </div>

              {fotoCert && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ok-ink)", marginBottom: 6 }}>✅ {fotoCert.name}</div>
                  {fotoCert.type.startsWith("image/") && (
                    <div style={{ borderRadius: 12, overflow: "hidden", maxWidth: 320, border: "1px solid var(--line)" }}>
                      <img src={URL.createObjectURL(fotoCert)} alt="Certificado" style={{ width: "100%", display: "block" }} />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── PASO 6: Entrega ── */}
          {step === 6 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* ANTES DE ENTREGAR — los dos datos que, si están mal, mandan la moto equivocada al
                  cliente equivocado. Grandes, juntos y con una casilla que hay que marcar: es lo
                  último que se ve antes de que la moto salga por la puerta. */}
              <div style={{ padding: "16px 16px 14px", borderRadius: 14, background: "var(--warn-soft)", border: "2px solid var(--warn-ink)" }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: "var(--warn-ink)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                  ⚠️ Revisa antes de entregar
                </div>
                <div style={{ fontSize: 11, color: "var(--warn-ink)", fontWeight: 700, textTransform: "uppercase", opacity: 0.75 }}>Se le entrega a</div>
                <div style={{ fontSize: 21, fontWeight: 800, color: "var(--text)", textTransform: "uppercase", lineHeight: 1.2, wordBreak: "break-word", marginBottom: 12 }}>
                  {clienteActual?.nombre ?? "—"}
                </div>
                <div style={{ fontSize: 11, color: "var(--warn-ink)", fontWeight: 700, textTransform: "uppercase", opacity: 0.75, marginBottom: 5 }}>La moto</div>
                {motoActual ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <Placa placa={motoActual.placa} size="lg" grupo={motoActual.grupo} />
                    <div style={{ fontSize: 13, color: "var(--muted2)", minWidth: 0 }}>{motoActual.marca} {motoActual.modelo} · {motoActual.color}</div>
                  </div>
                ) : <div style={{ fontSize: 14, color: "var(--bad)" }}>Sin moto asignada</div>}

                <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--warn-ink)", cursor: "pointer" }}>
                  <input type="checkbox" checked={revisado} onChange={e => setRevisado(e.target.checked)}
                    style={{ width: 20, height: 20, flexShrink: 0, marginTop: 1, cursor: "pointer" }} />
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text)", lineHeight: 1.45 }}>
                    Leí el nombre y la placa de arriba y son los correctos.
                  </span>
                </label>
              </div>

              <div>
                <label style={labelStyle}>Kilometraje inicial</label>
                <input type="number" style={inputStyle} value={kmInicial}
                  onChange={e => setKmInicial(e.target.value)} placeholder="Ej. 12400" />
              </div>

              <div>
                <div style={labelStyle}>Fotos del estado de la moto (6 obligatorias — la última con la persona que recibe)</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: 8 }}>
                  {ANGULOS_FOTO.map(({ key, label }) => {
                    const file = fotosEntrega[key];
                    return (
                      <div key={key} style={{ borderRadius: 12, border: `1px solid ${file ? "var(--ok-line)" : "var(--line)"}`, background: file ? "var(--ok-soft)" : "var(--soft2)", padding: 8, textAlign: "center" }}>
                        {file ? (
                          <div style={{ position: "relative" }}>
                            <img src={URL.createObjectURL(file)} alt={label} style={{ width: "100%", height: 60, objectFit: "cover", borderRadius: 8 }} />
                            <button onClick={() => setFotosEntrega(p => { const n = { ...p }; delete n[key]; return n; })} style={{
                              position: "absolute", top: -6, right: -6, width: 18, height: 18, borderRadius: "50%",
                              background: "var(--bad)", border: "none", color: "var(--card)", fontSize: 10, cursor: "pointer",
                              display: "flex", alignItems: "center", justifyContent: "center",
                            }}>✕</button>
                          </div>
                        ) : (
                          <div style={{ display: "flex", justifyContent: "center", marginBottom: 2 }}>
                            <IconoAngulo angulo={key} />
                          </div>
                        )}
                        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted2)", marginTop: 4, marginBottom: 6 }}>{label}</div>
                        {!file && (
                          <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                            <label style={{ cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 6, background: "var(--accent)" }} title="Cámara">
                              📷
                              <input type="file" accept="image/*" capture="environment" style={{ display: "none" }}
                                onChange={e => { const f = e.target.files?.[0]; if (f) setFotosEntrega(p => ({ ...p, [key]: f })); }} />
                            </label>
                            <label style={{ cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 6, background: "var(--accent-soft)" }} title="Galería">
                              🖼
                              <input type="file" accept="image/*" style={{ display: "none" }}
                                onChange={e => { const f = e.target.files?.[0]; if (f) setFotosEntrega(p => ({ ...p, [key]: f })); }} />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={labelStyle}>Checklist de condición</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {CHECKLIST.map((item, i) => (
                    <label key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 10, background: checklist[i] ? "var(--ok-soft)" : "var(--soft2)", border: `1px solid ${checklist[i] ? "var(--ok-line)" : "var(--line)"}`, cursor: "pointer" }}>
                      <input type="checkbox" checked={checklist[i]} onChange={e => setChecklist(p => p.map((v, j) => j === i ? e.target.checked : v))}
                        style={{ width: 16, height: 16, accentColor: "var(--ok-ink)" }} />
                      <span style={{ fontSize: 13, fontWeight: checklist[i] ? 700 : 400, color: checklist[i] ? "var(--ok-ink)" : "var(--muted2)" }}>{item}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── PASO 7: Acta de entrega (mig 202) ── */}
          {step === 7 && clienteActual && contratoData && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontSize: 13, color: "var(--muted2)" }}>
                Que el cliente lea el acta: lo que recibe, lo pactado y las condiciones más importantes. Al firmar se activa el contrato.
              </div>
              <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", maxHeight: 320, overflowY: "auto", background: "#ffffff" }}>
                <div style={{ fontSize: 11, lineHeight: 1.6 }}
                  dangerouslySetInnerHTML={{ __html: generarHTMLActaEntrega(contratoData, clienteActual, motoActual ?? null, {
                    km: kmInicial ? Number(kmInicial) : null, fotos: fotosVista,
                    checklist: CHECKLIST.map((item, i) => ({ item, ok: checklist[i] })),
                  }) }} />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={leido7} onChange={e => setLeido7(e.target.checked)}
                  style={{ width: 18, height: 18, accentColor: "var(--accent)" }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--muted2)" }}>El cliente leyó el acta y recibe la moto en este estado</span>
              </label>
              <div style={{ borderTop: "1px dashed var(--line2)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.4 }}>Firmas (las del contrato)</div>
                {!firmasActa.listo ? (
                  <div role="status" style={{ fontSize: 13, color: "var(--muted2)" }}>Trayendo las firmas del contrato…</div>
                ) : firmasActa.cliente ? (
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {[{ img: firmasActa.cliente, quien: "Cliente" }, ...(firmasActa.acomp ? [{ img: firmasActa.acomp, quien: "Acompañante" }] : [])].map(f => (
                      <div key={f.quien} style={{ flex: "1 1 140px", minWidth: 0, border: "1px solid var(--ok-line)", background: "var(--ok-soft)", borderRadius: 10, padding: 8, textAlign: "center" }}>
                        <img src={f.img} alt={`Firma del ${f.quien.toLowerCase()}`} style={{ maxWidth: "100%", maxHeight: 70, objectFit: "contain", background: "#ffffff", borderRadius: 6 }} />
                        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ok-ink)", marginTop: 4 }}>✔ {f.quien}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", fontSize: 13, fontWeight: 600, color: "var(--bad-ink)" }}>
                    ⚠ No se pudo traer la firma del contrato. Revise la conexión, vuelva al paso 6 y entre otra vez.
                  </div>
                )}
                <div style={{ fontSize: 12, color: "var(--muted2)" }}>No hay que firmar otra vez: el acta usa las firmas que hicieron en el contrato.</div>
              </div>
              <div style={{ borderTop: "1px dashed var(--line2)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.4 }}>Huellas</div>
                {(clienteActual.autorizacion_datos_huella_url || huellaClienteFresh) ? (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, fontWeight: 600, color: "var(--ok-ink)" }}>
                    ✔ Va la huella del cliente
                  </div>
                ) : (
                  <LectorHuella label="Huella del cliente (no está registrada)" onChange={setHuellaClienteFresh} />
                )}
                {clienteActual.acompanante_nombre && ((clienteActual.acompanante_huella_url || huellaAcompanante) ? (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--ok-soft)", border: "1px solid var(--ok-line)", fontSize: 13, fontWeight: 600, color: "var(--ok-ink)" }}>
                    ✔ Va la huella del acompañante
                  </div>
                ) : (
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", fontSize: 13, fontWeight: 600, color: "var(--bad-ink)" }}>
                    ⚠ Falta la huella del acompañante — captúrala en la oficina (ficha del cliente → Editar) antes de firmar.
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 10, background: "var(--bad-soft)", color: "var(--bad-ink)", fontWeight: 600, fontSize: 13 }}>
              ⚠️ {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 20px", borderTop: "1px solid var(--line)", background: "var(--soft2)" }}>
          <div style={{ display: "flex", gap: 10 }}>
            {step > 1 && step !== 2 && (
              <button onClick={() => { setError(null); setStep(s => s - 1); }} style={btnSecondary}>← Atrás</button>
            )}
            {step === 1 && (
              <button onClick={handleStep1} disabled={guardando} style={{ ...btnPrimary, opacity: guardando ? 0.6 : 1 }}>
                {guardando ? "Guardando..." : "Guardar y continuar →"}
              </button>
            )}
            {step === 3 && (
              <button onClick={handleStep3} disabled={guardando} style={{ ...btnPrimary, opacity: guardando ? 0.6 : 1 }}>
                {guardando ? "Guardando..." : "Confirmar firma →"}
              </button>
            )}
            {step === 4 && (
              <button onClick={handleStep4} disabled={guardando} style={{ ...btnPrimary, opacity: guardando ? 0.6 : 1 }}>
                {guardando ? "Guardando..." : "Confirmar firma →"}
              </button>
            )}
            {step === 5 && (
              <button onClick={handleStep5} disabled={guardando} style={{ ...btnPrimary, opacity: guardando ? 0.6 : 1 }}>
                {guardando ? "Subiendo..." : "Subir y continuar →"}
              </button>
            )}
            {step === 6 && (
              <button onClick={handleStep6} disabled={guardando || !revisado}
                title={!revisado ? "Primero confirma el nombre y la placa" : undefined}
                style={{ ...btnPrimary, background: (guardando || !revisado) ? "var(--faint)" : "linear-gradient(90deg,var(--ok-ink),var(--ok))", opacity: (guardando || !revisado) ? 0.6 : 1, cursor: (guardando || !revisado) ? "not-allowed" : "pointer" }}>
                {!revisado ? "Confirma arriba para seguir" : "Siguiente: acta de entrega →"}
              </button>
            )}
            {step === 7 && (
              <button onClick={handleStep7} disabled={guardando || !firmasActa.cliente}
                style={{ ...btnPrimary, background: (guardando || !firmasActa.cliente) ? "var(--faint)" : "linear-gradient(90deg,var(--ok-ink),var(--ok))", opacity: (guardando || !firmasActa.cliente) ? 0.6 : 1, cursor: (guardando || !firmasActa.cliente) ? "not-allowed" : "pointer" }}>
                {guardando ? "Guardando el acta y activando..." : !firmasActa.listo ? "Trayendo las firmas..." : "✅ Confirmar acta y activar contrato"}
              </button>
            )}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {convenioPendiente && (
        <ModalConvenio
          contratoId={convenioPendiente.contratoId}
          clienteNombre={clienteActual?.nombre ?? ""}
          metaFija={convenioPendiente.falta}
          // La cifra la calcula el sistema (base requerida − lo que entregó) y NO es negociable:
          // si se pudiera bajar, el cliente quedaría debiendo menos base de la que debe.
          metaBloqueada
          // Sin financiar semanas: la primera ya viene pagada DENTRO de la base (el pago
          // `adelanto_base` de arriba), así que meterla al convenio la cobra dos veces. Fue el
          // defecto de 7 convenios ($1.616.000) hasta el 25-ago — ver ModalConvenio.
          sinFinanciarSemanas
          metaNota="el ahorro que le falta de la base inicial"
          motivoInicial={CONCEPTO_CONVENIO_BASE}
          obligatorio
          onClose={() => { setConvenioPendiente(null); setStep(2); }}
        />
      )}
    </div>
  );
}
