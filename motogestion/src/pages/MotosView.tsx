import React, { useMemo, useState, useEffect, useRef, useLayoutEffect } from "react";

// Busca el ancestro scrolleable de un nodo (para preservar su posición tras un re-render).
function getScrollParent(node: HTMLElement | null): HTMLElement | null {
  let el = node?.parentElement ?? null;
  while (el) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) return el;
    el = el.parentElement;
  }
  return null;
}
import { listaConScroll } from "../styles/shared";
import { ListBox, ItemLista } from "../components/ListaEstandar";
import { useMotos, enLaEmpresa, type GrupoMoto, type Moto, type MotoStatus, type CondicionIngreso, type RetencionData, type DestinoLiberacion } from "../hooks/useMotos";
import { useGrupos } from "../hooks/useGrupos";
import SelectGrupo from "../components/SelectGrupo";
import { useSubadmins, sinAuxiliares } from "../hooks/useSubadmins";
import { useUbicaciones, UBICACION_LABEL, type UbicacionFisica, type MotivoRecepcion, type CondicionVehiculo } from "../hooks/useUbicaciones";
import { useAuth } from "../contexts/AuthContext";
import { useScope } from "../contexts/SubadminScopeContext";
import { useBackGuard } from "../contexts/BackNav";
import { useContratos, ahorroTotal } from "../hooks/useContratos";
import { useClientes } from "../hooks/useClientes";
import { useDeudas } from "../hooks/useDeudas";
import { usePagos } from "../hooks/usePagos";
import { useConvenios } from "../hooks/useConvenios";
import { calcularEstadoCartera, cuotaConvenioDelPeriodo } from "../utils/cicloPago";
import { elegirConvenioPorCobrar } from "../utils/convenioPorCobrar";
import { razonParaInmovilizar, motivoNoInmovilizable, RAZON_INMOVILIZAR_LABEL, MULTA_RECOLECCION, VALOR_LAVADA } from "../utils/inmovilizacion";
import PreguntasRecepcion from "../components/PreguntasRecepcion";
import { contratoParaRecepcion } from "../utils/recepcionDelContrato";
import ModalResolverTiempoFueraServicio from "../components/ModalResolverTiempoFueraServicio";
import Placa from "../components/Placa";
import ModalRecoleccion from "../components/ModalRecoleccion";
import ModalDocumentosMoto from "../components/ModalDocumentosMoto";
import ModalDescargar, { type ColumnaDescarga } from "../components/ModalDescargar";
import AvisoPrestamosMoto from "../components/AvisoPrestamosMoto";
import { usePrestadas } from "../hooks/usePrestadas";
import { avisoMotoPrestamo } from "../components/marcasPrestamo";
import ModalIniciarLiquidacion from "../components/ModalIniciarLiquidacion";
import ModalIngresoTaller from "../components/ModalIngresoTaller";
import { useTaller } from "../hooks/useTaller";
import { ANGULOS_FOTO, IconoAngulo, fotosQueFaltan, type AnguloFoto } from "../components/FotosAngulos";
import { useActaVehiculo, type FotoActa, type VentanaActa } from "../hooks/useActaVehiculo";
import type { MotivoActa } from "../utils/actaVehiculo";
import SeccionActa from "../components/SeccionActa";
import CopiaActa from "../components/CopiaActa";
import { hoyISO, hoyDate as hoyDateFn, fmtFechaCorta } from "../utils/fecha";
import { Chip, Badge, type BadgeTone } from "../components/atomos";

const MOTO_TONE: Record<MotoStatus, BadgeTone> = {
  Disponible: "ok",
  Reservada: "warn",
  Asignada: "accent",
  Mantenimiento: "bad",
  Recuperada: "neutral",
  Fiscalia: "warn",
  Transito: "warn",
  Garantia: "indigo",
  "En traspaso": "ok",
  Vendida: "neutral",
};

function getStatusColors(status: MotoStatus) {
  switch (status) {
    case "Disponible":    return { bg: "var(--ok-soft)", color: "var(--ok-ink)", border: "var(--ok-line)" };
    case "Reservada":     return { bg: "var(--warn-soft)", color: "var(--warn-ink)", border: "#fcd34d" };
    case "Asignada":      return { bg: "var(--accent-soft3)", color: "var(--accent-ink)", border: "var(--accent-line)" };
    case "Mantenimiento": return { bg: "var(--bad-soft)", color: "var(--bad)", border: "#fda4af" };
    case "Recuperada":    return { bg: "var(--line)", color: "var(--muted2)", border: "var(--line2)" };
    case "Fiscalia":      return { bg: "var(--warn-soft)", color: "var(--warn-ink2)", border: "var(--warn-line)" };
    case "Transito":      return { bg: "var(--orange-soft)", color: "var(--orange-ink)", border: "#fdba74" };
    case "Garantia":      return { bg: "#f3e8ff", color: "#6b21a8", border: "#d8b4fe" };
    case "En traspaso":   return { bg: "#ecfdf5", color: "#047857", border: "#6ee7b7" };
    default:              return { bg: "var(--soft)", color: "var(--muted2)", border: "var(--line2)" };
  }
}

const ESTADO_LABEL: Record<MotoStatus, string> = {
  Disponible: "Disponible",
  Reservada: "Reservada",
  Asignada: "Asignada",
  Mantenimiento: "En taller",
  Recuperada: "Recuperada",
  Fiscalia: "Fiscalía",
  Transito: "Tránsito",
  Garantia: "Garantía",
  "En traspaso": "En traspaso",
  Vendida: "Vendida",
};

// De dónde venía físicamente la moto según el motivo de la retención — solo para dejar el rastro
// correcto en el historial de ubicaciones al registrar la salida.
const ORIGEN_RETENCION: Partial<Record<MotoStatus, UbicacionFisica>> = {
  Fiscalia: "fiscalia",
  Transito: "patios_transito",
  Garantia: "taller",
};

function StatusBadge({ status }: { status: MotoStatus }) {
  return <Badge tone={MOTO_TONE[status] ?? "neutral"}>{ESTADO_LABEL[status]}</Badge>;
}

// 19-sep-2026: decía un día MENOS. `new Date("2026-09-14")` se lee como medianoche UTC y en
// Colombia (UTC−5) eso cae el 13 a las 7 pm. Pasaba con el SOAT, la tecnomecánica y cualquier
// fecha suelta. `fmtFechaCorta` ya le pone la hora local antes de convertir — misma cuenta,
// un solo lugar (ver `utils/fecha.ts`).
function formatDate(date: string | null) {
  if (!date) return "Sin registrar";
  return fmtFechaCorta(date);
}

const labelStyle: React.CSSProperties = { marginBottom: 6, fontSize: 14, fontWeight: 600, color: "var(--muted2)" };
const inputStyle: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid var(--line2)", outline: "none", fontSize: 14, boxSizing: "border-box" };

import type { ViewKey } from "../App";

