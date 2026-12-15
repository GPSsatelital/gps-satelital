import { useEffect, useLayoutEffect, useRef, useState, useCallback, lazy, Suspense } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { SubadminScopeProvider } from "./contexts/SubadminScopeContext";
import { BackNavContext } from "./contexts/BackNav";
import { useSubadminScope } from "./hooks/useSubadminScope";
import { MODULOS_SIEMPRE, VISTAS_AUXILIAR } from "./lib/modulos";
import { instalarFiltroLapiz } from "./utils/filtroLapiz";
import AvisoActualizacion from "./components/AvisoActualizacion";
import VentanaEnviandoMensaje from "./components/VentanaEnviandoMensaje";
import BusquedaGlobal from "./components/BusquedaGlobal";
import { useClientes } from "./hooks/useClientes";
import { useMotos } from "./hooks/useMotos";
import { useContratos } from "./hooks/useContratos";
import Login from "./pages/Login";
import DashboardView from "./pages/DashboardView";
import CampanaAlertas from "./components/CampanaAlertas";
import { nombreSubadminCacheado } from "./hooks/useSubadmins";
import { useConfirmacionesUbicacion, cuentaDelMenu } from "./hooks/useConfirmacionesUbicacion";
// Vistas cargadas bajo demanda (code-splitting): el arranque solo baja Login + Dashboard,
// las demás pantallas se descargan al navegar a ellas.
const MotosView = lazy(() => import("./pages/MotosView"));
const ClientesView = lazy(() => import("./pages/ClientesView"));
const MisVisitasView = lazy(() => import("./pages/MisVisitasView"));
const MiDiaView = lazy(() => import("./pages/MiDiaView"));
const ContratosView = lazy(() => import("./pages/ContratosView"));
const CobrosView = lazy(() => import("./pages/CobrosView"));
const TallerView = lazy(() => import("./pages/TallerView"));
const UsuariosView = lazy(() => import("./pages/UsuariosView"));
const LiquidacionesView = lazy(() => import("./pages/LiquidacionesView"));
const ConfiguracionView = lazy(() => import("./pages/ConfiguracionView"));
const CajaView = lazy(() => import("./pages/CajaView"));
const ReportesView = lazy(() => import("./pages/ReportesView"));
const SocioDashboard = lazy(() => import("./pages/SocioDashboard"));
const ReferidosView = lazy(() => import("./pages/ReferidosView"));
const CobroDiarioView = lazy(() => import("./pages/CobroDiarioView"));
const AlertasView = lazy(() => import("./pages/AlertasView"));
const InmovilizacionesView = lazy(() => import("./pages/InmovilizacionesView"));
const ImportacionView = lazy(() => import("./pages/ImportacionView"));
const FichaClienteView = lazy(() => import("./pages/FichaClienteView"));
const FichaMotoView = lazy(() => import("./pages/FichaMotoView"));
const HistorialPagosView = lazy(() => import("./pages/HistorialPagosView"));
const TarjetasLlavesView = lazy(() => import("./pages/TarjetasLlavesView"));
const ConfirmarUbicacionView = lazy(() => import("./pages/ConfirmarUbicacionView"));
const AuxiliarListasView = lazy(() => import("./pages/AuxiliarListasView"));

export type ViewKey =
  | "dashboard" | "clientes" | "motos" | "contratos"
  | "cobros" | "caja" | "reportes" | "taller" | "usuarios" | "liquidaciones" | "configuracion"
  | "referidos" | "cobro_diario" | "alertas" | "inmovilizaciones" | "importacion"
  | "ficha_cliente" | "ficha_moto" | "historial_pagos" | "tarjetas_llaves"
  | "mis_visitas" | "mi_dia" | "confirmar_ubicacion";

export type NavContext = { view: ViewKey; filter: string };
type EnPila = NavContext & { id: number; scroll: number; ultimaGuardia: number };
const MANTENER_VIVAS = 3;