export default function MotosView({ initialFilter = "", initialOpenForm = false, onNavigate }: { initialFilter?: string; initialOpenForm?: boolean; onNavigate?: (view: ViewKey, filter?: string) => void }) {
  const { profile, puede } = useAuth();
  const { motos, loading, error, crearMoto, actualizarMoto, registrarRetencion, liberarRetencion, asignarSubadmin } = useMotos();
  const { paraFiltrar: paraFiltrarGrupos } = useGrupos();
  // Acciones sensibles con permiso por persona (defaults: recolectar/liquidar=ADMIN+SUBADMIN, grupo=ADMIN)
  const puedeRecolectar = puede("recolectar_moto");
  const puedeLiquidar = puede("iniciar_liquidacion");
  const puedeCambiarGrupo = puede("cambiar_grupo_moto");
  const puedeExportar = puede("exportar_datos");
  const puedeRodarTiempo = puede("rodar_tiempo");
  const [abrirDescarga, setAbrirDescarga] = useState(false);
  const { filtrarMotos } = useScope();
  const { contratos, suspenderContrato } = useContratos();
  const { clientes } = useClientes();
  const prestamosReemplazo = usePrestadas();
  // La moto en un préstamo de reemplazo: la prestada dice a quién, la propia guardada dice de quién es.
  const avisoPrestamo = (motoId: string, compacto?: boolean) =>
    avisoMotoPrestamo({ motoId, prestamos: prestamosReemplazo, contratos, clientes, motos, compacto });
  const { deudas, registrarDeuda } = useDeudas();
  const { pagos } = usePagos();
  const { convenios } = useConvenios();
  const { taller, registrarIngreso } = useTaller();
  // Una moto con orden ABIERTA no entra otra vez: se le agrega a la que ya tiene.
  const ordenAbiertaMoto = selectedMotoOrdenAbierta(taller);
  const esAdminOSuperior = profile?.role === "ADMIN" || profile?.role === "ADMIN_PRINCIPAL";
  const [tiempoFueraModal, setTiempoFueraModal] = useState<{ contrato: import("../hooks/useContratos").Contrato; motoPlaca: string; clienteNombre: string; motivo: string; fechaEntrada: string; fechaSalida: string } | null>(null);

  function abrirResolverTiempoSiAplica(moto: Moto, motivo: string, fechaEntrada: string | null | undefined) {
    // 15-sep-2026: pasa de la jerarquia quemada al permiso `rodar_tiempo`, que se prende y apaga
    // por persona desde Usuarios.
    if (!puedeRodarTiempo || !fechaEntrada) return;
    const contratoActivo = contratos.find(c => c.moto_id === moto.id && c.estado === "Activo");
    const fechaSalida = hoyISO();
    const dias = Math.round((new Date(fechaSalida + "T00:00:00").getTime() - new Date(fechaEntrada + "T00:00:00").getTime()) / 86400000);
    if (!contratoActivo || dias <= 0) return;
    const cliente = clientes.find(cl => cl.id === contratoActivo.cliente_id);
    setTiempoFueraModal({ contrato: contratoActivo, motoPlaca: moto.placa, clienteNombre: cliente?.nombre ?? "", motivo, fechaEntrada, fechaSalida });
  }
  const { subadmins } = useSubadmins();
  // Para elegir encargado: el auxiliar no tiene motos a cargo (D-095). Los nombres se siguen
  // buscando en `subadmins` completo.
  const encargables = useMemo(() => sinAuxiliares(subadmins), [subadmins]);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  const { cambiarUbicacion, registrarRecepcion, historialDeMoto } = useUbicaciones();
  const [query, setQuery] = useState("");
  const [filtroEstado] = useState(initialFilter);
  const [filtroGrupo, setFiltroGrupo] = useState<"todos" | GrupoMoto>("todos");
  // Filtro por supervisor (2-nov-2026, solo ADMIN/AP): "todos", "sin" (sin supervisor) o el id de uno.
  // El botón «Sin asignar» es este mismo filtro en "sin": los dos se prenden juntos.
  const [filtroSupervisor, setFiltroSupervisor] = useState<string>("todos");
  // Las vendidas (mig 186) no salen en la lista; este filtro las muestra solas, para encontrarlas.
  const [verVendidas, setVerVendidas] = useState(false);
  // Moto sobre la que se abre la hoja rápida de asignación de sub-admin (solo ADMIN/AP).
  const [asignarMotoId, setAsignarMotoId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Atrás cierra el detalle de la moto en vez de saltar de módulo.
  useBackGuard(selectedId !== null, () => setSelectedId(null));
  const [open, setOpen] = useState(initialOpenForm);
  const [openRecepcion, setOpenRecepcion] = useState(false);
  const [openUbicacion, setOpenUbicacion] = useState(false);
  const [openRetencion, setOpenRetencion] = useState(false);
  const [openLiberarRetencion, setOpenLiberarRetencion] = useState(false);
  // Router "Registrar novedad": una sola puerta que enruta al flujo correcto.
  const [openNovedad, setOpenNovedad] = useState(false);
  // Meter la moto al taller desde aquí abre EXACTAMENTE el mismo formulario del módulo Taller
  // (12-sep-2026). Antes no había opción: el funcionario le cambiaba el estado a mano y la moto
  // quedaba en taller SIN orden — invisible para el mecánico, sin diagnóstico, sin costo y sin
  // rastro del arreglo.
  const [openTaller, setOpenTaller] = useState(false);
  const [openDocsMoto, setOpenDocsMoto] = useState(false);
  const [recoleccionMoto, setRecoleccionMoto] = useState<Moto | null>(null);
  const [liquidacionMoto, setLiquidacionMoto] = useState<Moto | null>(null);

  // Atrás cierra el modal/overlay abierto más reciente (LIFO) antes de cambiar de módulo.
  useBackGuard(recoleccionMoto !== null, () => setRecoleccionMoto(null));
  useBackGuard(liquidacionMoto !== null, () => setLiquidacionMoto(null));
  useBackGuard(tiempoFueraModal !== null, () => setTiempoFueraModal(null));
  useBackGuard(asignarMotoId !== null, () => setAsignarMotoId(null));
  useBackGuard(openNovedad, () => setOpenNovedad(false));
  useBackGuard(openTaller, () => setOpenTaller(false));
  useBackGuard(openRetencion, () => setOpenRetencion(false));
  useBackGuard(openLiberarRetencion, () => setOpenLiberarRetencion(false));
  useBackGuard(openUbicacion, () => setOpenUbicacion(false));
  useBackGuard(openRecepcion, () => setOpenRecepcion(false));
  useBackGuard(openDocsMoto, () => setOpenDocsMoto(false));
  useBackGuard(open, () => setOpen(false));
  const [guardando, setGuardando] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [msgDetalle, setMsgDetalle] = useState<string | null>(null);
  // El error de un modal se muestra DENTRO del modal. `msgDetalle` se pinta en el panel de detalle,
  // que queda TAPADO por el modal abierto — y encima en verde, con cara de mensaje bueno. Por eso
  // el funcionario llenaba el formulario de recepción, tocaba Guardar y "no pasaba nada": el error
  // estaba ahí, detrás, y parecía un éxito (reportado el 9-sep-2026 con un SUBADMIN).
  const [modalError, setModalError] = useState<string | null>(null);
  const [editandoMoto, setEditandoMoto] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Moto & { color: string }>>({});
  const [editError, setEditError] = useState<string | null>(null);
  const [editGuardando, setEditGuardando] = useState(false);

  const [formRetencion, setFormRetencion] = useState<{
    tipo: "Fiscalia" | "Transito" | "Garantia";
    fecha: string;
    numero_caso: string;
    detalle: string;
  }>({ tipo: "Fiscalia", fecha: "", numero_caso: "", detalle: "" });

  const [ubicacionSalidaRetencion, setUbicacionSalidaRetencion] = useState<UbicacionFisica>("bodega");
  const [destinoLiberar, setDestinoLiberar] = useState<DestinoLiberacion>("taller");

  const [formRec, setFormRec] = useState({
    motivo: "nuevo_registro" as MotivoRecepcion,
    condicion_general: "buena" as CondicionVehiculo,
    descripcion_danos: "",
    kilometros: "",
    ubicacion_destino: "bodega" as UbicacionFisica,
    nombre_entrega: "",
    observaciones: "",
    // Las dos preguntas nuevas (2-sep): lavada (crea deuda) y cómo llegó la llave (rastro).
    lavado: false,
    llave_entregada: null as boolean | null,
  });
  // Fotos del estado del vehículo al recibirlo (dataURLs; se suben a Storage al guardar)
  // 6 fotos guiadas por ángulo (incl. la persona) — misma evidencia que la recolección,
  // exigida en toda recepción/entrega para respaldo legal de a quién se recibió/entregó.
  const [fotosRec, setFotosRec] = useState<Partial<Record<AnguloFoto, string>>>({});
  // Entrega voluntaria: ¿la trajo el cliente (sin costo) o hubo que ir a buscarla (MULTA_RECOLECCION)?
  const [recFueBuscada, setRecFueBuscada] = useState(false);

  const [formUbic, setFormUbic] = useState({
    ubicacion_nueva: "bodega" as UbicacionFisica,
    detalle: "",
    motivo: "",
  });

  const [form, setForm] = useState({
    placa: "",
    grupo: "" as GrupoMoto,   // vacío a propósito: antes caía en RASTREADOR sin que nadie lo escogiera
    marca: "",
    modelo: "",
    color: "",
    numero_motor: "",
    numero_chasis: "",
    lugar_matricula: "",
    cilindraje: "",
    fecha_seguro: "",
    fecha_tecnomecanica: "",
    propietario: "",
    numero_serie: "",
    estado: "Disponible" as MotoStatus,
    condicion_ingreso: "nueva" as CondicionIngreso,
    observaciones: "",
  });

  // Todos los filtros menos el del supervisor: de acá salen la lista y el número al lado de cada
  // supervisor, para que ese número sea siempre las motos que aparecen al escogerlo.
  const sinFiltroSupervisor = useMemo(() => {
    let list = filtrarMotos(motos).filter(m => [m.placa, m.marca, m.modelo, m.grupo].join(" ").toLowerCase().includes(query.toLowerCase()));
    if (filtroEstado === "retencion") list = list.filter(m => ["Fiscalia","Transito","Garantia"].includes(m.estado));
    else if (filtroEstado.startsWith("grupo:")) list = list.filter(m => m.grupo === filtroEstado.replace("grupo:", ""));
    else if (filtroEstado) list = list.filter(m => m.estado === filtroEstado);
    if (filtroGrupo !== "todos") list = list.filter(m => m.grupo === filtroGrupo);
    return list.filter(m => verVendidas ? !enLaEmpresa(m) : enLaEmpresa(m));
  }, [motos, query, filtroEstado, filtroGrupo, filtrarMotos, verVendidas]);
  const filtered = useMemo(() => {
    if (filtroSupervisor === "todos") return sinFiltroSupervisor;
    if (filtroSupervisor === "sin") return sinFiltroSupervisor.filter(m => !m.subadmin_id);
    return sinFiltroSupervisor.filter(m => m.subadmin_id === filtroSupervisor);
  }, [sinFiltroSupervisor, filtroSupervisor]);
  // Cada supervisor que tiene motos (no salen los que no tienen ninguna), con cuántas le salen con los
  // demás filtros. El escogido se queda en la lista aunque con esos filtros le salgan 0.
  const opcionesSupervisor = useMemo(() => {
    const ids = new Set(filtrarMotos(motos).flatMap(m => m.subadmin_id ? [m.subadmin_id] : []));
    if (filtroSupervisor !== "todos" && filtroSupervisor !== "sin") ids.add(filtroSupervisor);
    const cuantas = new Map<string, number>();
    for (const m of sinFiltroSupervisor) if (m.subadmin_id) cuantas.set(m.subadmin_id, (cuantas.get(m.subadmin_id) ?? 0) + 1);
    return [...ids]
      .map(id => {
        const nombre = subadmins.find(s => s.id === id)?.nombre;
        return { id, nombre: nombre ? nombre.toLocaleUpperCase("es") : "Sin nombre", n: cuantas.get(id) ?? 0 };
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [motos, filtrarMotos, sinFiltroSupervisor, filtroSupervisor, subadmins]);
  const nSinSupervisor = useMemo(() => sinFiltroSupervisor.filter(m => !m.subadmin_id).length, [sinFiltroSupervisor]);
  const nVendidas = useMemo(() => filtrarMotos(motos).filter(m => !enLaEmpresa(m)).length, [motos, filtrarMotos]);

  // Nombre del sub-admin a cargo (solo ADMIN/AP puede leer estos nombres por RLS).
  const nombreSubadmin = (id: string | null | undefined) =>
    id ? (subadmins.find(s => s.id === id)?.nombre ?? "—") : null;

  // Conservar el scroll al asignar un sub-admin: la asignación dispara un realtime que
  // recarga la lista; sin esto, la vista se percibe saltando al inicio. Se guarda la
  // posición del contenedor scrolleable antes de asignar y se restaura tras el refresh.
  const listWrapRef = useRef<HTMLDivElement>(null);
  const savedScroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (savedScroll.current == null) return;
    const sp = getScrollParent(listWrapRef.current);
    if (sp) sp.scrollTop = savedScroll.current;
    savedScroll.current = null;
  }, [motos]);

  // Columnas ofrecidas en la descarga. Marcadas por defecto solo las que sirven para identificar
  // la moto de un vistazo; el resto se marca a mano. Nunca se ofrecen enlaces a Storage (fotos,
  // tarjeta de propiedad): un link dentro de un Excel reenviado abre sin sesión — solo "Sí / No".
  const COLUMNAS_MOTOS = useMemo<ColumnaDescarga<Moto>[]>(() => {
    const contratoDe = (m: Moto) => contratos.find(c => c.moto_id === m.id && (c.estado === "Activo" || c.estado === "Suspendido"));
    const clienteDe = (m: Moto) => { const c = contratoDe(m); return c ? clientes.find(cl => cl.id === c.cliente_id) : undefined; };
    return [
      { key: "placa", rotulo: "Placa", porDefecto: true, ancho: 90, valor: m => m.placa },
      { key: "grupo", rotulo: "Grupo", porDefecto: true, ancho: 110, valor: m => m.grupo },
      { key: "estado", rotulo: "Estado", porDefecto: true, ancho: 110, valor: m => ESTADO_LABEL[m.estado] ?? m.estado },
      { key: "marca", rotulo: "Marca", porDefecto: true, ancho: 110, valor: m => m.marca },
      { key: "modelo", rotulo: "Modelo (año)", porDefecto: true, ancho: 100, valor: m => m.modelo },
      { key: "color", rotulo: "Color", ancho: 110, valor: m => m.color ?? "" },
      { key: "cilindraje", rotulo: "Cilindraje", ancho: 100, valor: m => m.cilindraje ?? "" },
      { key: "cliente", rotulo: "Cliente actual", porDefecto: true, ancho: 220, valor: m => clienteDe(m)?.nombre ?? "" },
      { key: "encargado", rotulo: "Encargado", ancho: 150, valor: m => m.subadmin_id ? (subadmins.find(s => s.id === m.subadmin_id)?.nombre ?? "") : "Sin asignar" },
      { key: "numero_motor", rotulo: "N° de motor", ancho: 150, valor: m => m.numero_motor ?? "" },
      { key: "numero_chasis", rotulo: "N° de chasis", ancho: 150, valor: m => m.numero_chasis ?? "" },
      { key: "numero_serie", rotulo: "N° de serie", ancho: 150, valor: m => m.numero_serie ?? "" },
      { key: "lugar_matricula", rotulo: "Lugar de matrícula", ancho: 150, valor: m => m.lugar_matricula ?? "" },
      { key: "propietario", rotulo: "Propietario", ancho: 180, valor: m => m.propietario ?? "" },
      { key: "fecha_seguro", rotulo: "SOAT vence", ancho: 110, valor: m => m.fecha_seguro ?? "" },
      { key: "fecha_tecnomecanica", rotulo: "Tecnomecánica vence", ancho: 140, valor: m => m.fecha_tecnomecanica ?? "" },
      { key: "condicion_ingreso", rotulo: "Condición de ingreso", ancho: 140, valor: m => m.condicion_ingreso ?? "" },
      { key: "ubicacion", rotulo: "Ubicación física", ancho: 140, valor: m => { const u = (m as { ubicacion_fisica?: string }).ubicacion_fisica; return u ? (UBICACION_LABEL[u as UbicacionFisica] ?? u) : ""; } },
      { key: "kilometraje_inicial", rotulo: "Kilometraje inicial", align: "right", ancho: 120, valor: m => m.kilometraje_inicial ?? "" },
      { key: "retencion_fecha", rotulo: "Retenida desde", ancho: 120, valor: m => m.retencion_fecha ?? "" },
      { key: "retencion_caso", rotulo: "N° de caso", ancho: 130, valor: m => m.retencion_numero_caso ?? "" },
      { key: "observaciones", rotulo: "Observaciones", ancho: 260, valor: m => m.observaciones ?? "" },
      { key: "documentos", rotulo: "¿Documentos escaneados?", ancho: 160, valor: m => { const d = (m as { documentos_moto?: Record<string, unknown> }).documentos_moto; return d && Object.keys(d).length > 0 ? "Sí" : "No"; } },
      { key: "created_at", rotulo: "Registrada el", ancho: 110, valor: m => (m.created_at ?? "").slice(0, 10) },
      { key: "contrato_estado", rotulo: "Estado del contrato", ancho: 130, valor: m => contratoDe(m)?.estado ?? "" },
      { key: "forma_pago", rotulo: "Modalidad de pago", ancho: 130, valor: m => contratoDe(m)?.forma_pago ?? "" },
      { key: "dia_pago", rotulo: "Día de pago", ancho: 110, valor: m => contratoDe(m)?.dia_pago ?? "" },
      { key: "valor_semanal", rotulo: "Valor semanal", align: "right", ancho: 120, valor: m => contratoDe(m)?.valor_semanal ?? "" },
      { key: "fecha_entrega", rotulo: "Entregada el", ancho: 110, valor: m => contratoDe(m)?.fecha_entrega ?? "" },
      { key: "fecha_fin", rotulo: "Fin de contrato", ancho: 110, valor: m => contratoDe(m)?.fecha_fin_contrato ?? "" },
      { key: "cedula", rotulo: "Cédula del cliente", sensible: true, ancho: 120, valor: m => clienteDe(m)?.cedula ?? "" },
      { key: "telefono", rotulo: "Teléfono del cliente", sensible: true, ancho: 120, valor: m => clienteDe(m)?.telefono ?? "" },
      { key: "direccion", rotulo: "Dirección del cliente", sensible: true, ancho: 260, valor: m => clienteDe(m)?.direccion ?? "" },
    ];
  }, [contratos, clientes, subadmins]);

  // Los grupos prendidos y los que todavía tengan motos (mig 217): ya no es una lista escrita a mano.
  const GRUPOS_FILTRO: ("todos" | GrupoMoto)[] = ["todos", ...paraFiltrarGrupos(motos.map(m => m.grupo))];
  // Se llama como {ChipsGrupo()} y no como <ChipsGrupo />: lleva una lista desplegable y, como
  // componente nacido dentro de otro, se rearmaría en cada cambio y perdería el foco.
  function ChipsGrupo() {
    return (
      <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {GRUPOS_FILTRO.map(g => (
          <Chip key={g} activo={filtroGrupo === g} onClick={() => setFiltroGrupo(g)}>
            {g === "todos" ? "Todos" : g}
          </Chip>
        ))}
        {esAdminOSuperior && (
          <Chip activo={filtroSupervisor === "sin"} onClick={() => setFiltroSupervisor(v => v === "sin" ? "todos" : "sin")}>
            👤 Sin asignar
          </Chip>
        )}
        {nVendidas > 0 && (
          <Chip activo={verVendidas} onClick={() => setVerVendidas(v => !v)}>Vendidas · {nVendidas}</Chip>
        )}
        {/* Va acá dentro y no en el encabezado porque ChipsGrupo se dibuja en las DOS ramas
            (lista móvil y lista de escritorio): puesto en una sola, el botón desaparecería
            según el ancho de la pantalla. */}
        {puedeExportar && (
          <Chip activo={false} onClick={() => setAbrirDescarga(true)}>⬇️ Descargar</Chip>
        )}
      </div>
      {esAdminOSuperior && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <label htmlFor="filtro-supervisor" style={{ fontSize: 12, fontWeight: 600, color: "var(--muted2)", flexShrink: 0 }}>Supervisor</label>
          <select
            id="filtro-supervisor"
            value={filtroSupervisor}
            onChange={e => setFiltroSupervisor(e.target.value)}
            style={{ ...inputStyle, flex: 1, minWidth: 0, width: "auto", maxWidth: isMobile ? undefined : 360, height: 40, padding: "0 12px", fontSize: 13, cursor: "pointer" }}
          >
            <option value="todos">Todos los supervisores</option>
            {opcionesSupervisor.map(o => <option key={o.id} value={o.id}>{`${o.nombre} · ${o.n}`}</option>)}
            <option value="sin">{`Sin supervisor · ${nSinSupervisor}`}</option>
          </select>
        </div>
      )}
      </>
    );
  }

  const selectedMoto: Moto | null = motos.find((m) => m.id === selectedId) ?? (isMobile ? null : filtered[0] ?? null);

  // Contexto de la moto seleccionada para el router de novedades: ¿tiene contrato vivo?
  // ¿está en mora? (para habilitar "Recolección por mora" solo cuando aplica).
  const contratoMoto = useMemo(
    () => selectedMoto ? contratos.find(c => c.moto_id === selectedMoto.id && (c.estado === "Activo" || c.estado === "Suspendido")) ?? null : null,
    [selectedMoto, contratos],
  );
  const clienteMoto = useMemo(
    () => contratoMoto ? clientes.find(cl => cl.id === contratoMoto.cliente_id) ?? null : null,
    [contratoMoto, clientes],
  );

  // ACTA DE ENTREGA Y RECIBO en «Registrar recepción» (D-066): sale cuando la moto viene de un
  // cliente, o sea, cuando tiene contrato activo, con cualquiera de los tres motivos de abajo. Con
  // «Nuevo registro» nunca: no la entrega nadie (decisión del dueño, 7-nov).
  const ventanaRecViva = useMemo<VentanaActa | null>(() => {
    const motivoActa = MOTIVO_ACTA_DE_RECEPCION[formRec.motivo];
    if (!openRecepcion || !selectedMoto || !motivoActa) return null;
    const c = contratos.find(x => x.moto_id === selectedMoto.id && x.estado === "Activo");
    return c ? { sentido: "recibe", motivo: motivoActa, motoId: selectedMoto.id, contratoId: c.id, clienteId: c.cliente_id } : null;
  }, [openRecepcion, selectedMoto, formRec.motivo, contratos]);
  // Al guardar, la entrega voluntaria suspende el contrato y la de arriba se apaga: esta deja el acta
  // en pantalla hasta que se cierre la ventana.
  const [ventanaRecFija, setVentanaRecFija] = useState<VentanaActa | null>(null);
  // La llave se pregunta si la moto venía de un cliente. Con acta también en «Otro motivo»: el papel
  // no puede decir «No se preguntó» (15-dic).
  const preguntaLlaveRec = formRec.motivo === "entrega_voluntaria" || formRec.motivo === "liquidacion" || !!ventanaRecViva;
  const actaRec = useActaVehiculo(ventanaRecFija ?? ventanaRecViva);
  // Lo que pasó al guardar, para mostrarlo junto a la copia del acta.
  const [recResultado, setRecResultado] = useState<string | null>(null);
  useEffect(() => {
    if (!openRecepcion) { setVentanaRecFija(null); setRecResultado(null); }
  }, [openRecepcion]);
  const kmRec = formRec.kilometros ? Number(formRec.kilometros) : null;
  // ¿Se le puede inmovilizar la moto a este contrato, y POR QUÉ? Antes esto solo miraba si estaba
  // en mora, y dejaba fuera dos casos reales: el que apenas se le venció el día de gracia (gabela)
  // y el que debe plata registrada pero paga su cuota al día. Ver src/utils/inmovilizacion.ts.
  const razonInmovilizarMoto = useMemo(() => {
    if (!contratoMoto || contratoMoto.estado !== "Activo") return null;
    const hoyD = hoyDateFn();
    const pagosC = pagos.filter(p => p.contrato_id === contratoMoto.id && p.estado === "Confirmado");
    // Activo O incumplido — el acuerdo vencido se sigue cobrando (17-sep-2026).
    const conv = elegirConvenioPorCobrar(convenios, contratoMoto.id);
    const cuotaConv = cuotaConvenioDelPeriodo(conv, contratoMoto, hoyD);
    const cubierto = !!(conv?.cubre_periodo_hasta && conv.cubre_periodo_hasta >= hoyISO());
    const estado = calcularEstadoCartera(contratoMoto, pagosC, hoyD, cuotaConv, cubierto, conv,
      deudas.filter(d => d.contrato_id === contratoMoto.id && d.estado === "pendiente"));
    // Solo deuda EXIGIBLE: las 'en_convenio' se cobran por la cuota del convenio, no quitando la moto.
    const deudaPend = deudas
      .filter(d => d.contrato_id === contratoMoto.id && d.estado === "pendiente")
      .reduce((acc, d) => acc + d.monto_pendiente, 0);
    return { razon: razonParaInmovilizar(estado, deudaPend), estado, deudaPend };
  }, [contratoMoto, pagos, convenios, deudas]);

  function abrirEdicion() {
    if (!selectedMoto) return;
    setEditForm({
      marca: selectedMoto.marca,
      modelo: selectedMoto.modelo,
      color: (selectedMoto as any).color ?? "",
      cilindraje: selectedMoto.cilindraje ?? "",
      numero_motor: selectedMoto.numero_motor ?? "",
      numero_chasis: selectedMoto.numero_chasis ?? "",
      propietario: selectedMoto.propietario ?? "",
      fecha_seguro: selectedMoto.fecha_seguro ?? "",
      fecha_tecnomecanica: selectedMoto.fecha_tecnomecanica ?? "",
      observaciones: selectedMoto.observaciones ?? "",
      grupo: selectedMoto.grupo,
    });
    setEditError(null);
    setEditandoMoto(true);
  }

  async function guardarEdicionMoto() {
    if (!selectedMoto) return;
    setEditGuardando(true);
    setEditError(null);
    // SOAT y tecnomecánica son columnas `date`: una cadena vacía las hace reventar (22007) y
    // Postgres pierde el UPDATE COMPLETO, no solo la fecha — el funcionario escribía marca, modelo
    // y color, guardaba, y se le perdía todo con un error técnico. Pasa con cualquier moto que no
    // tenga esas fechas cargadas (las migradas por SQL), aunque él ni las toque: abrirEdicion las
    // convierte a "" al llenar el formulario. Al CREAR ya se normalizaba así; al editar no.
    const cambios = {
      ...editForm,
      fecha_seguro: editForm.fecha_seguro || null,
      fecha_tecnomecanica: editForm.fecha_tecnomecanica || null,
    };
    const { error } = await actualizarMoto(selectedMoto.id, cambios);
    setEditGuardando(false);
    if (error) { setEditError(error); return; }
    setEditandoMoto(false);
    setMsgDetalle("Moto actualizada correctamente.");
  }

  // Sube las fotos capturadas (dataURLs) a Storage y devuelve sus URLs públicas (y las del acta).
  async function subirFotosRecepcion(motoId: string): Promise<{ urls: string[]; fotosActa: FotoActa[]; fallidas: number }> {
    const { supabase } = await import("../lib/supabase");
    const urls: string[] = [];
    const fotosActa: FotoActa[] = [];
    let fallidas = 0;
    for (const { key, label } of ANGULOS_FOTO) {
      const dataUrl = fotosRec[key];
      if (!dataUrl) continue;
      const blob = await (await fetch(dataUrl)).blob();
      const path = `recepciones/${motoId}/${key}_${Date.now()}.jpg`;
      const { error } = await supabase.storage.from("documentos").upload(path, blob, { contentType: "image/jpeg", upsert: true });
      if (!error) {
        const { data } = supabase.storage.from("documentos").getPublicUrl(path);
        urls.push(data.publicUrl);
        fotosActa.push({ label, url: data.publicUrl, dataUrl });
      } else {
        fallidas++;
      }
    }
    return { urls, fotosActa, fallidas };
  }

  // Cerrar la recepción después de guardarla (con acta): deja la ventana lista para la próxima.
  function cerrarRecepcionHecha() {
    setFotosRec({});
    setRecFueBuscada(false);
    setModalError(null);
    setOpenRecepcion(false);
  }

  async function handleRegistrarRecepcion() {
    if (!selectedMoto || !profile) return;
    // La ventana del acta se toma en el momento del clic: es la que el acta va a decir.
    const ventanaActa = ventanaRecViva;
    if (ventanaActa && actaRec.falta) { setModalError(actaRec.falta); return; }
    const faltanFotos = fotosQueFaltan(fotosRec, !!ventanaActa && actaRec.sinFotoDePersona);
    setModalError(null);
    if (faltanFotos.length > 0) { setModalError(`Falta la foto: ${faltanFotos.map(a => a.label).join(", ")}.`); return; }
    // Misma regla que en recolección y liquidación (todas las puertas hacen lo mismo): si la moto
    // venía de un cliente, hay que decir cómo llegó la llave antes de guardar.
    if (preguntaLlaveRec && formRec.llave_entregada == null) {
      setModalError("Indica cómo llegó la llave: ¿la entregó el cliente o hubo que ir con la copia?"); return;
    }
    if (!confirm(`¿Registrar la recepción de la moto ${selectedMoto.placa}? Esto puede suspender el contrato activo.`)) return;
    setGuardando(true);
    const { urls: fotosUrls, fotosActa, fallidas } = await subirFotosRecepcion(selectedMoto.id);
    // Igual que en las otras ventanas que reciben o entregan la moto: sin las 6 fotos no se guarda.
    // Antes la que no subía se saltaba callada y la recepción (y su acta) quedaban con menos fotos.
    if (fallidas > 0) { setGuardando(false); setModalError(`No se pudieron subir ${fallidas} foto(s). Revisa la conexión e intenta de nuevo: la recepción necesita las 6 fotos como respaldo.`); return; }
    const duenoRec = contratoParaRecepcion(selectedMoto.id, contratos);
    const { error, aviso, id: idRec } = await registrarRecepcion({
      moto_id: selectedMoto.id,
      contrato_id: duenoRec?.id,
      cliente_id: duenoRec?.cliente_id,
      motivo: formRec.motivo,
      condicion_general: formRec.condicion_general,
      descripcion_danos: formRec.descripcion_danos || undefined,
      kilometros: formRec.kilometros ? Number(formRec.kilometros) : undefined,
      ubicacion_destino: formRec.ubicacion_destino,
      quien_recibe: profile.id,
      nombre_entrega: formRec.nombre_entrega || undefined,
      fotos: fotosUrls,
      observaciones: formRec.observaciones || undefined,
      ubicacion_anterior: (selectedMoto as any).ubicacion_fisica ?? undefined,
      lavado: formRec.lavado,
      llave_entregada: formRec.llave_entregada,
    });
    if (error) { setGuardando(false); setModalError("No se pudo guardar la recepción: " + error); return; }
    if (ventanaActa) setVentanaRecFija(ventanaActa);

    // Entrega voluntaria: el contrato se suspende y la moto queda guardada (reloj de 7 días).
    // El costo (MULTA_RECOLECCION) SOLO aplica si hubo que ir a buscarla (movimiento de personal);
    // si el cliente la trajo, no se cobra nada.
    let msgFinal = aviso ? `⚠️ ${aviso}` : "Recepción registrada.";
    if (formRec.motivo === "entrega_voluntaria") {
      const contratoActivo = contratos.find(c => c.moto_id === selectedMoto.id && c.estado === "Activo");
      if (contratoActivo) {
        const { error: errSusp } = await suspenderContrato(contratoActivo.id, selectedMoto.id, "temporal");
        if (errSusp) { setGuardando(false); setModalError("La recepción SÍ quedó registrada, pero no se pudo suspender el contrato: " + errSusp); return; }
        if (recFueBuscada) {
          await registrarDeuda(contratoActivo.id, "multa_recoleccion", "Costo por movimiento de personal (recolección)", MULTA_RECOLECCION, profile.id);
          msgFinal = `Entrega registrada, contrato suspendido y costo de $${MULTA_RECOLECCION.toLocaleString("es-CO")} aplicado (se fue a buscar).`;
        } else {
          msgFinal = "Entrega registrada y contrato suspendido — sin costo (la trajo el cliente).";
        }
      } else {
        msgFinal = "Recepción registrada (esta moto no tenía contrato activo).";
      }
    }

    // Lavada (2-sep): si se marcó y hay a quién cobrársela, nace la deuda sola. Sin contrato
    // activo queda anotada en la recepción (rastro) pero no se le cobra a nadie — se avisa.
    if (formRec.lavado) {
      const contratoActivo = contratos.find(c => c.moto_id === selectedMoto.id && (c.estado === "Activo" || c.estado === "Suspendido"));
      if (contratoActivo) {
        const { error: errLav } = await registrarDeuda(contratoActivo.id, "lavada", "Lavada del vehículo al recibirlo", VALOR_LAVADA, profile.id);
        msgFinal += errLav
          ? ` ⚠️ No se pudo crear la deuda de la lavada: ${errLav}`
          : ` Lavada de $${VALOR_LAVADA.toLocaleString("es-CO")} cargada a su cuenta.`;
      } else {
        msgFinal += " Lavada anotada, pero sin contrato activo no hay a quién cobrársela.";
      }
    }

    setGuardando(false);
    setMsgDetalle(msgFinal);
    if (!ventanaActa) {
      setFotosRec({});
      setRecFueBuscada(false);
      setOpenRecepcion(false);
      return;
    }

    // El acta, al final: cuelga de la recepción. Si falla, la recepción ya quedó guardada. La ventana
    // se queda mostrando lo que pasó y la copia del cliente.
    setRecResultado(msgFinal);
    if (!idRec) { setModalError("La recepción quedó guardada, pero no devolvió su número y el acta no se pudo hacer."); return; }
    await actaRec.guardar({
      recepcionId: idRec,
      km: kmRec,
      estado: {
        condicion: formRec.condicion_general,
        danos: formRec.descripcion_danos.trim() || null,
        llave: formRec.llave_entregada,
        observaciones: formRec.observaciones.trim() || null,
      },
      fotos: fotosActa,
    });
  }

  async function handleCambiarUbicacion() {
    if (!selectedMoto || !profile) return;
    setModalError(null);
    setGuardando(true);
    const { error } = await cambiarUbicacion(
      selectedMoto.id,
      (selectedMoto as any).ubicacion_fisica ?? null,
      formUbic.ubicacion_nueva,
      formUbic.detalle,
      formUbic.motivo,
      profile.id
    );
    setGuardando(false);
    if (error) { setModalError("No se pudo cambiar la ubicación: " + error); return; }
    setMsgDetalle("Ubicación actualizada.");
    setOpenUbicacion(false);
  }

  async function handleRegistrarRetencion() {
    if (!selectedMoto) return;
    setModalError(null);
    if (!formRetencion.fecha) { setModalError("Ingresa la fecha de retención."); return; }
    if (!confirm(`¿Marcar la moto ${selectedMoto.placa} como ${ESTADO_LABEL[formRetencion.tipo]}?`)) return;
    setGuardando(true);
    const datos: RetencionData = {
      fecha: formRetencion.fecha,
      numero_caso: formRetencion.numero_caso || undefined,
      detalle: formRetencion.detalle || undefined,
    };
    const { error } = await registrarRetencion(selectedMoto.id, formRetencion.tipo, datos);
    setGuardando(false);
    if (error) { setModalError("No se pudo registrar la retención: " + error); return; }
    setMsgDetalle(`Moto marcada como ${ESTADO_LABEL[formRetencion.tipo]}.`);
    setOpenRetencion(false);
  }

  // Salida de una retención (Fiscalía / Tránsito / Garantía). Antes eran dos caminos distintos que
  // se comportaban diferente: Fiscalía mandaba a taller y los otros dos devolvían la moto directo.
  // Ahora es uno solo y el funcionario elige el destino, porque depende del caso (una moto que
  // volvió de patios necesita revisión; una que volvió de garantía ya viene del taller del fabricante).
  async function handleLiberarRetencion() {
    if (!selectedMoto || !profile) return;
    if (guardando) return;
    const motivoLbl = ESTADO_LABEL[selectedMoto.estado] ?? "retención";
    const aTaller = destinoLiberar === "taller";
    if (!confirm(`¿Liberar la moto ${selectedMoto.placa} de ${motivoLbl}?\n\n${aTaller ? "Pasará a taller para revisión antes de volver a operar." : "Vuelve a operar de inmediato, sin pasar por taller."}`)) return;
    setGuardando(true);
    try {
      const fechaEntrada = selectedMoto.retencion_fecha;
      // 1. Dejar rastro de dónde queda físicamente la moto ahora.
      await cambiarUbicacion(
        selectedMoto.id,
        ORIGEN_RETENCION[selectedMoto.estado] ?? null,
        ubicacionSalidaRetencion,
        "",
        `Salida de ${motivoLbl}${aTaller ? " — ingresa a revisión de taller" : ""}`,
        profile.id,
      );
      // 2. Limpiar la retención y fijar el estado destino en UN solo update (ver useMotos.liberarRetencion).
      const { error, estado } = await liberarRetencion(selectedMoto.id, destinoLiberar);
      if (error) { setModalError("No se pudo liberar la retención: " + error); return; }
      // 3. El tiempo que estuvo parada se le cobra o se le rueda al cliente — se resuelve aparte.
      abrirResolverTiempoSiAplica(selectedMoto, motivoLbl, fechaEntrada);
      setMsgDetalle(
        aTaller
          ? `Moto liberada de ${motivoLbl}. Pasa a taller para revisión antes de operar.`
          : `Moto liberada de ${motivoLbl}. Queda ${estado === "Asignada" ? "con su cliente" : "disponible"}.`,
      );
      setOpenLiberarRetencion(false);
    } finally {
      setGuardando(false);
    }
  }

  async function handleGuardar() {
    if (!form.placa.trim() || !form.marca.trim() || !form.modelo.trim()) {
      setFormError("Completa placa, marca y modelo.");
      return;
    }
    if (!form.grupo) { setFormError("Escoge el grupo de la moto."); return; }

    setGuardando(true);
    setFormError(null);

    const { error } = await crearMoto({
      placa: form.placa.trim().toUpperCase(),
      grupo: form.grupo,
      marca: form.marca.trim().toUpperCase(),
      modelo: form.modelo.trim(),
      color: form.color.trim() || null,
      numero_motor: form.numero_motor.trim() || null,
      numero_chasis: form.numero_chasis.trim() || null,
      lugar_matricula: form.lugar_matricula.trim() || null,
      cilindraje: form.cilindraje.trim() || null,
      fecha_seguro: form.fecha_seguro || null,
      fecha_tecnomecanica: form.fecha_tecnomecanica || null,
      propietario: form.propietario.trim() || null,
      numero_serie: form.numero_serie.trim() || null,
      estado: form.estado,
      condicion_ingreso: form.condicion_ingreso,
      observaciones: form.observaciones.trim() || null,
    });

    setGuardando(false);

    if (error) {
      setFormError(error.includes("duplicate") ? "Ya existe una moto con esa placa." : error);
      return;
    }

    setForm({
      placa: "", grupo: "" as GrupoMoto, marca: "", modelo: "", color: "", numero_motor: "", numero_chasis: "",
      lugar_matricula: "", cilindraje: "", fecha_seguro: "", fecha_tecnomecanica: "",
      propietario: "", numero_serie: "", estado: "Disponible" as const, observaciones: "", condicion_ingreso: "nueva" as const,
    });
    setOpen(false);
  }

  if (loading) return <div style={{ padding: 24, color: "var(--muted)" }}>Cargando motos...</div>;

  // Panel de detalle (reutilizado en móvil y desktop)
  function DetallePanel() {
    if (!selectedMoto) return <div style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>Selecciona una moto de la lista.</div>;
    return (
      <div style={{ display: "grid", gap: 12 }}>
        {/* Header moto */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ flex: 1 }}>
            <div><Placa placa={selectedMoto.placa} grupo={selectedMoto.grupo} size="lg" /></div>
            {/* El grupo ya lo pinta la Placa de arriba — acá salía repetido. */}
            <div style={{ fontSize: 14, color: "var(--muted)" }}>{selectedMoto.marca} {selectedMoto.modelo}</div>
          </div>
          <StatusBadge status={selectedMoto.estado} />
        </div>
        {avisoPrestamo(selectedMoto.id)}
        {onNavigate && <button onClick={() => onNavigate("ficha_moto", selectedMoto.id)} style={{ padding: "10px 16px", borderRadius: 12, border: "1px solid var(--accent)", background: "var(--accent-soft2)", color: "var(--accent)", cursor: "pointer", fontWeight: 700, fontSize: 14 }}>📋 Ver ficha completa →</button>}
        {editandoMoto ? (
          <div style={{ background: "var(--soft2)", borderRadius: 14, padding: 16, border: "1px solid var(--line)", display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>✏️ Editando: {selectedMoto.placa}</div>
            {([
              { key: "marca", label: "Marca" }, { key: "modelo", label: "Modelo" },
              { key: "color", label: "Color" }, { key: "cilindraje", label: "Cilindraje" },
              { key: "numero_motor", label: "N° Motor" }, { key: "numero_chasis", label: "N° Chasis" },
              { key: "propietario", label: "Propietario" },
            ] as { key: keyof typeof editForm; label: string }[]).map(({ key, label }) => (
              <div key={key}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 3 }}>{label}</div>
                <input value={(editForm[key] as string) ?? ""} onChange={e => setEditForm(f => ({ ...f, [key]: key === "propietario" ? e.target.value : e.target.value.toUpperCase() }))}
                  style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line2)", fontSize: 13 }} />
              </div>
            ))}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 3 }}>SOAT vence</div>
              <input type="date" value={(editForm.fecha_seguro as string) ?? ""} onChange={e => setEditForm(f => ({ ...f, fecha_seguro: e.target.value }))}
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line2)", fontSize: 13 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 3 }}>Tecnomecánica vence</div>
              <input type="date" value={(editForm.fecha_tecnomecanica as string) ?? ""} onChange={e => setEditForm(f => ({ ...f, fecha_tecnomecanica: e.target.value }))}
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line2)", fontSize: 13 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 3 }}>Grupo</div>
              {/* Cambiar de grupo mueve la moto entre portafolios de socios — permiso aparte */}
              <SelectGrupo value={editForm.grupo ?? selectedMoto.grupo} onChange={g => setEditForm(f => ({ ...f, grupo: g }))}
                disabled={!puedeCambiarGrupo}
                title={!puedeCambiarGrupo ? "No tienes permiso para cambiar el grupo (mueve la moto entre portafolios de socios)" : ""}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line2)", fontSize: 13, opacity: puedeCambiarGrupo ? 1 : 0.6, cursor: puedeCambiarGrupo ? "pointer" : "not-allowed" }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginBottom: 3 }}>Observaciones</div>
              <textarea value={(editForm.observaciones as string) ?? ""} onChange={e => setEditForm(f => ({ ...f, observaciones: e.target.value }))}
                rows={2} style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line2)", fontSize: 13, resize: "vertical" }} />
            </div>
            {editError && <div style={{ color: "var(--bad-ink)", fontSize: 12, padding: "6px 10px", background: "var(--bad-soft)", borderRadius: 8 }}>{editError}</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setEditandoMoto(false)} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)", cursor: "pointer", fontWeight: 700, color: "var(--muted)", fontSize: 13 }}>Cancelar</button>
              <button onClick={guardarEdicionMoto} disabled={editGuardando} style={{ flex: 2, padding: "9px", borderRadius: 8, border: "none", background: "var(--ink)", color: "var(--on-ink)", cursor: "pointer", fontWeight: 700, fontSize: 13, opacity: editGuardando ? 0.7 : 1 }}>
                {editGuardando ? "Guardando..." : "💾 Guardar"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <InfoBox label="Ubicación" value={UBICACION_LABEL[(selectedMoto as any).ubicacion_fisica as UbicacionFisica] ?? "No registrada"} />
              <InfoBox label="SOAT vence" value={formatDate(selectedMoto.fecha_seguro)} />
              <InfoBox label="Tecnomecánica" value={formatDate(selectedMoto.fecha_tecnomecanica)} />
              {(selectedMoto as any).color && <InfoBox label="Color" value={(selectedMoto as any).color} />}
            </div>
            {selectedMoto.observaciones && <div style={{ fontSize: 13, color: "var(--muted)", padding: "8px 12px", background: "var(--soft2)", borderRadius: 10 }}>{selectedMoto.observaciones}</div>}
            <button onClick={abrirEdicion} style={{ padding: "9px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--card)", color: "var(--muted2)", cursor: "pointer", fontWeight: 700, fontSize: 13, textAlign: "left" as const }}>✏️ Editar datos</button>
          </>
        )}
        {!editandoMoto && <AvisoPrestamosMoto motoId={selectedMoto.id} />}
        {msgDetalle && !editandoMoto && <div style={{ padding: 10, borderRadius: 10, background: "var(--ok-soft)", color: "var(--ok)", fontSize: 13, fontWeight: 600 }}>{msgDetalle}</div>}
        {!editandoMoto && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={() => { setOpenUbicacion(true); setMsgDetalle(null); setModalError(null); }} style={{ ...secondaryBtn, fontSize: 12, padding: "8px 12px" }}>📍 Ubicación</button>
            <button onClick={() => { setOpenDocsMoto(true); setMsgDetalle(null); }} style={{ ...secondaryBtn, fontSize: 12, padding: "8px 12px" }}>🪪 Documentos</button>
            <button onClick={() => { setOpenNovedad(true); setMsgDetalle(null); setModalError(null); }} style={{ ...primaryBtn, fontSize: 12, padding: "8px 12px" }}>🏍️ Registrar novedad</button>
            {/* Liberar retención (Opción B): botón aparte, solo visible cuando la moto YA está retenida.
                Los 3 motivos (Fiscalía/Tránsito/Garantía) abren la MISMA ventana — antes Fiscalía
                tenía la suya y los otros dos un confirm() suelto que se comportaba distinto. */}
            {["Fiscalia","Transito","Garantia"].includes(selectedMoto.estado) && (
              <button
                onClick={() => { setDestinoLiberar("taller"); setUbicacionSalidaRetencion("bodega"); setOpenLiberarRetencion(true); setMsgDetalle(null); setModalError(null); }}
                style={{ ...secondaryBtn, fontSize: 12, padding: "8px 12px", color: "var(--ok-ink)" }}
              >
                ✅ Salida de {ESTADO_LABEL[selectedMoto.estado]}
              </button>
            )}
          </div>
        )}
        {["Fiscalia","Transito","Garantia"].includes(selectedMoto.estado) && (
          <div style={{ background: "var(--warn-soft)", borderRadius: 10, padding: 10, border: "1px solid var(--warn-line)", fontSize: 13 }}>
            <div style={{ fontWeight: 700, color: "var(--warn-ink2)", marginBottom: 4 }}>🚨 {ESTADO_LABEL[selectedMoto.estado]}</div>
            {selectedMoto.retencion_fecha && <div>Fecha: <strong>{selectedMoto.retencion_fecha}</strong></div>}
            {selectedMoto.retencion_numero_caso && <div>N° caso: <strong>{selectedMoto.retencion_numero_caso}</strong></div>}
            {selectedMoto.retencion_detalle && <div style={{ color: "var(--muted)", marginTop: 4 }}>{selectedMoto.retencion_detalle}</div>}
          </div>
        )}
        {/* 22-sep-2026: acá había un desplegable que cambiaba el estado de la moto con UN CLIC,
            sin preguntar, sin motivo y sin dejar rastro. Podía dejar la moto contradiciendo su
            contrato (una moto "Disponible" con contrato Activo) y desde ahí el cliente
            desaparecía de media pantalla. Lo pidió quitar el dueño: "que no hayan errores de
            clicks o intenciones no adecuadas que puedan entorpecer el sistema y su veracidad
            operativa". El estado ahora SOLO lo mueve un flujo que documenta lo que pasó. */}
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted2)", marginBottom: 6 }}>Estado</div>
          <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--soft2)", border: "1px solid var(--line)" }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{ESTADO_LABEL[selectedMoto.estado] ?? selectedMoto.estado}</div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4, lineHeight: 1.5 }}>
              El estado lo mueve la operación: entregar, ingresar a taller, recolectar o registrar
              una novedad. <strong>No se cambia a mano.</strong>
            </div>
          </div>
        </div>
        {esAdminOSuperior && (
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted2)", marginBottom: 6 }}>Sub-admin a cargo</div>
            <select
              value={selectedMoto.subadmin_id ?? ""}
              onChange={e => asignarSubadmin(selectedMoto.id, e.target.value || null)}
              style={inputStyle}
            >
              <option value="">— Sin asignar —</option>
              {encargables.map(s => (
                <option key={s.id} value={s.id}>{s.nombre}</option>
              ))}
            </select>
          </div>
        )}
        {historialDeMoto(selectedMoto.id).length > 0 && (
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--muted2)" }}>Historial ubicaciones</div>
            {historialDeMoto(selectedMoto.id).slice(0, 3).map((h) => (
              <div key={h.id} style={{ fontSize: 12, padding: "5px 8px", borderRadius: 6, background: "var(--soft2)", marginBottom: 3, color: "var(--muted3)" }}>
                <strong>{UBICACION_LABEL[h.ubicacion_nueva as UbicacionFisica] ?? h.ubicacion_nueva}</strong>
                <span style={{ color: "var(--faint)", marginLeft: 6 }}>{new Date(h.created_at).toLocaleDateString("es-CO")}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {!isMobile && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 20, margin: 0 }}>Motos</h2>
            <p style={{ marginTop: 4, color: "var(--muted)", fontSize: 13, margin: "4px 0 0" }}>Flota en tiempo real</p>
          </div>
        </div>
      )}
      {error && <div style={{ marginBottom: 12, color: "var(--bad-ink)" }}>Error: {error}</div>}

      {/* Móvil: lista → detalle (nunca juntos) */}
      {isMobile ? (
        selectedId && selectedMoto ? (
          <div>
            <button onClick={() => { setSelectedId(null); setEditandoMoto(false); setMsgDetalle(null); }}
              style={{ border: "none", background: "none", color: "var(--accent)", fontWeight: 700, fontSize: 14, cursor: "pointer", padding: "0 0 12px 0" }}>
              ← Volver a la lista
            </button>
            <div style={card}>{DetallePanel()}</div>
          </div>
        ) : (
          <div>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por placa, modelo, grupo..." style={{ ...inputStyle, marginBottom: 10 }} />
            {ChipsGrupo()}
            {filtered.length === 0
              ? <div style={{ ...card, textAlign: "center", padding: 24, color: "var(--muted)" }}>No hay motos.</div>
              : (
                <ListBox isMobile scrollRef={el => { listWrapRef.current = el; }}>
                  {filtered.map((moto) => {
                    const sc = getStatusColors(moto.estado);
                    return (
                      <ItemLista
                        key={moto.id}
                        placa={moto.placa}
                        grupo={moto.grupo}
                        titulo={`${moto.marca} ${moto.modelo} · ${moto.grupo}`}
                        subtitulo={esAdminOSuperior ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); setAsignarMotoId(moto.id); }}
                            style={{
                              padding: "2px 9px", borderRadius: 999, border: "none", cursor: "pointer",
                              fontSize: 11, fontWeight: 700, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                              background: moto.subadmin_id ? "var(--indigo-soft)" : "var(--soft)",
                              color: moto.subadmin_id ? "var(--indigo-ink)" : "var(--faint)",
                              textTransform: moto.subadmin_id ? "uppercase" : "none",
                            }}
                          >
                            👤 {moto.subadmin_id ? nombreSubadmin(moto.subadmin_id) : "Sin asignar"}
                          </button>
                        ) : undefined}
                        right={<StatusBadge status={moto.estado} />}
                        rielColor={sc.color}
                        seleccionado={selectedId === moto.id}
                        onClick={() => setSelectedId(moto.id)}
                        marca={avisoPrestamo(moto.id, true)}
                      />
                    );
                  })}
                </ListBox>
              )}
          </div>
        )
      ) : (
        /* Desktop: 2 columnas flex */
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
          <div style={{ ...card, flex: "1 1 0", minWidth: 0 }}>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por placa, modelo, grupo..." style={{ ...inputStyle, marginBottom: 14 }} />
            {ChipsGrupo()}
            {filtered.length === 0 && <div style={{ textAlign: "center", padding: 24, color: "var(--muted)" }}>No hay motos.</div>}
            <div ref={listWrapRef} style={{ ...listaConScroll(false), gap: 6 }}>
              {filtered.map((moto) => {
                const sc = getStatusColors(moto.estado);
                return (
                  <ItemLista
                    key={moto.id}
                    placa={moto.placa}
                    grupo={moto.grupo}
                    titulo={`${moto.marca} ${moto.modelo} · ${moto.grupo}`}
                    subtitulo={esAdminOSuperior ? (
                      <button
                        onClick={(e) => { e.stopPropagation(); setAsignarMotoId(moto.id); }}
                        style={{
                          padding: "2px 9px", borderRadius: 999, border: "none", cursor: "pointer",
                          fontSize: 11, fontWeight: 700, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                          background: moto.subadmin_id ? "var(--indigo-soft)" : "var(--soft)",
                          color: moto.subadmin_id ? "var(--indigo-ink)" : "var(--faint)",
                          textTransform: moto.subadmin_id ? "uppercase" : "none",
                        }}
                      >
                        👤 {moto.subadmin_id ? nombreSubadmin(moto.subadmin_id) : "Sin asignar"}
                      </button>
                    ) : undefined}
                    right={<>
                      <StatusBadge status={moto.estado} />
                      {onNavigate && (
                        <button onClick={(e) => { e.stopPropagation(); onNavigate("ficha_moto", moto.id); }}
                          style={{ border: "none", background: "var(--soft)", color: "var(--accent)", borderRadius: 6, padding: "3px 8px", fontWeight: 700, fontSize: 11, cursor: "pointer", whiteSpace: "nowrap" }}>
                          Ficha
                        </button>
                      )}
                    </>}
                    rielColor={sc.color}
                    seleccionado={selectedId === moto.id}
                    onClick={() => setSelectedId(moto.id)}
                    marca={avisoPrestamo(moto.id, true)}
                  />
                );
              })}
            </div>
          </div>
          <div style={{ ...card, flex: "0 0 340px", minWidth: 0 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 17 }}>Detalle de moto</h3>
            {DetallePanel()}
          </div>
        </div>
      )}

      {/* FAB — Registrar moto */}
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
        title="Registrar moto"
      >
        +
      </button>

      {/* Modal documentos de la moto (tarjeta + SOAT) */}
      {openDocsMoto && selectedMoto && <ModalDocumentosMoto moto={selectedMoto} onClose={() => setOpenDocsMoto(false)} />}

      {/* Modal cambiar ubicación */}
      {openUbicacion && selectedMoto && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 80 }} onClick={() => setOpenUbicacion(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, background: "var(--card)", borderRadius: 16, padding: 24 }}>
            <h3 style={{ margin: "0 0 16px" }}>Cambiar ubicación física</h3>
            <Field label="Nueva ubicación">
              <select style={inputStyle} value={formUbic.ubicacion_nueva} onChange={(e) => setFormUbic((p) => ({ ...p, ubicacion_nueva: e.target.value as UbicacionFisica }))}>
                {(Object.entries(UBICACION_LABEL) as [UbicacionFisica, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div style={{ marginTop: 12 }}>
              <Field label="Detalle / dirección"><input style={inputStyle} placeholder="Ej: Bodega principal calle 12" value={formUbic.detalle} onChange={(e) => setFormUbic((p) => ({ ...p, detalle: e.target.value }))} /></Field>
            </div>
            <div style={{ marginTop: 12 }}>
              <Field label="Motivo del cambio"><input style={inputStyle} placeholder="Ej: Entrega voluntaria por el cliente" value={formUbic.motivo} onChange={(e) => setFormUbic((p) => ({ ...p, motivo: e.target.value }))} /></Field>
            </div>
            <AvisoModal texto={modalError} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => { setOpenUbicacion(false); setModalError(null); }} style={secondaryBtn}>Cancelar</button>
              <button onClick={handleCambiarUbicacion} disabled={guardando} style={primaryBtn}>{guardando ? "Guardando..." : "Actualizar ubicación"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal recepción de vehículo */}
      {openRecepcion && selectedMoto && (
        // Ya guardada con acta, tocar afuera no la cierra: se perdería la pantalla de la copia del cliente.
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 80 }} onClick={recResultado ? undefined : () => setOpenRecepcion(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 520, background: "var(--card)", borderRadius: 16, padding: 24, maxHeight: "calc(100dvh - 160px)", overflowY: "auto" }}>
            <h3 style={{ margin: "0 0 16px" }}>Formulario de recepción — {selectedMoto.placa}</h3>
            {recResultado ? (
              <div style={{ display: "grid", gap: 12 }}>
                <div role="status" style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "10px 14px", borderRadius: 12, fontWeight: 700, fontSize: 14 }}>
                  {recResultado}
                </div>
                {actaRec.guardada && <CopiaActa acta={actaRec} onCerrar={cerrarRecepcionHecha} />}
                {!actaRec.guardada && actaRec.guardando && (
                  <div role="status" style={{ fontSize: 13, color: "var(--muted2)" }}>Guardando el acta...</div>
                )}
                {!actaRec.guardada && !actaRec.guardando && (
                  <div style={{ display: "grid", gap: 10 }}>
                    {actaRec.errorGuardar && (
                      <>
                        <div role="alert" style={{ color: "var(--bad-ink)", background: "var(--bad-soft)", padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
                          La recepción quedó guardada, pero el acta no se pudo guardar: {actaRec.errorGuardar}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted2)" }}>Si cierra esta ventana, la recepción queda guardada pero sin acta.</div>
                      </>
                    )}
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={cerrarRecepcionHecha} style={{ ...secondaryBtn, flex: 1 }}>Cerrar</button>
                      {actaRec.errorGuardar && (
                        <button onClick={() => { if (!actaRec.guardando) void actaRec.reintentar(); }} disabled={actaRec.guardando} style={{ ...primaryBtn, flex: 2, opacity: actaRec.guardando ? 0.6 : 1 }}>
                          {actaRec.guardando ? "Guardando el acta..." : "Guardar el acta otra vez"}
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <AvisoModal texto={modalError} />
              </div>
            ) : (<>
            <div style={{ display: "grid", gap: 12 }}>
              <Field label="Motivo de ingreso">
                {/* Al cambiar el motivo se borra la respuesta de la llave: solo se pregunta en
                    entrega voluntaria / liquidación, y no debe guardarse una respuesta vieja. */}
                <select style={inputStyle} value={formRec.motivo} onChange={(e) => setFormRec((p) => ({ ...p, motivo: e.target.value as MotivoRecepcion, llave_entregada: null }))}>
                  <option value="nuevo_registro">Nuevo registro de moto</option>
                  {/* "Retención por mora" se quitó: el handler solo reacciona a entrega_voluntaria,
                      así que elegirla dejaba un REGISTRO FANTASMA — decía "Recepción registrada" en
                      verde y el contrato seguía Activo, la moto Asignada, sin multa y sin aparecer
                      en Inmovilizaciones. Ese caso va por "Registrar novedad" → "Inmovilizar por
                      incumplimiento", que sí suspende, cobra la multa y deja la gestión. */}
                  <option value="entrega_voluntaria">Entrega voluntaria del cliente</option>
                  <option value="liquidacion">Liquidación de contrato</option>
                  <option value="otro">Otro motivo</option>
                </select>
              </Field>

              {/* Entrega voluntaria con contrato activo: suspende el contrato. El costo de
                  (MULTA_RECOLECCION) solo aplica si hubo que ir a buscarla (no si la trajo el cliente). */}
              {formRec.motivo === "entrega_voluntaria" && contratos.some(c => c.moto_id === selectedMoto.id && c.estado === "Activo") && (
                <div style={{ background: "var(--accent-soft4)", border: "1px solid var(--accent-line)", borderRadius: 12, padding: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-ink)", marginBottom: 4 }}>
                    Esto suspenderá el contrato de {clientes.find(cl => cl.id === contratos.find(c => c.moto_id === selectedMoto.id && c.estado === "Activo")?.cliente_id)?.nombre ?? "el cliente"}.
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted2)", marginBottom: 10 }}>¿Cómo llegó la moto?</div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {([[false, "🙋 La trajo el cliente", "Sin costo"], [true, "🚚 Se fue a buscar", `+ $${MULTA_RECOLECCION.toLocaleString("es-CO")} por movimiento de personal`]] as [boolean, string, string][]).map(([val, label, sub]) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => setRecFueBuscada(val)}
                        style={{
                          textAlign: "left", padding: "10px 12px", borderRadius: 10, cursor: "pointer",
                          border: recFueBuscada === val ? "2px solid var(--accent)" : "1px solid var(--line2)",
                          background: recFueBuscada === val ? "var(--accent-soft)" : "var(--card)",
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{label}</div>
                        <div style={{ fontSize: 12, color: recFueBuscada === val ? "var(--accent-ink)" : "var(--muted)" }}>{sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <Field label="Condición general">
                <select style={inputStyle} value={formRec.condicion_general} onChange={(e) => setFormRec((p) => ({ ...p, condicion_general: e.target.value as CondicionVehiculo }))}>
                  <option value="buena">Buena</option>
                  <option value="regular">Regular</option>
                  <option value="mala">Mala</option>
                </select>
              </Field>
              <Field label="Descripción de daños visibles"><textarea style={{ ...inputStyle, resize: "vertical" }} rows={2} placeholder="Describe los daños si aplica..." value={formRec.descripcion_danos} onChange={(e) => setFormRec((p) => ({ ...p, descripcion_danos: e.target.value }))} /></Field>
              {/* Lavada y llave (2-sep). La llave se pregunta si la moto venía de un cliente: entrega
                  voluntaria, liquidación, o «Otro motivo» con acta (contrato activo, 15-dic). */}
              <PreguntasRecepcion
                lavado={formRec.lavado} onLavado={v => setFormRec(p => ({ ...p, lavado: v }))}
                llave={formRec.llave_entregada} onLlave={v => setFormRec(p => ({ ...p, llave_entregada: v }))}
                hayAQuienCobrar={contratos.some(c => c.moto_id === selectedMoto.id && (c.estado === "Activo" || c.estado === "Suspendido"))}
                preguntarLlave={preguntaLlaveRec}
              />
              <Field label="Kilómetros actuales"><input type="number" style={inputStyle} placeholder="Ej: 12500" value={formRec.kilometros} onChange={(e) => setFormRec((p) => ({ ...p, kilometros: e.target.value }))} /></Field>
              <Field label="Ubicación donde queda almacenada">
                <select style={inputStyle} value={formRec.ubicacion_destino} onChange={(e) => setFormRec((p) => ({ ...p, ubicacion_destino: e.target.value as UbicacionFisica }))}>
                  {(Object.entries(UBICACION_LABEL) as [UbicacionFisica, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="Nombre de quien entrega"><input style={inputStyle} placeholder="Nombre del cliente o funcionario" value={formRec.nombre_entrega} onChange={(e) => setFormRec((p) => ({ ...p, nombre_entrega: e.target.value }))} /></Field>
              <Field label="Observaciones adicionales"><textarea style={{ ...inputStyle, resize: "vertical" }} rows={2} value={formRec.observaciones} onChange={(e) => setFormRec((p) => ({ ...p, observaciones: e.target.value }))} /></Field>
              <Field label={ventanaRecViva && actaRec.sinFotoDePersona
                ? "Fotos del estado del vehículo (5 obligatorias — no había nadie: la de la persona no hace falta)"
                : "Fotos del estado del vehículo (6 obligatorias — la última con la persona)"}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: 8 }}>
                  {ANGULOS_FOTO.map(({ key, label }) => {
                    const dataUrl = fotosRec[key];
                    return (
                      <div key={key} style={{ borderRadius: 12, border: `1px solid ${dataUrl ? "var(--ok-line)" : "var(--line)"}`, background: dataUrl ? "var(--ok-soft)" : "var(--soft2)", padding: 8, textAlign: "center" }}>
                        {dataUrl ? (
                          <div style={{ position: "relative" }}>
                            <img src={dataUrl} alt={label} style={{ width: "100%", height: 60, objectFit: "cover", borderRadius: 8 }} />
                            <button type="button" onClick={() => setFotosRec(p => { const n = { ...p }; delete n[key]; return n; })} style={{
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
                        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted2)", marginTop: 4, marginBottom: 6 }}>
                          {label}{ventanaRecViva && actaRec.sinFotoDePersona && key === "persona" && !dataUrl && <div style={{ fontWeight: 500 }}>(no hace falta)</div>}
                        </div>
                        {!dataUrl && (
                          <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                            <label style={{ cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 6, background: "var(--accent)" }} title="Cámara">
                              📷
                              <input type="file" accept="image/*" capture="environment" style={{ display: "none" }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onload = (ev) => setFotosRec(p => ({ ...p, [key]: ev.target?.result as string }));
                                  reader.readAsDataURL(file);
                                  e.target.value = "";
                                }} />
                            </label>
                            <label style={{ cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 6, background: "var(--accent-soft)" }} title="Galería">
                              🖼
                              <input type="file" accept="image/*" style={{ display: "none" }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onload = (ev) => setFotosRec(p => ({ ...p, [key]: ev.target?.result as string }));
                                  reader.readAsDataURL(file);
                                  e.target.value = "";
                                }} />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Field>
              {ventanaRecViva && <SeccionActa acta={actaRec} km={kmRec} preguntaQuien="¿Quién estuvo cuando se recibió la moto?" />}
            </div>
            <AvisoModal texto={modalError} />
            {/* Lo que le falta al acta, justo encima del botón que no deja tocar. */}
            {ventanaRecViva && actaRec.falta && (
              <div role="status" style={{
                marginTop: 14, padding: "8px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600,
                background: actaRec.listo || actaRec.errorCarga ? "var(--warn-soft)" : "var(--soft2)",
                color: actaRec.listo || actaRec.errorCarga ? "var(--warn-ink)" : "var(--muted2)",
              }}>
                {actaRec.falta}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => { setOpenRecepcion(false); setFotosRec({}); setModalError(null); }} style={secondaryBtn}>Cancelar</button>
              <button onClick={handleRegistrarRecepcion} disabled={guardando || (!!ventanaRecViva && !!actaRec.falta)}
                style={{ ...primaryBtn, opacity: guardando || (!!ventanaRecViva && !!actaRec.falta) ? 0.6 : 1 }}>
                {guardando ? "Guardando..." : ventanaRecViva ? "Registrar recepción y guardar el acta" : "Registrar recepción"}
              </button>
            </div>
            </>)}
          </div>
        </div>
      )}

      {open && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 80 }} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560, background: "var(--card)", borderRadius: 16, padding: 24, maxHeight: "calc(100dvh - 160px)", overflowY: "auto" }}>
            <h3 style={{ margin: 0 }}>Registrar nueva moto</h3>

            <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
              <Field label="Placa"><input style={inputStyle} value={form.placa} onChange={(e) => setForm((p) => ({ ...p, placa: e.target.value.toUpperCase() }))} /></Field>
              <Field label="Condición de ingreso">
                <select style={inputStyle} value={form.condicion_ingreso} onChange={(e) => setForm((p) => ({ ...p, condicion_ingreso: e.target.value as CondicionIngreso }))}>
                  <option value="nueva">Nueva — compra directa</option>
                  <option value="usada">Usada — ya fue asignada anteriormente</option>
                </select>
              </Field>
              <Field label="Grupo operativo">
                <SelectGrupo style={inputStyle} value={form.grupo} onChange={g => setForm((p) => ({ ...p, grupo: g }))} />
              </Field>
              <Field label="Marca"><input style={inputStyle} value={form.marca} onChange={(e) => setForm((p) => ({ ...p, marca: e.target.value.toUpperCase() }))} /></Field>
              <Field label="Modelo (año)"><input style={inputStyle} value={form.modelo} onChange={(e) => setForm((p) => ({ ...p, modelo: e.target.value.toUpperCase() }))} /></Field>
              <Field label="Color"><input style={inputStyle} value={form.color} onChange={(e) => setForm((p) => ({ ...p, color: e.target.value.toUpperCase() }))} placeholder="Ej. Rojo, Negro mate" /></Field>
              <Field label="Cilindraje"><input style={inputStyle} value={form.cilindraje} onChange={(e) => setForm((p) => ({ ...p, cilindraje: e.target.value.toUpperCase() }))} placeholder="Ej. 125cc" /></Field>
              <Field label="N° Motor"><input style={inputStyle} value={form.numero_motor} onChange={(e) => setForm((p) => ({ ...p, numero_motor: e.target.value.toUpperCase() }))} /></Field>
              <Field label="N° Chasis"><input style={inputStyle} value={form.numero_chasis} onChange={(e) => setForm((p) => ({ ...p, numero_chasis: e.target.value.toUpperCase() }))} /></Field>
              <Field label="Propietario"><input style={inputStyle} value={form.propietario} onChange={(e) => setForm((p) => ({ ...p, propietario: e.target.value }))} placeholder="Nombre del propietario legal" /></Field>
              <Field label="Vencimiento SOAT"><input type="date" style={inputStyle} value={form.fecha_seguro} onChange={(e) => setForm((p) => ({ ...p, fecha_seguro: e.target.value }))} /></Field>
              <Field label="Vencimiento tecnomecánica"><input type="date" style={inputStyle} value={form.fecha_tecnomecanica} onChange={(e) => setForm((p) => ({ ...p, fecha_tecnomecanica: e.target.value }))} /></Field>
              <Field label="Observaciones"><input style={inputStyle} value={form.observaciones} onChange={(e) => setForm((p) => ({ ...p, observaciones: e.target.value }))} /></Field>
            </div>

            {formError && <div style={{ marginTop: 12, color: "var(--bad-ink)", fontWeight: 600 }}>{formError}</div>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => setOpen(false)} style={secondaryBtn}>Cancelar</button>
              <button onClick={handleGuardar} disabled={guardando} style={primaryBtn}>{guardando ? "Guardando..." : "Guardar moto"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Retención ── */}
      {openRetencion && selectedMoto && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "var(--card)", borderRadius: 20, padding: 24, width: "100%", maxWidth: 440, maxHeight: "calc(100dvh - 160px)", overflowY: "auto" }}>
            <h3 style={{ margin: "0 0 16px" }}>Registrar retención — {selectedMoto.placa}</h3>
            <div style={{ display: "grid", gap: 12 }}>
              <Field label="Tipo de retención">
                <select style={inputStyle} value={formRetencion.tipo} onChange={e => setFormRetencion(p => ({ ...p, tipo: e.target.value as any }))}>
                  <option value="Fiscalia">Fiscalía — retenida por autoridad judicial</option>
                  <option value="Transito">Tránsito — retenida por autoridad de tránsito</option>
                  <option value="Garantia">Garantía — falla cubierta por garantía del vehículo</option>
                </select>
              </Field>
              <Field label="Fecha de retención">
                <input type="date" style={inputStyle} value={formRetencion.fecha} onChange={e => setFormRetencion(p => ({ ...p, fecha: e.target.value }))} />
              </Field>
              {formRetencion.tipo !== "Garantia" && (
                <Field label="N° caso / expediente">
                  <input style={inputStyle} value={formRetencion.numero_caso} onChange={e => setFormRetencion(p => ({ ...p, numero_caso: e.target.value }))} placeholder="Opcional" />
                </Field>
              )}
              <Field label="Detalle / Motivo">
                <input style={inputStyle} value={formRetencion.detalle} onChange={e => setFormRetencion(p => ({ ...p, detalle: e.target.value }))} placeholder="Descripción..." />
              </Field>
              {formRetencion.tipo === "Fiscalia" && (
                <div style={{ padding: "8px 12px", background: "var(--warn-soft)", borderRadius: 10, fontSize: 13, color: "var(--warn-ink2)" }}>
                  Tarifa se congela. Al recuperar la moto se registra la salida y entra a taller automáticamente.
                </div>
              )}
              {formRetencion.tipo === "Garantia" && (
                <div style={{ padding: "8px 12px", background: "#f3e8ff", borderRadius: 10, fontSize: 13, color: "#6b21a8" }}>
                  El tiempo que la moto esté en garantía se le cobra al cliente (o se rueda al final), igual que Fiscalía/Tránsito — lo decide el admin al liberarla.
                </div>
              )}
            </div>
            <AvisoModal texto={modalError} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => { setOpenRetencion(false); setModalError(null); }} style={secondaryBtn}>Cancelar</button>
              <button onClick={handleRegistrarRetencion} disabled={guardando} style={{ ...primaryBtn, background: "var(--warn-ink)" }}>
                {guardando ? "Guardando..." : "Registrar retención"}
              </button>
            </div>
          </div>
        </div>
      )}

      {abrirDescarga && (
        <ModalDescargar<Moto>
          titulo="Descargar motos"
          nombreArchivo="motos"
          tituloDocumento="Listado de motos"
          periodo={`Generado el ${hoyISO()}`}
          resumenFiltro={[
            filtroGrupo !== "todos" ? filtroGrupo : null,
            filtroSupervisor === "sin" ? "sin encargado"
              : filtroSupervisor !== "todos" ? `encargado ${opcionesSupervisor.find(o => o.id === filtroSupervisor)?.nombre ?? ""}` : null,
            verVendidas ? "vendidas" : null,
            query.trim() ? `"${query.trim()}"` : null,
          ].filter(Boolean).join(" · ") || "toda la flota visible"}
          columnas={COLUMNAS_MOTOS}
          filas={filtered}
          filtros={[
            { titulo: "Grupos", de: m => m.grupo },
            { titulo: "Estados", de: m => ESTADO_LABEL[m.estado] ?? m.estado },
            { titulo: "Encargado", de: m => m.subadmin_id ? (subadmins.find(s => s.id === m.subadmin_id)?.nombre ?? "Sin asignar") : "Sin asignar" },
          ]}
          filasTodas={filtrarMotos(motos)}
          etiquetaTodas="toda la flota"
          // Sección = grupo · estado, que es como el dueño lee la flota: primero de qué socio es,
          // y dentro, cuáles están rodando y cuáles no.
          agrupar={m => `${m.grupo} · ${ESTADO_LABEL[m.estado] ?? m.estado}`}
          onCerrar={() => setAbrirDescarga(false)}
        />
      )}

      {/* ── Modal Salida de retención (Fiscalía / Tránsito / Garantía) ── */}
      {openLiberarRetencion && selectedMoto && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "var(--card)", borderRadius: 20, padding: 24, width: "100%", maxWidth: 420, maxHeight: "90dvh", overflowY: "auto" }}>
            <h3 style={{ margin: "0 0 8px" }}>Registrar salida de {ESTADO_LABEL[selectedMoto.estado]}</h3>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 16px" }}>
              La moto {selectedMoto.placa} sale de {ESTADO_LABEL[selectedMoto.estado]} y vuelve a poder de la empresa.
            </p>
            <div style={{ display: "grid", gap: 12 }}>
              <Field label="Ubicación física donde queda la moto">
                <select style={inputStyle} value={ubicacionSalidaRetencion} onChange={e => setUbicacionSalidaRetencion(e.target.value as UbicacionFisica)}>
                  {Object.entries(UBICACION_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>

              <Field label="¿Qué se hace con la moto ahora?">
                <div style={{ display: "grid", gap: 8 }}>
                  {([
                    { v: "taller" as DestinoLiberacion, t: "🔧 Pasa a taller para revisión", d: "Queda En taller. No vuelve a la calle hasta que el mecánico la libere." },
                    { v: "operacion" as DestinoLiberacion, t: "🏍️ Vuelve a operar de una vez", d: "Si su contrato sigue activo queda con el cliente; si no, disponible." },
                  ]).map(o => {
                    const activo = destinoLiberar === o.v;
                    return (
                      <button
                        key={o.v}
                        onClick={() => setDestinoLiberar(o.v)}
                        style={{
                          textAlign: "left", cursor: "pointer", borderRadius: 12, padding: "10px 12px",
                          border: `1px solid ${activo ? "var(--ok-ink)" : "var(--line2)"}`,
                          background: activo ? "var(--ok-soft)" : "transparent",
                          minWidth: 0, boxSizing: "border-box",
                        }}
                      >
                        <div style={{ fontSize: 14, fontWeight: 700, color: activo ? "var(--ok-ink)" : "var(--text)" }}>{o.t}</div>
                        {/* La descripción también conmuta: --muted sobre --ok-soft queda en 3.2:1 en
                            modo noche y es justo la línea que explica la consecuencia. */}
                        <div style={{ fontSize: 12, color: activo ? "var(--ok-ink)" : "var(--muted)", marginTop: 2 }}>{o.d}</div>
                      </button>
                    );
                  })}
                </div>
              </Field>

              {/* El aviso tiene que decir la verdad de lo que va a pasar: la pregunta de cobrar/rodar
                  solo aparece si quien confirma es ADMIN y si hay fecha de retención con la cual
                  calcular los días (ver abrirResolverTiempoSiAplica). Prometerla siempre haría que
                  una secretaria confirmara creyendo que quedó resuelto, y ese tiempo se pierde. */}
              {contratos.some(c => c.moto_id === selectedMoto.id && c.estado === "Activo") && (
                <div style={{ padding: "8px 12px", background: "var(--warn-soft)", border: "1px solid var(--warn-line)", borderRadius: 10, fontSize: 13, color: "var(--warn-ink)" }}>
                  {!selectedMoto.retencion_fecha
                    ? <>Esta moto tiene contrato activo, pero <strong>no tiene registrada la fecha en que la retuvieron</strong>, así que el sistema no puede calcular los días parados. Si hay que cobrarlos o rodarlos, hay que hacerlo a mano.</>
                    : esAdminOSuperior
                      ? <>Esta moto tiene contrato activo. Al confirmar se te va a preguntar si el tiempo que estuvo parada <strong>se le cobra</strong> al cliente o <strong>se le rueda</strong> al final.</>
                      : <>Esta moto tiene contrato activo. El tiempo que estuvo parada <strong>queda pendiente</strong>: lo tiene que resolver un administrador (cobrarlo o rodarlo).</>}
                </div>
              )}
            </div>
            <AvisoModal texto={modalError} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => { setOpenLiberarRetencion(false); setModalError(null); }} style={secondaryBtn}>Cancelar</button>
              <button onClick={handleLiberarRetencion} disabled={guardando} style={{ ...primaryBtn, background: "var(--ok-ink)", opacity: guardando ? 0.6 : 1 }}>
                {guardando ? "Registrando..." : "Confirmar salida"}
              </button>
            </div>
          </div>
        </div>
      )}

      {tiempoFueraModal && (
        <ModalResolverTiempoFueraServicio
          contrato={tiempoFueraModal.contrato}
          clienteNombre={tiempoFueraModal.clienteNombre}
          motoPlaca={tiempoFueraModal.motoPlaca}
          motivo={tiempoFueraModal.motivo}
          fechaEntrada={tiempoFueraModal.fechaEntrada}
          fechaSalida={tiempoFueraModal.fechaSalida}
          onClose={() => setTiempoFueraModal(null)}
        />
      )}

      {/* ── Hoja rápida: asignar sub-admin a una moto (un toque, solo ADMIN/AP) ── */}
      {asignarMotoId && (() => {
        const motoAsig = motos.find(m => m.id === asignarMotoId);
        if (!motoAsig) return null;
        const elegir = (subId: string | null) => {
          const sp = getScrollParent(listWrapRef.current);
          savedScroll.current = sp ? sp.scrollTop : null;
          asignarSubadmin(motoAsig.id, subId);
          setAsignarMotoId(null);
        };
        return (
          <div
            onClick={() => setAsignarMotoId(null)}
            style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}
          >
            <div onClick={e => e.stopPropagation()} style={{ background: "var(--card)", borderTopLeftRadius: 20, borderTopRightRadius: 20, width: "100%", maxWidth: 480, maxHeight: "70vh", overflowY: "auto", padding: 20, boxShadow: "0 -8px 30px rgba(15,23,42,0.2)", animation: "mgSheetUp .22s var(--ease)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: "var(--text)" }}>Asignar encargado</div>
                <button onClick={() => setAsignarMotoId(null)} style={{ border: "none", background: "var(--soft)", borderRadius: 999, padding: "6px 12px", fontWeight: 700, cursor: "pointer", fontSize: 15, color: "var(--muted2)" }}>✕</button>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14 }}>Moto <b style={{ color: "var(--text)" }}>{motoAsig.placa}</b> · toca un sub-admin</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button
                  onClick={() => elegir(null)}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, border: `1.5px solid ${!motoAsig.subadmin_id ? "var(--warn-strong)" : "var(--line)"}`, background: !motoAsig.subadmin_id ? "var(--warn-soft2)" : "var(--card)", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "var(--warn-ink)", textAlign: "left" }}
                >
                  🚫 Sin asignar {!motoAsig.subadmin_id && <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--warn-strong)" }}>● actual</span>}
                </button>
                {encargables.map(s => {
                  const actual = motoAsig.subadmin_id === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => elegir(s.id)}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, border: `1.5px solid ${actual ? "var(--accent)" : "var(--line)"}`, background: actual ? "var(--accent-soft2)" : "var(--card)", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "var(--text)", textAlign: "left", textTransform: "uppercase" }}
                    >
                      👤 {s.nombre} {actual && <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--accent)", textTransform: "none" }}>● actual</span>}
                    </button>
                  );
                })}
                {encargables.length === 0 && <div style={{ fontSize: 13, color: "var(--faint)", padding: 8 }}>No hay sub-admins registrados.</div>}
              </div>
            </div>
          </div>
        );
      })()}

      {/* El MISMO formulario del módulo Taller, con la moto ya elegida. */}
      {openTaller && selectedMoto && (
        <ModalIngresoTaller
          motos={[]}
          motoFija={{ id: selectedMoto.id, label: `${selectedMoto.placa} - ${selectedMoto.marca} ${selectedMoto.modelo}` }}
          quienRegistra={profile?.nombre ?? "SISTEMA"}
          onClose={() => setOpenTaller(false)}
          onRegistrar={registrarIngreso}
          onCreada={() => setMsgDetalle(`${selectedMoto.placa} entró al taller. El mecánico ya la ve en su lista.`)}
        />
      )}

      {/* ── Router "Registrar novedad": una sola puerta que enruta al flujo correcto ── */}
      {openNovedad && selectedMoto && (() => {
        const yaRetenida = ["Fiscalia","Transito","Garantia"].includes(selectedMoto.estado);
        const contratoActivo = contratoMoto?.estado === "Activo";
        const ordenAbierta = ordenAbiertaMoto(selectedMoto.id);
        const opciones: { icono: string; titulo: string; desc: string; enabled: boolean; motivoOff?: string; onClick: () => void }[] = [
          {
            icono: "🔧", titulo: "Ingresar a taller",
            enabled: !ordenAbierta && !["Fiscalia", "Transito", "Garantia"].includes(selectedMoto.estado),
            desc: "Se dañó y el cliente SIGUE con nosotros. Su contrato sigue cobrando y se le puede prestar otra moto mientras tanto. Abre la orden con las 6 fotos de cómo entró.",
            motivoOff: ordenAbierta
              ? "Ya tiene una orden abierta en taller: agrégale el trabajo ahí"
              : "Está retenida por un tercero. Primero dale \"Salida de ...\" y elige \"pasa a taller\"",
            onClick: () => { setOpenTaller(true); setOpenNovedad(false); },
          },
          {
            icono: "🚚", titulo: "Inmovilizar por incumplimiento",
            enabled: puedeRecolectar && !!contratoActivo && !!razonInmovilizarMoto?.razon,
            desc: razonInmovilizarMoto?.razon
              ? `El cliente está ${RAZON_INMOVILIZAR_LABEL[razonInmovilizarMoto.razon]}. SUSPENDE el contrato (deja de cobrársele y no se le presta otra moto), crea la multa de $${MULTA_RECOLECCION.toLocaleString("es-CO")} y pide 6 fotos.`
              : `SUSPENDE el contrato (deja de cobrársele y no se le presta otra moto), crea la multa de $${MULTA_RECOLECCION.toLocaleString("es-CO")} y pide 6 fotos.`,
            motivoOff: !puedeRecolectar ? "No tienes permiso para recolectar motos"
              : !contratoActivo ? "La moto no tiene un contrato activo"
              : motivoNoInmovilizable(razonInmovilizarMoto?.estado ?? "al-dia", razonInmovilizarMoto?.deudaPend ?? 0),
            onClick: () => { setRecoleccionMoto(selectedMoto); setOpenNovedad(false); },
          },
          {
            // 22-sep-2026: se llamaba "Entrega voluntaria del cliente" y decía solo "suspende el
            // contrato". Con ese nombre, quien recibió una moto DAÑADA eligió esta (JORDAN,
            // DQL76I): el contrato quedó suspendido y el cliente se quedó sin poder recibir un
            // reemplazo, estando al día. El nombre ahora dice el CASO y el texto dice la
            // CONSECUENCIA, más el desvío al camino correcto.
            icono: "🤝", titulo: "El cliente para un tiempo", enabled: !!contratoActivo,
            desc: "Se enfermó, viaja o no va a trabajar por ahora. SUSPENDE el contrato: deja de cobrársele y NO se le puede prestar otra moto. ⚠️ Si la moto se dañó y quiere seguir trabajando, usa \"Ingresar a taller\".",
            motivoOff: "La moto no tiene un contrato activo",
            onClick: () => { setFormRec(f => ({ ...f, motivo: "entrega_voluntaria" })); setRecFueBuscada(false); setFotosRec({}); setOpenRecepcion(true); setOpenNovedad(false); },
          },
          {
            icono: "⚖️", titulo: "Retención legal (Fiscalía / Tránsito / Garantía)", enabled: puedeRecolectar && !yaRetenida,
            desc: "Se la quitó un tercero. El contrato SIGUE corriendo y el tiempo parado se le cobra al cliente (o se le rueda). Igual para los 3.",
            motivoOff: !puedeRecolectar ? "No tienes permiso para retener motos" : "La moto ya está retenida",
            onClick: () => { setOpenRetencion(true); setOpenNovedad(false); },
          },
          {
            icono: "📄", titulo: "Liquidar / cerrar contrato", enabled: puedeLiquidar && !!contratoMoto,
            desc: "El cliente se va DEFINITIVAMENTE. Cierre con revisión de taller, saldo final y documento. Sin bloqueo de 7 días.",
            motivoOff: !puedeLiquidar ? "No tienes permiso para iniciar liquidaciones" : "La moto no tiene un contrato para cerrar",
            onClick: () => { setLiquidacionMoto(selectedMoto); setOpenNovedad(false); },
          },
          {
            icono: "📋", titulo: "Solo recepción / registro", enabled: true,
            desc: "Dejar constancia del estado de la moto o moverla de sitio. NO cambia nada del contrato.",
            onClick: () => { setFormRec(f => ({ ...f, motivo: "nuevo_registro" })); setRecFueBuscada(false); setFotosRec({}); setOpenRecepcion(true); setOpenNovedad(false); },
          },
        ];
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 80 }} onClick={() => setOpenNovedad(false)}>
            <div onClick={e => e.stopPropagation()} style={{ ...card, width: "min(480px, 96vw)", maxHeight: "calc(100dvh - 60px)", overflowY: "auto", display: "grid", gap: 10, boxSizing: "border-box" }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>🏍️ Registrar novedad</div>
                <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4, textTransform: "uppercase" }}>{selectedMoto.placa}{clienteMoto ? ` · ${clienteMoto.nombre}` : ""}</div>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted2)" }}>¿Qué pasó con la moto? Elige la situación:</div>
              {opciones.map((o, i) => (
                <button
                  key={i}
                  onClick={o.enabled ? o.onClick : undefined}
                  disabled={!o.enabled}
                  title={o.enabled ? "" : o.motivoOff}
                  style={{
                    textAlign: "left", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 14px",
                    background: o.enabled ? "var(--card)" : "var(--soft2)", cursor: o.enabled ? "pointer" : "not-allowed",
                    opacity: o.enabled ? 1 : 0.55, display: "flex", gap: 12, alignItems: "flex-start",
                  }}
                >
                  <span style={{ fontSize: 22, lineHeight: 1 }}>{o.icono}</span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{o.titulo}</span>
                    <span style={{ display: "block", fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{o.desc}</span>
                    {!o.enabled && o.motivoOff && <span style={{ display: "block", fontSize: 11, color: "var(--warn-ink)", marginTop: 3, fontWeight: 700 }}>No disponible: {o.motivoOff}</span>}
                  </span>
                </button>
              ))}
              <button onClick={() => setOpenNovedad(false)} style={{ ...secondaryBtn, marginTop: 2 }}>Cancelar</button>
            </div>
          </div>
        );
      })()}

      {/* Recolección por mora → flujo completo (suspende + multa + gestión + 6 fotos) */}
      {recoleccionMoto && contratoMoto && clienteMoto && (
        <ModalRecoleccion
          contratoId={contratoMoto.id}
          clienteId={clienteMoto.id}
          clienteNombre={clienteMoto.nombre}
          motoId={recoleccionMoto.id}
          placa={recoleccionMoto.placa}
          onClose={() => setRecoleccionMoto(null)}
          onDone={() => setMsgDetalle("Recolección registrada — contrato suspendido y multa creada.")}
        />
      )}

      {/* Liquidar / cerrar contrato */}
      {liquidacionMoto && contratoMoto && clienteMoto && (
        <ModalIniciarLiquidacion
          contratoId={contratoMoto.id}
          clienteId={clienteMoto.id}
          clienteNombre={clienteMoto.nombre}
          motoId={liquidacionMoto.id}
          placa={liquidacionMoto.placa}
          ahorroAcumulado={ahorroTotal(contratoMoto)}
          onClose={() => setLiquidacionMoto(null)}
          onDone={() => setMsgDetalle("Liquidación iniciada — revisa el módulo de Liquidaciones.")}
        />
      )}
    </div>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: "var(--soft2)", borderRadius: 16, padding: 14 }}>
      <div style={{ fontSize: 12, color: "var(--muted)", textTransform: "uppercase" }}>{label}</div>
      <div style={{ marginTop: 6, fontSize: 14, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

/** Los motivos de «Registrar recepción» que llevan acta si la moto tiene contrato activo (D-066). */
const MOTIVO_ACTA_DE_RECEPCION: Partial<Record<MotivoRecepcion, MotivoActa>> = {
  entrega_voluntaria: "entrega_voluntaria",
  liquidacion: "liquidacion",
  otro: "otro",
};

/** Aviso de error DENTRO del modal, en rojo. Nace porque los errores se estaban pintando en el
 *  panel de detalle —tapado por el modal y en verde— y el funcionario veía "que no pasaba nada". */
function AvisoModal({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <div role="alert" style={{
      marginTop: 14, padding: "10px 12px", borderRadius: 10,
      background: "var(--bad-soft)", border: "1px solid var(--bad-line)",
      color: "var(--bad-ink)", fontSize: 13, fontWeight: 600,
    }}>
      {texto}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div style={labelStyle}>{label}</div>{children}</div>;
}

const card: React.CSSProperties = { background: "var(--card)", borderRadius: 16, padding: 16, boxShadow: "0 10px 30px rgba(15,23,42,0.08)" };
const primaryBtn: React.CSSProperties = { background: "linear-gradient(90deg, var(--accent) 0%, var(--ok2) 100%)", color: "#0f172a", border: "none", borderRadius: 8, padding: "10px 16px", fontWeight: 600, cursor: "pointer" };
const secondaryBtn: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line2)", borderRadius: 8, padding: "10px 16px", fontWeight: 600, cursor: "pointer", color: "var(--muted2)" };

/** Devuelve una función que dice si esa moto ya tiene una orden de taller ABIERTA. */
function selectedMotoOrdenAbierta(taller: { moto_id: string; estado_tecnico: string }[]) {
  return (motoId: string) => taller.some(t => t.moto_id === motoId && t.estado_tecnico !== "Finalizado");
}