function useIsMobile() {
  const [v, setV] = useState(window.innerWidth < 900);
  useEffect(() => {
    const h = () => setV(window.innerWidth < 900);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return v;
}

// ─── Bottom Tab (mobile) ─────────────────────────────────────────────────────
const BOTTOM_TABS: Array<{ key: ViewKey; icon: string; label: string }> = [
  { key: "dashboard", icon: "🏠", label: "Panel" },
  // Solo la ve el VISITADOR: la barra se filtra por puedeVer, y para los demás roles
  // "mis_visitas" devuelve false. Sin esto, en el celular no tendría cómo llegar a su
  // pantalla — que es justo donde trabaja, en la calle.
  { key: "mis_visitas", icon: "🏠", label: "Visitas" },
  { key: "clientes",  icon: "👥", label: "Clientes" },
  { key: "cobros",    icon: "💳", label: "Cartera" },
  { key: "motos",     icon: "🏍️", label: "Motos" },
  { key: "contratos", icon: "📄", label: "Contratos" },
];

// ─── Sidebar groups (desktop) ────────────────────────────────────────────────
type SubItem = { label: string; filter: string };
type SideItem = { key: ViewKey; label: string; icon: string; sub?: SubItem[] };
type SideGroup = { label: string; adminOnly?: boolean; items: SideItem[] };

const SIDE_GROUPS: SideGroup[] = [
  {
    label: "OPERACIONES",
    items: [
      // Pantalla del VISITADOR. Los demás roles no la ven (puedeVer la cierra): ellos gestionan
      // las visitas desde el módulo Clientes, que es donde viven junto al resto del expediente.
      { key: "mi_dia", label: "Mi Día", icon: "📌" },
      { key: "mis_visitas", label: "Mis Visitas", icon: "🏠" },
      {
        key: "clientes", label: "Clientes", icon: "👥",
        sub: [
          { label: "Todos",                filter: "" },
          { label: "En proceso",           filter: "En proceso" },
          { label: "Listos para visita",   filter: "Listo para visita" },
          { label: "Pendiente evaluación", filter: "Pendiente evaluación" },
          { label: "Aprobados",            filter: "Aprobado" },
          { label: "Activos",              filter: "Activo" },
          { label: "En mora / riesgo",     filter: "mora" },
          { label: "Rechazados",           filter: "Rechazado" },
        ],
      },
      {
        key: "contratos", label: "Contratos", icon: "📄",
        sub: [
          { label: "Todos",      filter: "" },
          { label: "En proceso", filter: "En proceso" },
          { label: "Activos",    filter: "Activo" },
          { label: "Finalizados",filter: "Finalizado" },
          { label: "Cancelados", filter: "Cancelado" },
        ],
      },
      { key: "cobros", label: "Cartera & Cobros", icon: "💳" },
    ],
  },
  {
    label: "COBROS & DINERO",
    items: [
      { key: "cobro_diario", label: "Cobro Diario", icon: "📅" },
      { key: "historial_pagos", label: "Historial Pagos", icon: "🧾" },
      { key: "caja", label: "Caja Diaria", icon: "💰" },
    ],
  },
  {
    label: "FLOTA & TALLER",
    items: [
      {
        key: "motos", label: "Motos", icon: "🏍️",
        sub: [
          { label: "Todas",               filter: "" },
          { label: "Disponibles",         filter: "Disponible" },
          { label: "Asignadas (campo)",   filter: "Asignada" },
          { label: "En mantenimiento",    filter: "Mantenimiento" },
          { label: "Retenciones",         filter: "retencion" },
        ],
      },
      { key: "taller", label: "Taller", icon: "🔧" },
      { key: "tarjetas_llaves", label: "Tarjetas y Llaves", icon: "🪪" },
      { key: "liquidaciones", label: "Liquidaciones", icon: "📊" },
    ],
  },
  {
    label: "SEGUIMIENTO",
    items: [
      { key: "confirmar_ubicacion", label: "Confirmar ubicación", icon: "📍" },
      { key: "alertas", label: "Alertas", icon: "🔔" },
      { key: "inmovilizaciones", label: "Inmovilizaciones", icon: "🚨" },
      { key: "reportes", label: "Reportes", icon: "📈" },
      { key: "referidos", label: "Referidos", icon: "🤝" },
    ],
  },
  {
    label: "ADMINISTRACIÓN",
    items: [
      { key: "usuarios", label: "Usuarios & Roles", icon: "👤" },
      { key: "configuracion", label: "Configuración", icon: "⚙️" },
      { key: "importacion", label: "Importación Excel", icon: "📥" },
    ],
  },
];

const VIEW_TITLE: Record<ViewKey, string> = {
  dashboard: "Panel General", clientes: "Clientes", motos: "Motos",
  contratos: "Contratos", cobros: "Cartera & Cobros", caja: "Caja Diaria",
  reportes: "Reportes", taller: "Taller", usuarios: "Usuarios", liquidaciones: "Liquidaciones",
  configuracion: "Configuración", referidos: "Referidos", cobro_diario: "Cobro Diario",
  alertas: "Alertas", inmovilizaciones: "Inmovilizaciones", importacion: "Importación Excel",
  ficha_cliente: "Ficha de Cliente", ficha_moto: "Ficha de Moto", historial_pagos: "Historial de Pagos",
  tarjetas_llaves: "Tarjetas y Llaves", mis_visitas: "Mis Visitas", mi_dia: "Mi Día",
  confirmar_ubicacion: "Confirmar ubicación",
};

// El número junto a un módulo del menú: cuántas cosas le faltan a uno ahí.
function Cuenta({ n }: { n: number }) {
  return (
    <span style={{ minWidth: 20, height: 20, padding: "0 6px", borderRadius: 999, background: "var(--warn-ink)", color: "var(--card)", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

// ─── Desktop Sidebar ──────────────────────────────────────────────────────────
function Sidebar({
  ctx, navigate, puedeVer, collapsed, onCollapse, cuentas, sinSubmenus,
}: {
  ctx: NavContext;
  navigate: (v: ViewKey, f?: string) => void;
  puedeVer: (v: ViewKey) => boolean;
  collapsed: boolean;
  onCollapse: () => void;
  /** Lo que le falta a uno en un módulo, junto a su nombre: «📍 Confirmar ubicación  2». */
  cuentas?: Partial<Record<ViewKey, number>>;
  /** El auxiliar (D-095): sus listas no tienen esos filtros, así que no se le muestran. */
  sinSubmenus?: boolean;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    SIDE_GROUPS.forEach(g => g.items.forEach(i => { if (i.sub) o[i.key] = true; }));
    return o;
  });

  const W = collapsed ? 64 : 240;

  const btn = (active: boolean): React.CSSProperties => ({
    width: "100%", display: "flex", alignItems: "center",
    justifyContent: collapsed ? "center" : "space-between",
    gap: 10, padding: collapsed ? "10px 0" : "9px 12px",
    borderRadius: 10, border: "none",
    background: active ? "rgba(56,189,248,0.15)" : "transparent",
    color: active ? "var(--accent-hi)" : "var(--faint)",
    cursor: "pointer", fontSize: 13, fontWeight: active ? 700 : 500,
    transition: "all 0.15s", marginBottom: 1,
  });

  const groups = SIDE_GROUPS
    .map(g => ({ ...g, items: g.items.filter(i => puedeVer(i.key)).map(i => sinSubmenus ? { ...i, sub: undefined } : i) }))
    .filter(g => g.items.length > 0);

  return (
    <div style={{
      width: W, minHeight: "100vh", background: "var(--ink)",
      display: "flex", flexDirection: "column", flexShrink: 0,
      transition: "width 0.2s", position: "sticky", top: 0, alignSelf: "flex-start",
      overflow: "hidden",
    }}>
      {/* Brand */}
      <div style={{
        padding: collapsed ? "18px 0" : "18px 16px",
        display: "flex", alignItems: "center", gap: 10,
        borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0,
      }}>
        <span style={{ fontSize: 20, flexShrink: 0, width: collapsed ? "100%" : "auto", textAlign: "center" }}>🏍️</span>
        {!collapsed && (
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "var(--card)" }}>MotoGestión</div>
            <div style={{ fontSize: 10, color: "var(--muted3)" }}>Club Moteros Cartagena</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 8px" }}>
        {/* Dashboard (todos menos el auxiliar) */}
        {puedeVer("dashboard") && (
          <button onClick={() => navigate("dashboard")} style={btn(ctx.view === "dashboard")} title={collapsed ? "Panel" : undefined}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 16 }}>🏠</span>
              {!collapsed && "Panel General"}
            </span>
          </button>
        )}

        {groups.map(g => (
          <div key={g.label} style={{ marginTop: 16 }}>
            {!collapsed
              ? <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted2)", letterSpacing: "0.1em", padding: "0 8px 4px" }}>{g.label}</div>
              : <div style={{ margin: "6px 8px", borderTop: "1px solid rgba(255,255,255,0.06)" }} />
            }
            {g.items.map(item => (
              <div key={item.key}>
                <button
                  onClick={() => {
                    navigate(item.key, "");
                    if (item.sub && !collapsed) setOpen(p => ({ ...p, [item.key]: !p[item.key] }));
                  }}
                  style={btn(ctx.view === item.key)}
                  title={collapsed ? item.label : undefined}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                    <span style={{ fontSize: 16 }}>{item.icon}</span>
                    {!collapsed && item.label}
                  </span>
                  {!collapsed && !!cuentas?.[item.key] && <Cuenta n={cuentas[item.key]!} />}
                  {!collapsed && item.sub && <span style={{ fontSize: 10, color: "var(--muted3)" }}>{open[item.key] ? "▾" : "▸"}</span>}
                </button>

                {!collapsed && item.sub && open[item.key] && (
                  <div style={{ paddingLeft: 30, paddingBottom: 2 }}>
                    {item.sub.map(s => {
                      const isAct = ctx.view === item.key && ctx.filter === s.filter;
                      return (
                        <button
                          key={s.label}
                          onClick={() => navigate(item.key, s.filter)}
                          style={{
                            width: "100%", textAlign: "left", display: "block",
                            padding: "6px 10px", borderRadius: 8, border: "none",
                            background: isAct ? "rgba(56,189,248,0.12)" : "transparent",
                            color: isAct ? "var(--accent-hi)" : "var(--muted)",
                            cursor: "pointer", fontSize: 12,
                            fontWeight: isAct ? 700 : 400,
                          }}
                        >
                          {isAct ? "▸ " : "  "}{s.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ padding: "8px", borderTop: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <button onClick={onCollapse} style={{ width: "100%", padding: 8, borderRadius: 10, border: "none", background: "rgba(255,255,255,0.04)", color: "var(--muted3)", cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start", gap: 8 }}>
          <span>{collapsed ? "▶" : "◀"}</span>
          {!collapsed && "Contraer menú"}
        </button>
      </div>
    </div>
  );
}

// ─── Mobile "Más" sheet ───────────────────────────────────────────────────────
function MasSheet({
  ctx, navigate, puedeVer, onClose, cuentas,
}: {
  ctx: NavContext;
  navigate: (v: ViewKey, f?: string) => void;
  puedeVer: (v: ViewKey) => boolean;
  onClose: () => void;
  cuentas?: Partial<Record<ViewKey, number>>;
}) {
  // Módulos agrupados por sección — misma taxonomía que el sidebar desktop
  const secciones: Array<{ titulo: string; items: Array<{ key: ViewKey; icon: string; label: string; desc: string }> }> = [
    {
      // Va de PRIMERA a propósito: es lo primero que el subadmin mira en la mañana
      // (ver docs/FLUJO-DIARIO.md — su día arranca validando su lista de pendientes).
      titulo: "MI TRABAJO",
      items: [
        { key: "mi_dia", icon: "📌", label: "Mi Día", desc: "Las tareas que te asignaron" },
      ],
    },
    {
      titulo: "COBROS & DINERO",
      items: [
        { key: "cobro_diario",    icon: "📅", label: "Cobro Diario",    desc: "Estado de pago del día" },
        { key: "historial_pagos", icon: "🧾", label: "Historial Pagos", desc: "Todos los pagos con filtros avanzados" },
        { key: "caja",            icon: "💰", label: "Caja Diaria",     desc: "Cierre de caja y confirmación de pagos" },
      ],
    },
    {
      titulo: "FLOTA & TALLER",
      items: [
        { key: "taller",          icon: "🔧", label: "Taller",           desc: "Órdenes de mantenimiento" },
        { key: "tarjetas_llaves", icon: "🪪", label: "Tarjetas y Llaves", desc: "Préstamo y control de tarjetas y llaves" },
        { key: "liquidaciones",   icon: "📊", label: "Liquidaciones",    desc: "Cierre y liquidación de contratos" },
      ],
    },
    {
      titulo: "SEGUIMIENTO",
      items: [
        { key: "confirmar_ubicacion", icon: "📍", label: "Confirmar ubicación", desc: "Dónde duerme la moto de tus visitas" },
        { key: "alertas",          icon: "🔔", label: "Alertas",          desc: "Mora, SOAT, tecno y situaciones activas" },
        { key: "inmovilizaciones", icon: "🚨", label: "Inmovilizaciones", desc: "Motos a recuperar por mora" },
        { key: "reportes",         icon: "📈", label: "Reportes",         desc: "Recaudo, mora, flota y alertas" },
        { key: "referidos",        icon: "🤝", label: "Referidos",        desc: "Programa de referidos y premios" },
      ],
    },
    {
      titulo: "ADMINISTRACIÓN",
      items: [
        { key: "usuarios",      icon: "👤", label: "Usuarios",      desc: "Roles y accesos" },
        { key: "configuracion", icon: "⚙️", label: "Configuración", desc: "Ajustes del sistema y cuenta" },
        { key: "importacion",   icon: "📥", label: "Importación Excel", desc: "Carga masiva de datos" },
      ],
    },
  ];

  // Filtrar items por permiso y quedarse solo con secciones que tengan al menos uno visible
  const seccionesVisibles = secciones
    .map(s => ({ ...s, items: s.items.filter(i => puedeVer(i.key)) }))
    .filter(s => s.items.length > 0);

  const reduceSheet = useReducedMotion();
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", zIndex: 200, animation: "mgFadeIn .15s var(--ease)" }} />
      <motion.div
        initial={reduceSheet ? false : { y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
        style={{
        position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 201,
        background: "var(--card)", borderRadius: "20px 20px 0 0",
        padding: "12px 0 32px",
        boxShadow: "0 -8px 40px rgba(15,23,42,0.2)",
        maxHeight: "85dvh", overflowY: "auto",
      }}>
        <div style={{ width: 36, height: 4, borderRadius: 99, background: "var(--line)", margin: "0 auto 16px" }} />
        {seccionesVisibles.map((seccion, si) => (
          <div key={seccion.titulo}>
            <div style={{ padding: si === 0 ? "0 20px 8px" : "16px 20px 8px", fontSize: 11, fontWeight: 700, color: "var(--faint)", letterSpacing: "0.1em" }}>{seccion.titulo}</div>
            {seccion.items.map(e => (
              <button
                key={e.key}
                onClick={() => { navigate(e.key); onClose(); }}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: 16,
                  padding: "12px 20px", border: "none", background: ctx.view === e.key ? "var(--accent-soft2)" : "transparent",
                  cursor: "pointer", textAlign: "left",
                }}
              >
                <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>{e.icon}</div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>{e.label}</div>
                  <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}>{e.desc}</div>
                </div>
                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                  {!!cuentas?.[e.key] && <Cuenta n={cuentas[e.key]!} />}
                  <span style={{ color: "var(--line2)", fontSize: 18 }}>›</span>
                </span>
              </button>
            ))}
          </div>
        ))}
      </motion.div>
    </>
  );
}

// ─── Install Banner ───────────────────────────────────────────────────────────
function InstallBanner() {
  const [prompt, setPrompt] = useState<any>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const h = (e: any) => { e.preventDefault(); setPrompt(e); setVisible(true); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (!visible) return null;
  return (
    <div style={{ background: "var(--accent)", color: "var(--card)", padding: "10px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>Instala MotoGestión en tu celular para acceso rápido</span>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => { prompt?.prompt(); setVisible(false); }} style={{ background: "var(--card)", color: "var(--accent)", border: "none", borderRadius: 10, padding: "6px 14px", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Instalar</button>
        <button onClick={() => setVisible(false)} style={{ background: "transparent", color: "var(--card)", border: "1px solid rgba(255,255,255,0.5)", borderRadius: 10, padding: "6px 10px", cursor: "pointer", fontSize: 13 }}>✕</button>
      </div>
    </div>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────
function Shell() {
  const { session, profile, loading, signOut } = useAuth();
  const isMobile = useIsMobile();

  const { clientes: todosClientes } = useClientes();
  const { motos } = useMotos();
  const { contratos } = useContratos();
  // La vista activa se recuerda entre recargas (localStorage): recargar o recibir una
  // versión nueva ya NO devuelve al Panel, se queda donde estabas. Se descarta el filtro
  // "new" (no reabrir un formulario de creación solo). La validación por rol se hace abajo.
  const [ctx, setCtx] = useState<NavContext>(() => {
    try {
      const saved = localStorage.getItem("mg_last_view");
      if (saved) {
        const p = JSON.parse(saved) as NavContext;
        if (p && typeof p.view === "string") return { view: p.view, filter: p.filter === "new" ? "" : (p.filter ?? "") };
      }
    } catch { /* ignore */ }
    return { view: "dashboard", filter: "" };
  });
  // Historial de módulos + pila de capas cerrables (detalle/modal). La app es la fuente
  // de verdad; el historial del navegador es una sola "trampa" que se re-arma en cada atrás.
  // Cada módulo de la pila guarda dónde iba el scroll y hasta qué capa cerrable era suyo:
  // las últimas MANTENER_VIVAS pantallas siguen montadas (ocultas) para que al volver estén
  // tal cual se dejaron — el cliente abierto, la pestaña, el filtro (pedido del dueño 23-oct).
  const navStackRef = useRef<EnPila[]>([]);
  const idVistaRef = useRef(0);
  const idContador = useRef(0);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const guardsRef = useRef<Array<{ id: number; onBack: () => void }>>([]);
  const guardCounter = useRef(0);
  const registerGuard = useCallback((onBack: () => void) => {
    const id = ++guardCounter.current;
    guardsRef.current.push({ id, onBack });
    return () => {
      const idx = guardsRef.current.findIndex(g => g.id === id);
      if (idx !== -1) guardsRef.current.splice(idx, 1);
    };
  }, []);
  const [collapsed, setCollapsed] = useState(false);
  const [masOpen, setMasOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [busquedaOpen, setBusquedaOpen] = useState(false);

  const roleActual = profile?.role ?? "SECRETARIA";
  const esAdmin = roleActual === "ADMIN" || roleActual === "ADMIN_PRINCIPAL";
  const esMecanico = roleActual === "MECANICO";
  // El auxiliar administrativo (D-095) no tiene Panel: arranca en Motos, que es lo suyo.
  const esAuxiliar = roleActual === "AUXILIAR";
  const inicio: ViewKey = esAuxiliar ? "motos" : "dashboard";
  const inicioRef = useRef<ViewKey>(inicio);
  inicioRef.current = inicio;

  const scope = useSubadminScope(profile, motos, contratos);
  // Datos filtrados por scope para la búsqueda global (SUBADMIN solo ve lo suyo)
  const clientes = scope.filtrarPorCliente(todosClientes);
  const motosScope = scope.filtrarMotos(motos);
  const contratosScope = scope.filtrarContratos(contratos);

  // El número del menú en «📍 Confirmar ubicación» (D-094): solo lo que esa persona puede hacer ella
  // misma: confirmar sus visitas, o ir al sitio si salió ✗. Al supervisor le suma las visitas del
  // auxiliar que le toca confirmar; al auxiliar no le cuenta las que esperan al supervisor (D-095).
  // Al jefe no le cuenta las de los demás: esas las revisa adentro.
  const { filas: confirmaciones } = useConfirmacionesUbicacion(roleActual === "SUBADMIN" || esAdmin || esAuxiliar);
  const pendientesMas = cuentaDelMenu(confirmaciones, profile?.id, esAdmin);
  const cuentasMenu: Partial<Record<ViewKey, number>> = pendientesMas > 0 ? { confirmar_ubicacion: pendientesMas } : {};

  // Acceso por defecto según el rol (cuando el usuario no tiene accesos a medida)
  function accesoPorRol(view: ViewKey): boolean {
    if (view === "importacion") return roleActual === "ADMIN_PRINCIPAL";
    // Historial de pagos: admins y SECRETARIA por defecto (ella registra/confirma el dinero);
    // otros roles (SUBADMIN, etc.) solo si se les activa el permiso a medida.
    if (view === "historial_pagos") return esAdmin || roleActual === "SECRETARIA";
    // Liquidaciones: también SECRETARIA (decisión del dueño, 22-ago). Ella es quien maneja la
    // plata en oficina y quien tiene el lector de huella — el flujo completo, cierre incluido.
    if (view === "liquidaciones") return esAdmin || roleActual === "SECRETARIA";
    const adminViews: ViewKey[] = ["reportes", "cobro_diario", "referidos", "alertas", "inmovilizaciones", "usuarios"];
    if (adminViews.includes(view)) return esAdmin;
    // El VISITADOR va antes del `return true` de abajo A PROPÓSITO: ese `true` abre clientes,
    // motos, contratos, cobros, caja y taller a cualquier rol sin lista de permisos a medida.
    // Sin este corte, un visitador creado sin permisos los vería TODOS.
    if (roleActual === "VISITADOR") return view === "mis_visitas";
    // "Mis visitas" es la pantalla del visitador; los demás roles gestionan visitas desde Clientes.
    if (view === "mis_visitas") return false;
    return true; // clientes, motos, contratos, cobros, caja, taller
  }

  // ¿Puede el usuario abrir este módulo? Accesos a medida mandan; si no hay, default por rol.
  function puedeVer(view: ViewKey): boolean {
    // Antes que todo, incluso que MODULOS_SIEMPRE: el auxiliar no ve el Panel, ni las fichas, ni
    // «Mi día», y su lista de accesos no cuenta (llega de SUBADMIN con una vieja). D-095.
    if (esAuxiliar) return VISTAS_AUXILIAR.includes(view);
    if (MODULOS_SIEMPRE.includes(view)) return true;
    // Usuarios & Roles: exclusivo de ADMIN_PRINCIPAL, sin excepción — ningún acceso a
    // medida puede otorgarlo a otro rol (evita que alguien se autoconceda gestión de cuentas).
    if (view === "usuarios") return roleActual === "ADMIN_PRINCIPAL";
    // Confirmar ubicación (D-094): la usa quien hace las visitas (SUBADMIN) y la revisan ADMIN y
    // ADMIN_PRINCIPAL. Va por rol y no por accesos a medida: si dependiera de la lista de cada uno,
    // a un supervisor sin ese acceso le quedarían visitas por confirmar sin dónde hacerlo.
    if (view === "confirmar_ubicacion") return roleActual === "SUBADMIN" || esAdmin;
    const p = profile?.permisos;
    // Lista a medida (incluso vacía) manda; sin lista (NULL) usa el default del rol.
    // SOCIO siempre va por su dashboard aparte, así que su lista vacía no afecta.
    if (Array.isArray(p) && roleActual !== "SOCIO") return p.includes(view);
    return accesoPorRol(view);
  }

  // Guarda la vista actual para restaurarla al recargar.
  useEffect(() => {
    try { localStorage.setItem("mg_last_view", JSON.stringify(ctx)); } catch { /* ignore */ }
  }, [ctx]);

  // Conservación general del scroll: un refresh por realtime (registrar un pago, asignar,
  // etc.) re-renderiza el App y la vista se percibía "saltando" al inicio. Se guarda la
  // posición del contenedor de contenido en cada scroll y se restaura tras cada re-render.
  // Solo restaura la ÚLTIMA posición conocida (nunca inventa una), por eso abrir/cerrar un
  // detalle no se rompe. navigate() la pone en 0 para empezar arriba al cambiar de módulo.
  const contentScrollRef = useRef<HTMLElement | null>(null);
  const contentScrollPos = useRef(0);
  const onContentScroll = (e: React.UIEvent<HTMLElement>) => { contentScrollPos.current = e.currentTarget.scrollTop; };
  useLayoutEffect(() => {
    const el = contentScrollRef.current;
    if (el && el.scrollTop !== contentScrollPos.current) el.scrollTop = contentScrollPos.current;
  });

  // Al cargar el perfil, si la vista restaurada no es visible para este rol, vuelve al Panel
  // (evita quedar en una pantalla en blanco por una vista guardada que el rol no puede ver).
  useEffect(() => {
    if (!profile) return;
    // Panel y Configuración los ven todos menos el auxiliar, que vuelve a su inicio (Motos).
    if (!puedeVer(ctx.view)) {
      setCtx({ view: inicio, filter: "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const reduceMotion = useReducedMotion();

  function navigate(v: ViewKey, f = "") {
    if (v === ctx.view && f === ctx.filter) { setMasOpen(false); setUserMenuOpen(false); return; }
    // Apilar el módulo actual (con su scroll) para poder volver a él tal cual estaba.
    navStackRef.current.push({ ...ctx, id: idVistaRef.current, scroll: contentScrollPos.current, ultimaGuardia: guardCounter.current });
    idVistaRef.current = ++idContador.current;
    contentScrollPos.current = 0; // nuevo módulo → empezar arriba
    setCtx({ view: v, filter: f });
    setMasOpen(false);
    setUserMenuOpen(false);
  }

  // Interceptar botón atrás del celular/navegador. Orden LIFO: primero cierra la capa
  // abierta (detalle/modal), luego cambia de módulo, luego vuelve al panel.
  useEffect(() => {
    function handlePopState() {
      // Re-armar la trampa SIEMPRE (mantiene el historial del navegador a profundidad fija
      // y garantiza que el próximo atrás también se intercepte).
      window.history.pushState({ inApp: true }, "");
      // 1) ¿hay una capa abierta (detalle/modal/hoja) en la pantalla que se VE? cerrar la más
      // reciente. Las capas de las pantallas guardadas detrás no cuentan: si no, el atrás desde
      // la ficha cerraría el detalle oculto de Cartera en vez de salir de la ficha.
      const pila = navStackRef.current;
      const desde = pila.length > 0 ? pila[pila.length - 1].ultimaGuardia : 0;
      const i = guardsRef.current.findLastIndex(x => x.id > desde);
      if (i !== -1) { const g = guardsRef.current[i]; guardsRef.current.splice(i, 1); g.onBack(); return; }
      // 2) volver al módulo anterior, a la misma altura donde se dejó.
      if (pila.length > 0) {
        const anterior = pila.pop()!;
        idVistaRef.current = anterior.id;
        contentScrollPos.current = anterior.scroll;
        setCtx({ view: anterior.view, filter: anterior.filter });
        return;
      }
      contentScrollPos.current = 0;
      // 3) en la raíz: ir al panel (al auxiliar, a Motos) si no estamos ahí (si ya, no hay a dónde volver).
      if (ctxRef.current.view !== inicioRef.current) { idVistaRef.current = ++idContador.current; setCtx({ view: inicioRef.current, filter: "" }); }
    }
    // Armar la trampa una vez al montar.
    window.history.replaceState({ inApp: true }, "");
    window.history.pushState({ inApp: true }, "");
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Los overlays de App (hoja "Más" y búsqueda global) se cierran con el botón atrás.
  useEffect(() => { if (masOpen) return registerGuard(() => setMasOpen(false)); }, [masOpen, registerGuard]);
  useEffect(() => { if (busquedaOpen) return registerGuard(() => setBusquedaOpen(false)); }, [busquedaOpen, registerGuard]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--ink)" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🏍️</div>
          <div style={{ color: "var(--muted)", fontSize: 14 }}>Cargando MotoGestión...</div>
        </div>
      </div>
    );
  }

  if (!session) return <Login />;

  // SOCIO: solo ve su dashboard de grupo, sin navegación completa
  if (roleActual === "SOCIO") return <Suspense fallback={<div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", color: "var(--muted)", fontSize: 14 }}>Cargando…</div>}><SocioDashboard /></Suspense>;

  const currentTitle = VIEW_TITLE[ctx.view];

  // Determine subfilter label for breadcrumb
  let filterLabel = "";
  if (ctx.filter) {
    const FILTER_LABELS: Record<string, string> = {
      "": "", "mora": "En mora / riesgo", "retencion": "Retenciones",
      "En proceso": "En proceso", "Listo para visita": "Listos para visita",
      "Pendiente evaluación": "Pendiente evaluación", "Aprobado": "Aprobados",
      "Activo": "Activos", "Rechazado": "Rechazados",
      "Disponible": "Disponibles", "Asignada": "Asignadas",
      "Mantenimiento": "En mantenimiento",
      "Finalizado": "Finalizados", "Cancelado": "Cancelados",
    };
    // Cartera abierta ya filtrada desde Reportes ("contratos:mora;grupo:COSTA"): se dice en palabras.
    const etiquetaCartera = (f: string): string | null => {
      const partes = Object.fromEntries(f.split(";").map(x => [x.slice(0, x.indexOf(":")), x.slice(x.indexOf(":") + 1)]));
      const NOMBRES: Record<string, string> = { mora: "En mora", gabela: "Gabela", "al-dia": "Al día", retenidos: "Retenidos", recoleccion: "Cola de recolección", "pagan-hoy": "Pagan hoy", convenio: "Con convenio", empalme: "Empalme", todos: "Todos" };
      const base = NOMBRES[partes.contratos ?? partes.hoy ?? ""];
      const cobrador = partes.cobrador ? (partes.cobrador === "__none__" ? "Sin cobrador" : nombreSubadminCacheado(partes.cobrador)?.toUpperCase() ?? "Un cobrador") : null;
      return base ? [base, partes.grupo, cobrador].filter(Boolean).join(" · ") : null;
    };
    // La ficha puede llegar como "id|pagos" (abre en esa pestaña): se muestra igual que antes, sin la pestaña.
    const filtroVisible = ctx.view === "ficha_cliente" ? ctx.filter.split("|")[0] : ctx.filter;
    filterLabel = (ctx.view === "cobros" ? etiquetaCartera(ctx.filter) : null) ?? FILTER_LABELS[filtroVisible] ?? filtroVisible;
    // En las fichas el «filtro» es el id interno (un UUID): debajo del título no le dice nada a nadie.
    if (ctx.view === "ficha_cliente" || ctx.view === "ficha_moto") filterLabel = "";
  }

  // El botón de arriba de las fichas dice a dónde vuelve y hace lo mismo que el «atrás» del celular.
  // Sin nada detrás (se entró directo), no se pasa y la ficha vuelve a su lista como siempre.
  function volverDe(c: EnPila): { a: string; ir: () => void } | undefined {
    const pila = navStackRef.current;
    if (c.id !== idVistaRef.current || pila.length === 0) return undefined;
    const v = pila[pila.length - 1].view;
    return { a: v === "cobros" ? "Cartera" : VIEW_TITLE[v], ir: () => window.history.back() };
  }

  function vista(c: EnPila) {
    return (
      <>
        <Suspense fallback={<div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 48, color: "var(--muted)", fontSize: 14 }}>Cargando…</div>}>
        {c.view === "dashboard"     && puedeVer("dashboard") && <DashboardView onNavigate={navigate} />}
        {c.view === "mi_dia"        && puedeVer("mi_dia") && <MiDiaView onNavigate={navigate} />}
        {c.view === "mis_visitas"   && puedeVer("mis_visitas") && <MisVisitasView />}
        {c.view === "clientes"      && puedeVer("clientes") && <ClientesView initialFilter={c.filter !== "new" ? c.filter : ""} initialOpenForm={c.filter === "new"} onNavigate={navigate} />}
        {/* El auxiliar ve Motos, Contratos y Taller en versión de solo mirar (D-095). */}
        {c.view === "motos"         && puedeVer("motos") && (esAuxiliar ? <AuxiliarListasView que="motos" /> : <MotosView initialFilter={c.filter !== "new" ? c.filter : ""} initialOpenForm={c.filter === "new"} onNavigate={navigate} />)}
        {c.view === "contratos"     && puedeVer("contratos") && (esAuxiliar ? <AuxiliarListasView que="contratos" /> : <ContratosView initialFilter={c.filter !== "new" ? c.filter : ""} initialOpenForm={c.filter === "new"} />)}
        {c.view === "cobros"        && puedeVer("cobros") && <CobrosView initialOpenForm={c.filter === "new"} initialFilter={c.filter !== "new" ? c.filter : ""} onNavigate={navigate} puedeHistorial={puedeVer("historial_pagos")} />}
        {c.view === "caja"          && puedeVer("caja") && <CajaView />}
        {c.view === "reportes"      && puedeVer("reportes") && <ReportesView onNavigate={navigate} />}
        {c.view === "cobro_diario"  && puedeVer("cobro_diario") && <CobroDiarioView onNavigate={navigate} />}
        {c.view === "referidos"     && puedeVer("referidos") && <ReferidosView />}
        {c.view === "alertas"       && puedeVer("alertas") && <AlertasView onNavegar={navigate} />}
        {c.view === "inmovilizaciones" && puedeVer("inmovilizaciones") && <InmovilizacionesView onNavigate={navigate} />}
        {c.view === "taller"        && puedeVer("taller") && (esAuxiliar ? <AuxiliarListasView que="taller" /> : <TallerView onNavigate={navigate} />)}
        {c.view === "liquidaciones"  && puedeVer("liquidaciones") && <LiquidacionesView />}
        {c.view === "usuarios"       && puedeVer("usuarios") && <UsuariosView />}
        {c.view === "configuracion"  && <ConfiguracionView />}
        {c.view === "importacion"    && puedeVer("importacion") && <ImportacionView />}
        {/* "id|pagos" abre la ficha directo en esa pestaña (Cartera → "Ver semana por semana"). */}
        {c.view === "ficha_cliente"  && c.filter && puedeVer("ficha_cliente") && <FichaClienteView clienteId={c.filter.split("|")[0]} tabInicial={c.filter.split("|")[1]} onNavigate={navigate} volver={volverDe(c)} />}
        {c.view === "ficha_moto"     && c.filter && puedeVer("ficha_moto") && <FichaMotoView motoId={c.filter} onNavigate={navigate} volver={volverDe(c)} />}
        {c.view === "historial_pagos" && puedeVer("historial_pagos") && <HistorialPagosView onNavigate={navigate} />}
        {c.view === "tarjetas_llaves" && puedeVer("tarjetas_llaves") && <TarjetasLlavesView />}
        {c.view === "confirmar_ubicacion" && puedeVer("confirmar_ubicacion") && <ConfirmarUbicacionView />}
        </Suspense>
      </>
    );
  }

  // La pantalla actual y las últimas que se dejaron atrás (ocultas, sin desmontar). Todas en la
  // misma lista y con su id de llave: al volver, la oculta se muestra en vez de nacer de nuevo.
  const vivas: EnPila[] = [
    ...navStackRef.current.slice(-MANTENER_VIVAS),
    { ...ctx, id: idVistaRef.current, scroll: 0, ultimaGuardia: 0 },
  ];
  const contentView = (
    <>
      {vivas.map(c => (
        <motion.div
          key={c.id}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          style={{ flex: 1, background: "var(--bg)", minHeight: 0, display: c.id === idVistaRef.current ? undefined : "none" }}
        >
          {vista(c)}
        </motion.div>
      ))}
    </>
  );

  // ── MOBILE LAYOUT ──────────────────────────────────────────────────────────
  if (isMobile) {
    const bottomTabs = esMecanico
      ? [{ key: "dashboard" as ViewKey, icon: "🏠", label: "Panel" }, { key: "taller" as ViewKey, icon: "🔧", label: "Taller" }]
      : BOTTOM_TABS.filter(t => puedeVer(t.key)); // el Panel lo ven todos menos el auxiliar

    return (
      <BackNavContext.Provider value={registerGuard}>
      <SubadminScopeProvider scope={scope}>
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", fontFamily: "var(--font-ui)", color: "var(--text)", background: "var(--bg)" }}>
        <InstallBanner />

        {/* Mobile top header */}
        <header style={{
          position: "sticky", top: 0, zIndex: 50,
          background: "var(--card)", borderBottom: "1px solid var(--soft)",
          padding: "12px 16px", display: "flex", alignItems: "center", gap: 12,
          boxShadow: "0 1px 8px rgba(15,23,42,0.06)",
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: "var(--text)" }}>{currentTitle}</div>
            {filterLabel && <div style={{ fontSize: 11, color: "var(--accent)", fontWeight: 600, marginTop: 1 }}>{filterLabel}</div>}
          </div>
          {/* El auxiliar no busca clientes ni recibe alertas de cartera (D-095). */}
          {!esAuxiliar && <button onClick={() => setBusquedaOpen(true)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, padding: 4, color: "var(--muted)" }}>🔍</button>}
          {!esAuxiliar && <CampanaAlertas onNavegar={navigate} />}
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setUserMenuOpen(p => !p)}
              style={{
                width: 36, height: 36, borderRadius: 999, border: "none",
                background: "linear-gradient(135deg, var(--accent), var(--ok2))",
                color: "var(--card)", fontWeight: 800, fontSize: 13, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              {(profile?.nombre ?? "U")[0].toUpperCase()}
            </button>
            {userMenuOpen && (
              <>
                <div onClick={() => setUserMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 98 }} />
                <div style={{
                  position: "absolute", top: 44, right: 0, width: 200,
                  background: "var(--card)", borderRadius: 14, zIndex: 99,
                  boxShadow: "0 8px 32px rgba(15,23,42,0.15)", overflow: "hidden",
                }}>
                  <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--soft)" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{profile?.nombre ?? "Usuario"}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>Rol: {profile?.role}</div>
                  </div>
                  <button onClick={signOut} style={{ width: "100%", textAlign: "left", padding: "12px 16px", border: "none", background: "transparent", cursor: "pointer", fontSize: 13, color: "var(--bad)", fontWeight: 600 }}>
                    Cerrar sesión
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Content — margen uniforme para TODAS las vistas (que ninguna lo ponga por su cuenta) */}
        <div ref={el => { contentScrollRef.current = el; }} onScroll={onContentScroll} style={{ flex: 1, overflow: "auto", padding: "14px 12px 72px" }}>
          {contentView}
        </div>

        {/* Bottom tab bar */}
        <nav style={{
          position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 50,
          background: "var(--card)", borderTop: "1px solid var(--line)",
          display: "flex", alignItems: "stretch",
          boxShadow: "0 -2px 16px rgba(15,23,42,0.08)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}>
          {bottomTabs.map(tab => {
            const active = ctx.view === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => navigate(tab.key)}
                style={{
                  flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
                  justifyContent: "center", padding: "8px 4px", border: "none",
                  background: "transparent", cursor: "pointer", gap: 3,
                  color: active ? "var(--accent)" : "var(--faint)",
                  borderTop: active ? "2px solid var(--accent)" : "2px solid transparent",
                }}
              >
                <span style={{ fontSize: 22 }}>{tab.icon}</span>
                <span style={{ fontSize: 10, fontWeight: active ? 700 : 500 }}>{tab.label}</span>
              </button>
            );
          })}
          {!esMecanico && (
            <button
              onClick={() => setMasOpen(true)}
              style={{
                flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
                justifyContent: "center", padding: "8px 4px", border: "none",
                background: "transparent", cursor: "pointer", gap: 3,
                color: ["contratos","taller","liquidaciones","usuarios","configuracion"].includes(ctx.view) ? "var(--accent)" : "var(--faint)",
                borderTop: ["contratos","taller","liquidaciones","usuarios","configuracion"].includes(ctx.view) ? "2px solid var(--accent)" : "2px solid transparent",
              }}
            >
              <span style={{ fontSize: 22, position: "relative" }}>
                ☰
                {pendientesMas > 0 && <span style={{ position: "absolute", top: -4, right: -12 }}><Cuenta n={pendientesMas} /></span>}
              </span>
              <span style={{ fontSize: 10, fontWeight: 500 }}>Más</span>
            </button>
          )}
        </nav>

        {masOpen && <MasSheet ctx={ctx} navigate={navigate} puedeVer={puedeVer} cuentas={cuentasMenu} onClose={() => setMasOpen(false)} />}
        {busquedaOpen && <BusquedaGlobal onClose={() => setBusquedaOpen(false)} onNavegar={(v, f) => { navigate(v, f); setBusquedaOpen(false); }} clientes={clientes} motos={motosScope} contratos={contratosScope} />}
      </div>
      </SubadminScopeProvider>
      </BackNavContext.Provider>
    );
  }

  // ── DESKTOP LAYOUT ─────────────────────────────────────────────────────────
  return (
    <BackNavContext.Provider value={registerGuard}>
    <SubadminScopeProvider scope={scope}>
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "var(--font-ui)", color: "var(--text)" }}>
      <InstallBanner />
      <Sidebar ctx={ctx} navigate={navigate} puedeVer={puedeVer} cuentas={cuentasMenu} collapsed={collapsed} onCollapse={() => setCollapsed(p => !p)} sinSubmenus={esAuxiliar} />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, minHeight: "100vh" }}>
        {/* Desktop top bar */}
        <header style={{
          position: "sticky", top: 0, zIndex: 40, background: "var(--card)",
          borderBottom: "1px solid var(--line)", padding: "0 24px",
          display: "flex", alignItems: "center", gap: 16, height: 56,
          boxShadow: "0 1px 4px rgba(15,23,42,0.04)",
        }}>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>{currentTitle}</span>
            {filterLabel && <span style={{ marginLeft: 8, fontSize: 13, color: "var(--accent)", fontWeight: 600 }}>/ {filterLabel}</span>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>
              {profile?.nombre ?? "Usuario"} · <span style={{ fontWeight: 700 }}>{profile?.role}</span>
            </div>
            {!esAuxiliar && <button onClick={() => setBusquedaOpen(true)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, padding: 4, color: "var(--muted)" }}>🔍</button>}
            {!esAuxiliar && <CampanaAlertas onNavegar={navigate} />}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setUserMenuOpen(p => !p)}
                style={{
                  width: 34, height: 34, borderRadius: 999, border: "none",
                  background: "linear-gradient(135deg, var(--accent), var(--ok2))",
                  color: "var(--card)", fontWeight: 800, fontSize: 13, cursor: "pointer",
                }}
              >
                {(profile?.nombre ?? "U")[0].toUpperCase()}
              </button>
              {userMenuOpen && (
                <>
                  <div onClick={() => setUserMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 98 }} />
                  <div style={{
                    position: "absolute", top: 42, right: 0, width: 200,
                    background: "var(--card)", borderRadius: 14, zIndex: 99,
                    boxShadow: "0 8px 32px rgba(15,23,42,0.15)", overflow: "hidden",
                  }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--soft)" }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{profile?.nombre ?? "Usuario"}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>Rol: {profile?.role}</div>
                    </div>
                    <button onClick={signOut} style={{ width: "100%", textAlign: "left", padding: "12px 16px", border: "none", background: "transparent", cursor: "pointer", fontSize: 13, color: "var(--bad)", fontWeight: 600 }}>
                      Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main ref={el => { contentScrollRef.current = el; }} onScroll={onContentScroll} style={{ flex: 1, overflow: "auto", padding: "16px 20px", maxWidth: 1300, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
          {contentView}
        </main>
      </div>
      {busquedaOpen && <BusquedaGlobal onClose={() => setBusquedaOpen(false)} onNavegar={(v, f) => { navigate(v, f); setBusquedaOpen(false); }} clientes={clientes} motos={motosScope} contratos={contratosScope} />}
    </div>
    </SubadminScopeProvider>
    </BackNavContext.Provider>
  );
}

export default function App() {
  // Filtro de lápiz: el lápiz de la tableta solo dibuja la firma; sus clics no activan
  // botones (evita clics involuntarios). Solo aplica si la tableta se reporta como "pen".
  useEffect(() => instalarFiltroLapiz(), []);
  return <AuthProvider><AvisoActualizacion /><Shell /><VentanaEnviandoMensaje /></AuthProvider>;
}
